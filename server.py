from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pathlib import Path
import random
import string
import uuid


app = FastAPI()

BASE = Path(__file__).parent


@app.middleware("http")
async def disable_frontend_code_cache(request, call_next):
    response = await call_next(request)

    if request.url.path in {
        "/",
        "/static/game.js",
        "/static/style.css",
    }:
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"

    return response

app.mount(
    "/static",
    StaticFiles(directory=BASE / "static"),
    name="static"
)


SHIP_DEFS = {
    "destroyer": {
        "name": "Destroyer",
        "size": 2,
        "cooldown": 3
    },
    "radar": {
        "name": "Radar Ship",
        "size": 3,
        "cooldown": 3
    },
    "shield": {
        "name": "Shield Ship",
        "size": 3,
        "cooldown": 4
    },
    "missile": {
        "name": "Missile Ship",
        "size": 4,
        "cooldown": 4
    },
}


BOARD_SIZE = 10
LINEUPS = {"nailong", "chiikawa", "tidewatch", "dawn", "blacktide"}

rooms = {}


# =========================================================
# 首頁
# =========================================================

@app.get("/")
def root():
    return FileResponse(
        BASE / "static" / "index.html",
        headers={"Cache-Control": "no-store"}
    )


# =========================================================
# 房間工具
# =========================================================

def make_code():

    while True:

        code = "".join(
            random.choices(
                string.ascii_uppercase
                +
                string.digits,
                k=4
            )
        )

        if code not in rooms:
            return code


def make_player(ws):

    return {
        "id": str(uuid.uuid4()),
        "ws": ws,
        "connected": True,
        "ready": False,
        "ships": [],
        "lineup": "chiikawa",
        "attacks_received": {},
        "radar_numbers": {},
        "shield_active": False,
    }


def get_player(room, pid):

    for index, player in enumerate(
        room["players"]
    ):

        if player["id"] == pid:

            return (
                index,
                player
            )

    return (
        None,
        None
    )


# =========================================================
# 部署驗證
# =========================================================

def valid_setup(ships):

    if len(ships) != 4:
        return False

    ids = {
        ship.get("id")
        for ship in ships
    }

    if ids != set(
        SHIP_DEFS.keys()
    ):
        return False

    seen = set()

    for ship in ships:

        sid = ship.get("id")

        cells = ship.get(
            "cells",
            []
        )

        if sid not in SHIP_DEFS:
            return False

        if len(cells) != SHIP_DEFS[sid]["size"]:
            return False

        for cell in cells:

            try:

                row, col = map(
                    int,
                    cell.split(",")
                )

            except Exception:

                return False

            if not (
                0 <= row < BOARD_SIZE
                and
                0 <= col < BOARD_SIZE
            ):
                return False

            if cell in seen:
                return False

            seen.add(
                cell
            )

    return True


def hydrate_ships(ships):

    result = []

    for ship in ships:

        ship_def = SHIP_DEFS[
            ship["id"]
        ]

        result.append({
            "id":
                ship["id"],

            "cells":
                ship["cells"],

            "hits":
                [],

            "sunk":
                False,

            "cooldown_remaining":
                0,

            "cooldown":
                ship_def["cooldown"],
        })

    return result


# =========================================================
# 擊沉判定
# =========================================================

def refresh_sunk_status(player):

    for ship in player["ships"]:

        ship["sunk"] = (
            len(
                set(
                    ship["hits"]
                )
            )
            >=
            len(
                ship["cells"]
            )
        )


# =========================================================
# 全艦隊是否被擊沉
# =========================================================

def fleet_destroyed(player):

    if not player["ships"]:
        return False

    for ship in player["ships"]:

        for cell in ship["cells"]:

            if (
                player[
                    "attacks_received"
                ].get(cell)
                !=
                "hit"
            ):
                return False

    return True


# =========================================================
# 擊沉通知
# =========================================================

async def notify_sunk(
    room,
    attacker_index,
    ship_names
):

    if not ship_names:
        return

    attacker = room["players"][
        attacker_index
    ]

    defender = room["players"][
        1 - attacker_index
    ]

    for ship_name in ship_names:

        if attacker.get("ws") is not None:

            try:

                await attacker[
                    "ws"
                ].send_json({
                    "type":
                        "ship_sunk",

                    "title":
                        "擊沉戰艦！",

                    "message":
                        f"你擊沉了對方的 {ship_name}"
                })

            except Exception:
                pass


        if defender.get("ws") is not None:

            try:

                await defender[
                    "ws"
                ].send_json({
                    "type":
                        "ship_sunk",

                    "title":
                        "戰艦被擊沉！",

                    "message":
                        f"你的 {ship_name} 被擊沉了"
                })

            except Exception:
                pass


# =========================================================
# 遊戲結束
# =========================================================

async def finish_game(
    room,
    winner_index,
    message=""
):

    print(
        f"[DEBUG GAME OVER] "
        f"winner={winner_index} "
        f"message={message}",
        flush=True
    )

    room["phase"] = "finished"

    room["winner"] = winner_index

    for index, player in enumerate(
        room["players"]
    ):

        if player.get("ws") is None:
            continue

        try:

            await player[
                "ws"
            ].send_json({
                "type":
                    "game_over",

                "you_won":
                    index
                    ==
                    winner_index
            })

        except Exception:
            pass

    await broadcast_state(
        room,
        message
    )


# =========================================================
# 給前端看的遊戲狀態
# =========================================================

def public_state(
    room,
    viewer_index,
    message=None
):

    me = room["players"][
        viewer_index
    ]

    enemy = room["players"][
        1 - viewer_index
    ]

    phase = room["phase"]

    state = {
        "phase":
            phase,

        "own_lineup": me.get("lineup", "chiikawa"),

        "own_ready": me["ready"],

        "both_ready":
            (
                len(
                    room["players"]
                )
                ==
                2
                and
                all(
                    player["ready"]
                    for player
                    in room["players"]
                )
            )
    }

    if phase == "setup" and me["ready"]:
        state["own_ships"] = [
            {"id": ship["id"], "cells": ship["cells"]}
            for ship in me["ships"]
        ]

    if phase in (
        "battle",
        "finished"
    ):

        state.update({
            "enemy_lineup": enemy.get("lineup", "chiikawa"),
            "is_your_turn":
                (
                    room["turn"]
                    ==
                    viewer_index
                    and
                    phase
                    ==
                    "battle"
                ),

            "own_ships": [
                {
                    "id":
                        ship["id"],

                    "cells":
                        ship["cells"],

                    "sunk":
                        ship["sunk"],

                    "cooldown_remaining":
                        ship[
                            "cooldown_remaining"
                        ],
                }

                for ship
                in me["ships"]
            ],

            "own_attacks":
                me[
                    "attacks_received"
                ],

            "enemy_attacks":
                enemy[
                    "attacks_received"
                ],

            "radar_numbers":
                enemy[
                    "radar_numbers"
                ],

            "message":
                message
                or
                "",
        })

        if phase == "finished":

            state["you_won"] = (
                room["winner"]
                ==
                viewer_index
            )

    return state


# =========================================================
# 廣播狀態
# =========================================================

async def broadcast_state(
    room,
    message=None
):

    for index, player in enumerate(
        room["players"]
    ):

        ws = player.get("ws")

        if ws is None:
            continue

        try:

            await ws.send_json({
                "type":
                    "state",

                "state":
                    public_state(
                        room,
                        index,
                        message
                    )
            })

        except Exception:
            pass


# =========================================================
# 技能冷卻
# =========================================================

def decrement_cooldowns(player):

    for ship in player["ships"]:

        if (
            ship[
                "cooldown_remaining"
            ]
            >
            0
        ):

            ship[
                "cooldown_remaining"
            ] -= 1


# =========================================================
# 攻擊單一格子
# =========================================================

def attack_cell(
    enemy,
    row,
    col
):

    cell_key = (
        f"{row},{col}"
    )

    if (
        cell_key
        in
        enemy[
            "attacks_received"
        ]
    ):

        return (
            False,
            "這格已經攻擊過了。",
            None
        )


    shield_redirected = False


    # =====================================================
    # Shield
    # =====================================================

    if enemy[
        "shield_active"
    ]:

        enemy[
            "shield_active"
        ] = False

        options = [
            (
                row - 1,
                col
            ),
            (
                row + 1,
                col
            ),
            (
                row,
                col - 1
            ),
            (
                row,
                col + 1
            )
        ]

        options = [
            (
                r,
                c
            )

            for r, c
            in options

            if (
                0 <= r < BOARD_SIZE
                and
                0 <= c < BOARD_SIZE
                and
                f"{r},{c}"
                not in
                enemy[
                    "attacks_received"
                ]
            )
        ]

        if options:

            row, col = (
                random.choice(
                    options
                )
            )

            cell_key = (
                f"{row},{col}"
            )

            shield_redirected = True


    # =====================================================
    # 找真正落點的船
    # =====================================================

    target_ship = None

    for ship in enemy["ships"]:

        if (
            cell_key
            in
            ship["cells"]
        ):

            target_ship = ship

            break


    # =====================================================
    # MISS
    # =====================================================

    if target_ship is None:

        enemy[
            "attacks_received"
        ][
            cell_key
        ] = "miss"

        if shield_redirected:

            return (
                True,
                "攻擊被護盾偏移，沒有命中。",
                None
            )

        return (
            True,
            "MISS！沒有命中。",
            None
        )


    # =====================================================
    # HIT
    # =====================================================

    enemy[
        "attacks_received"
    ][
        cell_key
    ] = "hit"

    if (
        cell_key
        not in
        target_ship[
            "hits"
        ]
    ):

        target_ship[
            "hits"
        ].append(
            cell_key
        )

    was_sunk = (
        target_ship[
            "sunk"
        ]
    )

    refresh_sunk_status(
        enemy
    )


    # =====================================================
    # 剛好擊沉
    # =====================================================

    if (
        target_ship[
            "sunk"
        ]
        and
        not was_sunk
    ):

        ship_name = SHIP_DEFS[
            target_ship["id"]
        ]["name"]

        if shield_redirected:

            return (
                True,
                f"攻擊被護盾偏移，但擊沉了 {ship_name}！",
                ship_name
            )

        return (
            True,
            f"擊沉 {ship_name}！",
            ship_name
        )


    # =====================================================
    # 一般 HIT
    # =====================================================

    if shield_redirected:

        return (
            True,
            "攻擊被護盾偏移，但命中了另一個位置！",
            None
        )

    return (
        True,
        "HIT！命中敵艦。",
        None
    )


# =========================================================
# 回合結束
# =========================================================

async def end_turn(
    room,
    acting_index,
    message
):

    actor = room["players"][
        acting_index
    ]

    enemy = room["players"][
        1 - acting_index
    ]

    refresh_sunk_status(
        enemy
    )

    if fleet_destroyed(
        enemy
    ):

        await finish_game(
            room,
            acting_index,
            message
        )

        return

    decrement_cooldowns(
        actor
    )

    room["turn"] = (
        1 - acting_index
    )

    await broadcast_state(
        room,
        message
    )


# =========================================================
# WebSocket
# =========================================================

@app.websocket("/ws")
async def websocket_endpoint(
    ws: WebSocket
):

    await ws.accept()

    current_room = None
    current_pid = None

    try:

        while True:

            msg = (
                await ws.receive_json()
            )

            msg_type = msg.get(
                "type"
            )


            # =================================================
            # 建立房間
            # =================================================

            if msg_type == "create_room":

                code = make_code()

                player = make_player(
                    ws
                )

                rooms[code] = {
                    "players": [
                        player
                    ],
                    "phase":
                        "waiting",
                    "turn":
                        0,
                    "winner":
                        None,
                }

                current_room = code

                current_pid = (
                    player["id"]
                )

                await ws.send_json({
                    "type":
                        "room_created",

                    "room_code":
                        code,

                    "player_id":
                        player["id"],

                    "player_index":
                        0
                })

                continue


            # =================================================
            # 重連
            # =================================================

            if msg_type == "resume_room":

                code = (
                    msg.get(
                        "room_code",
                        ""
                    )
                    .upper()
                )

                pid = msg.get(
                    "player_id"
                )

                room = rooms.get(
                    code
                )

                if not room:

                    await ws.send_json({
                        "type":
                            "error",

                        "message":
                            "原房間已不存在，請重新建立房間。"
                    })

                    continue

                index, player = (
                    get_player(
                        room,
                        pid
                    )
                )

                if player is None:

                    await ws.send_json({
                        "type":
                            "error",

                        "message":
                            "無法恢復這個玩家。"
                    })

                    continue

                player["ws"] = ws

                player[
                    "connected"
                ] = True

                current_room = code
                current_pid = pid

                await ws.send_json({
                    "type":
                        "room_resumed",

                    "room_code":
                        code,

                    "player_id":
                        pid,

                    "player_index":
                        index,

                    "state":
                        public_state(
                            room,
                            index
                        )
                })

                continue


            # =================================================
            # 加入房間
            # =================================================

            if msg_type == "join_room":

                code = (
                    msg.get(
                        "room_code",
                        ""
                    )
                    .upper()
                )

                room = rooms.get(
                    code
                )

                if not room:

                    await ws.send_json({
                        "type":
                            "error",

                        "message":
                            "找不到這個房間。"
                    })

                    continue

                if (
                    len(
                        room[
                            "players"
                        ]
                    )
                    >=
                    2
                ):

                    await ws.send_json({
                        "type":
                            "error",

                        "message":
                            "房間已滿。"
                    })

                    continue

                player = make_player(
                    ws
                )

                room[
                    "players"
                ].append(
                    player
                )

                room[
                    "phase"
                ] = "setup"

                current_room = code

                current_pid = (
                    player[
                        "id"
                    ]
                )

                await ws.send_json({
                    "type":
                        "joined_room",

                    "room_code":
                        code,

                    "player_id":
                        player[
                            "id"
                        ],

                    "player_index":
                        1
                })

                player1 = room[
                    "players"
                ][0]

                if (
                    player1.get(
                        "ws"
                    )
                    is not None
                ):

                    try:

                        await player1[
                            "ws"
                        ].send_json({
                            "type":
                                "opponent_joined"
                        })

                    except Exception:
                        pass

                await broadcast_state(
                    room
                )

                continue


            # =================================================
            # 驗證房間
            # =================================================

            code = msg.get(
                "room_code"
            )

            pid = msg.get(
                "player_id"
            )

            room = rooms.get(
                code
            )

            if not room:

                await ws.send_json({
                    "type":
                        "error",

                    "message":
                        "房間不存在。"
                })

                continue

            player_index, player = (
                get_player(
                    room,
                    pid
                )
            )

            if player is None:

                await ws.send_json({
                    "type":
                        "error",

                    "message":
                        "玩家驗證失敗。"
                })

                continue


            # =================================================
            # 部署
            # =================================================

            if msg_type == "submit_setup":

                if room["phase"] != "setup" or player["ready"]:
                    continue

                lineup = msg.get("lineup", "chiikawa")
                if not isinstance(lineup, str) or lineup not in LINEUPS:
                    await ws.send_json({
                        "type": "error",
                        "message": "陣容不存在。"
                    })
                    continue

                ships = msg.get(
                    "ships",
                    []
                )

                if not valid_setup(
                    ships
                ):

                    await ws.send_json({
                        "type":
                            "error",

                        "message":
                            "艦隊配置不合法。"
                    })

                    continue

                player[
                    "ships"
                ] = hydrate_ships(
                    ships
                )

                player["lineup"] = lineup

                player[
                    "ready"
                ] = True

                if (
                    len(
                        room[
                            "players"
                        ]
                    )
                    ==
                    2
                    and
                    all(
                        p["ready"]
                        for p
                        in room[
                            "players"
                        ]
                    )
                ):

                    room[
                        "phase"
                    ] = "battle"

                    room[
                        "turn"
                    ] = 0

                await broadcast_state(
                    room
                )

                continue


            # =================================================
            # 必須是 battle
            # =================================================

            if (
                room[
                    "phase"
                ]
                !=
                "battle"
            ):
                continue


            # =================================================
            # 必須是自己的回合
            # =================================================

            if (
                room["turn"]
                !=
                player_index
            ):

                await ws.send_json({
                    "type":
                        "error",

                    "message":
                        "現在不是你的回合。"
                })

                continue


            enemy = room[
                "players"
            ][
                1 - player_index
            ]


            # =================================================
            # 普通攻擊
            # =================================================

            if msg_type == "attack":

                row = msg.get(
                    "row"
                )

                col = msg.get(
                    "col"
                )

                if (
                    not isinstance(
                        row,
                        int
                    )
                    or
                    not isinstance(
                        col,
                        int
                    )
                    or
                    not (
                        0 <= row < BOARD_SIZE
                    )
                    or
                    not (
                        0 <= col < BOARD_SIZE
                    )
                ):

                    await ws.send_json({
                        "type":
                            "error",

                        "message":
                            "無效格子。"
                    })

                    continue

                ok, text, sunk_name = (
                    attack_cell(
                        enemy,
                        row,
                        col
                    )
                )

                if not ok:

                    await ws.send_json({
                        "type":
                            "error",

                        "message":
                            text
                    })

                    continue


                # 最後一擊
                if fleet_destroyed(
                    enemy
                ):

                    await finish_game(
                        room,
                        player_index,
                        text
                    )

                    continue


                # 一般擊沉
                if sunk_name:

                    await notify_sunk(
                        room,
                        player_index,
                        [
                            sunk_name
                        ]
                    )


                await end_turn(
                    room,
                    player_index,
                    text
                )

                continue


            # =================================================
            # 技能
            # =================================================

            if msg_type == "use_skill":

                skill = msg.get(
                    "skill"
                )

                ship = next(
                    (
                        item
                        for item
                        in player[
                            "ships"
                        ]
                        if
                        item[
                            "id"
                        ]
                        ==
                        skill
                    ),
                    None
                )

                if (
                    not ship
                    or
                    ship[
                        "sunk"
                    ]
                ):

                    await ws.send_json({
                        "type":
                            "error",

                        "message":
                            "這個技能不能使用。"
                    })

                    continue


                if (
                    ship[
                        "cooldown_remaining"
                    ]
                    >
                    0
                ):

                    await ws.send_json({
                        "type":
                            "error",

                        "message":
                            "技能還在冷卻。"
                    })

                    continue


                # =================================================
                # Shield
                # =================================================

                if skill == "shield":

                    player[
                        "shield_active"
                    ] = True

                    ship[
                        "cooldown_remaining"
                    ] = ship[
                        "cooldown"
                    ]

                    await end_turn(
                        room,
                        player_index,
                        "護盾已啟動。"
                    )

                    continue


                row = msg.get(
                    "row"
                )

                col = msg.get(
                    "col"
                )


                if (
                    not isinstance(
                        row,
                        int
                    )
                    or
                    not isinstance(
                        col,
                        int
                    )
                    or
                    not (
                        0 <= row < BOARD_SIZE
                    )
                    or
                    not (
                        0 <= col < BOARD_SIZE
                    )
                ):

                    await ws.send_json({
                        "type":
                            "error",

                        "message":
                            "請選擇有效格子。"
                    })

                    continue


                # =================================================
                # Destroyer：隨機轟炸
                # =================================================

                if skill == "destroyer":

                    neighbors = []

                    for dr in [
                        -1,
                        0,
                        1
                    ]:

                        for dc in [
                            -1,
                            0,
                            1
                        ]:

                            if (
                                dr == 0
                                and
                                dc == 0
                            ):
                                continue

                            r = (
                                row
                                +
                                dr
                            )

                            c = (
                                col
                                +
                                dc
                            )

                            if (
                                0 <= r < BOARD_SIZE
                                and
                                0 <= c < BOARD_SIZE
                            ):

                                neighbors.append(
                                    (
                                        r,
                                        c
                                    )
                                )


                    random_targets = (
                        random.sample(
                            neighbors,
                            min(
                                4,
                                len(
                                    neighbors
                                )
                            )
                        )
                    )


                    # 中心必炸
                    targets = [
                        (
                            row,
                            col
                        )
                    ] + random_targets


                    hits = 0

                    sunk_names = []


                    for r, c in targets:

                        target_key = (
                            f"{r},{c}"
                        )


                        # 打過的格子直接跳過
                        if (
                            target_key
                            in
                            enemy[
                                "attacks_received"
                            ]
                        ):
                            continue


                        target_ship = next(
                            (
                                target
                                for target
                                in enemy[
                                    "ships"
                                ]
                                if
                                target_key
                                in
                                target[
                                    "cells"
                                ]
                            ),
                            None
                        )


                        ok, _, sunk_name = (
                            attack_cell(
                                enemy,
                                r,
                                c
                            )
                        )


                        if (
                            target_ship
                            and
                            ok
                        ):

                            hits += 1


                        if (
                            sunk_name
                            and
                            sunk_name
                            not in
                            sunk_names
                        ):

                            sunk_names.append(
                                sunk_name
                            )


                    ship[
                        "cooldown_remaining"
                    ] = ship[
                        "cooldown"
                    ]


                    message = (
                        f"Destroyer 隨機轟炸完成，共命中 {hits} 格。"
                    )


                    if fleet_destroyed(
                        enemy
                    ):

                        await finish_game(
                            room,
                            player_index,
                            message
                        )

                        continue


                    if sunk_names:

                        await notify_sunk(
                            room,
                            player_index,
                            sunk_names
                        )


                    await end_turn(
                        room,
                        player_index,
                        message
                    )

                    continue


                # =================================================
                # Radar：掃描 3×3 + 中心格真的攻擊
                # =================================================

                if skill == "radar":

                    count = 0

                    # 先計算 3×3 範圍內共有幾格敵艦。
                    # 這裡要先算，這樣中心格如果本身有船也會算進數字。
                    for r in range(
                        row - 1,
                        row + 2
                    ):

                        for c in range(
                            col - 1,
                            col + 2
                        ):

                            if not (
                                0 <= r < BOARD_SIZE
                                and
                                0 <= c < BOARD_SIZE
                            ):
                                continue

                            radar_key = (
                                f"{r},{c}"
                            )

                            for target in enemy[
                                "ships"
                            ]:

                                if (
                                    radar_key
                                    in
                                    target[
                                        "cells"
                                    ]
                                ):

                                    count += 1
                                    break

                    center_key = (
                        f"{row},{col}"
                    )

                    # 中心格保留黃色掃描數字
                    enemy[
                        "radar_numbers"
                    ][
                        center_key
                    ] = count

                    sunk_name = None

                    # Radar 中心格會真的被攻擊。
                    # 若這格之前已經被攻擊過，只更新掃描數字，不重複造成傷害。
                    if (
                        center_key
                        not in
                        enemy[
                            "attacks_received"
                        ]
                    ):

                        target_ship = next(
                            (
                                target
                                for target
                                in enemy[
                                    "ships"
                                ]
                                if
                                center_key
                                in
                                target[
                                    "cells"
                                ]
                            ),
                            None
                        )

                        if target_ship:

                            enemy[
                                "attacks_received"
                            ][
                                center_key
                            ] = "hit"

                            if (
                                center_key
                                not in
                                target_ship[
                                    "hits"
                                ]
                            ):

                                target_ship[
                                    "hits"
                                ].append(
                                    center_key
                                )

                            was_sunk = (
                                target_ship[
                                    "sunk"
                                ]
                            )

                            refresh_sunk_status(
                                enemy
                            )

                            if (
                                target_ship[
                                    "sunk"
                                ]
                                and
                                not was_sunk
                            ):

                                sunk_name = SHIP_DEFS[
                                    target_ship[
                                        "id"
                                    ]
                                ][
                                    "name"
                                ]

                        else:

                            # Radar 中心沒有船：視為真的打空
                            enemy[
                                "attacks_received"
                            ][
                                center_key
                            ] = "miss"

                    ship[
                        "cooldown_remaining"
                    ] = ship[
                        "cooldown"
                    ]

                    message = (
                        f"雷達掃描完成：3×3 範圍共有 {count} 格敵艦。"
                    )

                    # 如果 Radar 中心這一下剛好擊沉最後一艘
                    if fleet_destroyed(
                        enemy
                    ):

                        await finish_game(
                            room,
                            player_index,
                            message
                        )

                        continue

                    # 如果 Radar 中心這一下剛好擊沉某艘船
                    if sunk_name:

                        await notify_sunk(
                            room,
                            player_index,
                            [
                                sunk_name
                            ]
                        )

                    await end_turn(
                        room,
                        player_index,
                        message
                    )

                    continue


                # =================================================
                # Missile
                # =================================================

                if skill == "missile":

                    targets = [
                        (
                            row,
                            col
                        ),
                        (
                            row - 1,
                            col
                        ),
                        (
                            row + 1,
                            col
                        ),
                        (
                            row,
                            col - 1
                        ),
                        (
                            row,
                            col + 1
                        )
                    ]


                    hits = 0

                    sunk_names = []


                    for r, c in targets:

                        if not (
                            0 <= r < BOARD_SIZE
                            and
                            0 <= c < BOARD_SIZE
                        ):
                            continue


                        target_key = (
                            f"{r},{c}"
                        )


                        if (
                            target_key
                            in
                            enemy[
                                "attacks_received"
                            ]
                        ):
                            continue


                        target_ship = next(
                            (
                                target
                                for target
                                in enemy[
                                    "ships"
                                ]
                                if
                                target_key
                                in
                                target[
                                    "cells"
                                ]
                            ),
                            None
                        )


                        ok, _, sunk_name = (
                            attack_cell(
                                enemy,
                                r,
                                c
                            )
                        )


                        if (
                            target_ship
                            and
                            ok
                        ):

                            hits += 1


                        if (
                            sunk_name
                            and
                            sunk_name
                            not in
                            sunk_names
                        ):

                            sunk_names.append(
                                sunk_name
                            )


                    ship[
                        "cooldown_remaining"
                    ] = ship[
                        "cooldown"
                    ]


                    message = (
                        f"飛彈掃射完成，共命中 {hits} 格。"
                    )


                    if fleet_destroyed(
                        enemy
                    ):

                        await finish_game(
                            room,
                            player_index,
                            message
                        )

                        continue


                    if sunk_names:

                        await notify_sunk(
                            room,
                            player_index,
                            sunk_names
                        )


                    await end_turn(
                        room,
                        player_index,
                        message
                    )

                    continue


    # =========================================================
    # WebSocket 中斷
    # =========================================================

    except WebSocketDisconnect:

        if (
            current_room
            and
            current_room
            in
            rooms
        ):

            room = rooms[
                current_room
            ]

            player_index, player = (
                get_player(
                    room,
                    current_pid
                )
            )

            if player is not None:

                player[
                    "ws"
                ] = None

                player[
                    "connected"
                ] = False


            for other_player in room[
                "players"
            ]:

                if (
                    other_player[
                        "id"
                    ]
                    !=
                    current_pid
                    and
                    other_player.get(
                        "ws"
                    )
                    is not None
                ):

                    try:

                        await other_player[
                            "ws"
                        ].send_json({
                            "type":
                                "connection_notice",

                            "message":
                                "對手暫時斷線，等待重新連線…"
                        })

                    except Exception:
                        pass
