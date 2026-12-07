const SHIP_TYPES = [
  {
    id: "destroyer",
    name: "Destroyer",
    size: 2,
    cooldown: 3,
    description: "指定中心格必炸，並隨機轟炸周圍最多 4 格。",
    sprite: "/static/images/ships/character-ship-sprites.png",
    logo: "/static/images/ships/character-line-logos.png"
  },
  {
    id: "radar",
    name: "Radar Ship",
    size: 3,
    cooldown: 3,
    description: "掃描 3×3 區域，並攻擊指定的中心格。",
    sprite: "/static/images/ships/character-ship-sprites.png",
    logo: "/static/images/ships/character-line-logos.png"
  },
  {
    id: "shield",
    name: "Shield Ship",
    size: 3,
    cooldown: 4,
    description: "啟動後，下一次攻擊會被轉移到鄰近格。",
    sprite: "/static/images/ships/character-ship-sprites.png",
    logo: "/static/images/ships/character-line-logos.png"
  },
  {
    id: "missile",
    name: "Missile Ship",
    size: 4,
    cooldown: 4,
    description: "十字攻擊中心與上下左右共 5 格。",
    sprite: "/static/images/ships/character-ship-sprites.png",
    logo: "/static/images/ships/character-line-logos.png"
  }
];

const BOARD_SIZE = 10;

const LINEUPS = [
  { id: "tidewatch", name: "星際遠征隊", characters: ["零音-01", "雷序-02", "光羽-03", "星隼-04"] },
  { id: "dawn", name: "晨港出航隊", characters: ["顧凌舟", "蘇青禾", "沈朝雨", "白雲程"] },
  { id: "blacktide", name: "黑潮掠奪團", characters: ["Scarlett", "Atlas", "Drake", "Mira"] }
];

const CHARACTER_NAMES = {
  tidewatch: {
    destroyer: "零音-01", radar: "雷序-02", shield: "光羽-03", missile: "星隼-04"
  },
  dawn: {
    destroyer: "顧凌舟", radar: "蘇青禾", shield: "沈朝雨", missile: "白雲程"
  },
  blacktide: {
    destroyer: "Scarlett", radar: "Atlas", shield: "Drake", missile: "Mira"
  }
};

const CREW_ART = {
  tidewatch: {
    ships: "/static/images/ships/tidewatch-ships-v4.png",
    portraits: "/static/images/ships/tidewatch-portraits-v4.png"
  },
  dawn: {
    ships: "/static/images/ships/dawn-ships-v4.png",
    portraits: "/static/images/ships/dawn-portraits-v3.png"
  },
  blacktide: {
    ships: "/static/images/ships/blacktide-ships-v5.png",
    portraits: "/static/images/ships/blacktide-portraits-v4.png"
  }
};

const CREW_POSITIONS = {
  destroyer: "0%",
  radar: "33.333%",
  shield: "66.667%",
  missile: "100%"
};

// The illustrated ships have different widths; crop each one at its transparent gutter.
const CREW_SHIP_WINDOWS = {
  tidewatch: [[0, 445], [445, 978], [978, 1500], [1500, 2172]],
  dawn: [[0, 340], [340, 920], [920, 1430], [1430, 2172]],
  blacktide: [[0, 335], [335, 830], [830, 1420], [1420, 2172]]
};

function makeCrewArt(className, lineup, shipId, kind) {
  const art = document.createElement("div");
  art.className = className;
  art.style.backgroundImage = `url("${CREW_ART[lineup][kind]}")`;
  art.style.backgroundPositionX = CREW_POSITIONS[shipId];
  if (kind === "ships") {
    const shipIndex = SHIP_TYPES.findIndex(ship => ship.id === shipId);
    const [start, end] = CREW_SHIP_WINDOWS[lineup][shipIndex];
    const cropWidth = end - start;
    art.style.setProperty("--crew-atlas-scale", `${2172 / cropWidth * 100}%`);
    art.style.backgroundPositionX = `${start / (2172 - cropWidth) * 100}%`;
  }
  art.setAttribute("role", "img");
  art.setAttribute("aria-label", getShipDisplayName(shipId, lineup));
  return art;
}

function getShipDisplayName(shipId, lineup = selectedLineup) {
  return (
    CHARACTER_NAMES[lineup]?.[shipId]
    ||
    SHIP_TYPES.find(item => item.id === shipId)?.name
    ||
    shipId
  );
}

function normalizeLineup(lineup) {
  return LINEUPS.some(item => item.id === lineup) ? lineup : "tidewatch";
}

let selectedLineup = "tidewatch";
let setupCover = null;
let coverPlacementActive = false;

const COVER_NAMES = {
  tidewatch: "潮汐礁",
  dawn: "晨港礁",
  blacktide: "黑潮礁"
};
const COVER_RULE = "占用一格，擋下落在這格的攻擊。";

function renderLineupPicker() {
  document.body.dataset.lineup = selectedLineup;
  let options = document.getElementById("lineupOptions");
  if (!options) {
    const screen = document.getElementById("setupScreen");
    if (screen) {
      const picker = document.createElement("div");
      picker.className = "lineup-picker";
      picker.innerHTML = '<h3>選擇你的陣容</h3><div id="lineupOptions" class="lineup-options"></div><p id="lineupStatus" aria-live="polite"></p>';
      screen.querySelector(".setup-layout")?.before(picker);
      options = document.getElementById("lineupOptions");
    }
  }
  if (!options) return;
  options.replaceChildren();
  LINEUPS.forEach(lineup => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "lineup-option";
    button.setAttribute("aria-pressed", String(lineup.id === selectedLineup));
    button.disabled = lineup.unavailable || setupLocked;
    const title = document.createElement("strong");
    title.textContent = lineup.name;
    const detail = document.createElement("span");
    detail.textContent = lineup.unavailable ? "即將推出" : lineup.characters.join(" ／ ");
    button.append(title, detail);
    button.onclick = () => {
      selectedLineup = lineup.id;
      selectedSetupShip = null;
      selectedPlacementShipId = null;
      SHIP_TYPES.forEach(ship => {
        ship.sprite = "/static/images/ships/character-ship-sprites.png";
        ship.logo = "/static/images/ships/character-line-logos.png";
      });
      renderSetup();
    };
    options.append(button);
  });
  document.getElementById("lineupStatus").textContent = setupLocked
    ? "陣容已套用，部署期間固定使用此陣容。"
    : `目前陣容：${LINEUPS.find(item => item.id === selectedLineup).name}`;
}


// ======================================================
// WebSocket / 房間狀態
// ======================================================

let socket = null;

let roomCode = null;
let playerId = null;
let playerIndex = null;

let reconnectTimer = null;
let intentionalClose = false;


// ======================================================
// 部署狀態
// ======================================================

let setupShips = [];

let setupShipIndex = 0;

// 以第一個格子為旋轉軸，順時針角度依序為 0、90、180、270 度
let direction = 0;

let setupLocked = false;

// 目前選中的已部署船
let selectedSetupShip = null;

// 目前準備放置的船
let selectedPlacementShipId = null;

// 拖曳中的船
let draggingShipIndex = null;
let coverDragPointerId = null;

// 抓住的是船的哪一格
let dragOffsetRow = 0;
let dragOffsetCol = 0;


// ======================================================
// 戰鬥狀態
// ======================================================

let latestState = null;

let selectedSkill = null;


// ======================================================
// 畫面
// ======================================================

const screens = {
  lobby:
    document.getElementById("lobbyScreen"),

  waiting:
    document.getElementById("waitingScreen"),

  setup:
    document.getElementById("setupScreen"),

  battle:
    document.getElementById("battleScreen"),

  gameOver:
    document.getElementById("gameOverScreen")
};


// ======================================================
// 背景音樂
// ======================================================

const lobbyBgm = new Audio("/static/audio/lobby-bgm.mp3");
const gameBgm = new Audio("/static/audio/game-bgm.mp3");

lobbyBgm.loop = true;
gameBgm.loop = true;
lobbyBgm.preload = "auto";
gameBgm.preload = "auto";

const LOBBY_BGM_VOLUME = 0.18;
const GAME_BGM_VOLUME = 0.16;

let bgmUnlocked = false;
let currentBgm = lobbyBgm;
let currentScreenName = "lobby";

let bgmMasterVolume =
  Math.max(
    0,
    Math.min(
      1,
      Number(
        localStorage.getItem("battleTabsBgmVolumeV2")
        ?? 0.15
      )
    )
  );

let bgmMuted =
  localStorage.getItem("battleTabsBgmMuted")
  ===
  "true";

let sfxMasterVolume =
  Math.max(
    0,
    Math.min(
      1,
      Number(
        localStorage.getItem("battleTabsSfxVolume")
        ?? 0.65
      )
    )
  );

let sfxMuted =
  localStorage.getItem("battleTabsSfxMuted")
  ===
  "true";

function getSfxVolume(baseVolume) {
  return sfxMuted
    ? 0
    : Math.max(
        0,
        Math.min(
          1,
          baseVolume * sfxMasterVolume
        )
      );
}

function getBgmVolume(baseVolume) {
  return bgmMuted
    ? 0
    : Math.min(
        1,
        baseVolume
        *
        (bgmMasterVolume / 0.15)
      );
}

function targetBgmForScreen(name) {
  return (
    name === "setup"
    ||
    name === "battle"
    ||
    name === "gameOver"
  )
    ? gameBgm
    : lobbyBgm;
}

function refreshCurrentBgmVolume() {
  const lobbyTarget =
    currentBgm === lobbyBgm
      ? getBgmVolume(LOBBY_BGM_VOLUME)
      : 0;

  const gameTarget =
    currentBgm === gameBgm
      ? getBgmVolume(GAME_BGM_VOLUME)
      : 0;

  lobbyBgm.volume = lobbyTarget;
  gameBgm.volume = gameTarget;
}

function fadeTracks(nextBgm, duration = 650) {
  const startLobby = lobbyBgm.volume;
  const startGame = gameBgm.volume;

  const targetLobby =
    nextBgm === lobbyBgm
      ? getBgmVolume(LOBBY_BGM_VOLUME)
      : 0;

  const targetGame =
    nextBgm === gameBgm
      ? getBgmVolume(GAME_BGM_VOLUME)
      : 0;

  const startedAt = performance.now();

  function step(now) {
    const p =
      Math.min(
        1,
        (now - startedAt) / duration
      );

    lobbyBgm.volume =
      startLobby
      +
      (targetLobby - startLobby) * p;

    gameBgm.volume =
      startGame
      +
      (targetGame - startGame) * p;

    if (p < 1) {
      requestAnimationFrame(step);
    }
  }

  requestAnimationFrame(step);
}

function playBgmForScreen(name, immediate = false) {
  currentScreenName = name;
  currentBgm = targetBgmForScreen(name);

  if (!bgmUnlocked) {
    return;
  }

  // 兩首在第一次互動時就已經開始播放，只在背景維持 0 音量。
  // 之後切畫面只需要改音量，不會再被瀏覽器阻擋第二首歌。
  if (immediate) {
    refreshCurrentBgmVolume();
  } else {
    fadeTracks(currentBgm);
  }
}

const audioUnlockPrompt =
  document.getElementById(
    "audioUnlockPrompt"
  );

function hideAudioUnlockPrompt() {
  audioUnlockPrompt?.classList.add(
    "hidden"
  );
}

function showAudioUnlockPrompt() {
  audioUnlockPrompt?.classList.remove(
    "hidden"
  );
}

async function unlockBgm() {
  if (bgmUnlocked) {
    hideAudioUnlockPrompt();
    return;
  }

  // 這個函式會在真正的使用者點擊/按鍵事件裡執行。
  // 同一刻啟動兩首，非目前畫面的那首保持 0 音量。
  lobbyBgm.volume =
    currentScreenName === "lobby"
      ? getBgmVolume(LOBBY_BGM_VOLUME)
      : 0;

  gameBgm.volume =
    (
      currentScreenName === "setup"
      ||
      currentScreenName === "battle"
      ||
      currentScreenName === "gameOver"
    )
      ? getBgmVolume(GAME_BGM_VOLUME)
      : 0;

  try {
    await Promise.all([
      lobbyBgm.play(),
      gameBgm.play()
    ]);

    bgmUnlocked = true;
    currentBgm =
      targetBgmForScreen(
        currentScreenName
      );

    hideAudioUnlockPrompt();
    refreshCurrentBgmVolume();

  } catch (error) {
    bgmUnlocked = false;
    showAudioUnlockPrompt();

    console.debug(
      "BGM unlock failed:",
      error
    );
  }
}

async function tryAutoplayBgm() {
  currentScreenName = "lobby";
  currentBgm = lobbyBgm;

  lobbyBgm.volume =
    getBgmVolume(
      LOBBY_BGM_VOLUME
    );

  gameBgm.volume = 0;

  try {
    await Promise.all([
      lobbyBgm.play(),
      gameBgm.play()
    ]);

    bgmUnlocked = true;
    hideAudioUnlockPrompt();

  } catch (error) {
    lobbyBgm.pause();
    gameBgm.pause();

    bgmUnlocked = false;
    showAudioUnlockPrompt();

    console.debug(
      "Autoplay with sound blocked by browser:",
      error
    );
  }
}

if (audioUnlockPrompt) {
  audioUnlockPrompt.onclick =
    () => {
      unlockBgm();
    };
}

document.addEventListener(
  "pointerdown",
  unlockBgm,
  {
    once: true,
    capture: true
  }
);

document.addEventListener(
  "keydown",
  unlockBgm,
  {
    once: true,
    capture: true
  }
);

tryAutoplayBgm();


function showScreen(name) {

  Object.values(screens).forEach(
    screen => {

      if (screen) {
        screen.classList.add("hidden");
      }

    }
  );


  if (screens[name]) {

    screens[name].classList.remove(
      "hidden"
    );
  }

  playBgmForScreen(name);
}


// ======================================================
// Settings / BGM 音量
// ======================================================

const settingsBtn =
  document.getElementById(
    "settingsBtn"
  );

const settingsPanel =
  document.getElementById(
    "settingsPanel"
  );

const closeSettingsBtn =
  document.getElementById(
    "closeSettingsBtn"
  );

const bgmVolumeSlider =
  document.getElementById(
    "bgmVolumeSlider"
  );

const bgmVolumeValue =
  document.getElementById(
    "bgmVolumeValue"
  );

const bgmMuteBtn =
  document.getElementById(
    "bgmMuteBtn"
  );

function renderBgmSettings() {
  const percent =
    Math.round(
      bgmMasterVolume * 100
    );

  if (bgmVolumeSlider) {
    bgmVolumeSlider.value =
      String(percent);
  }

  if (bgmVolumeValue) {
    bgmVolumeValue.textContent =
      `${percent}%`;
  }

  if (bgmMuteBtn) {
    bgmMuteBtn.textContent =
      bgmMuted
        ? "🔇 音樂關閉"
        : "🔊 音樂開啟";
  }

  refreshCurrentBgmVolume();
}

if (settingsBtn) {
  settingsBtn.setAttribute(
    "aria-expanded",
    "false"
  );

  settingsBtn.onclick =
    event => {
      event.stopPropagation();

      settingsPanel?.classList.toggle(
        "hidden"
      );

      settingsBtn.setAttribute(
        "aria-expanded",
        String(
          !settingsPanel?.classList.contains(
            "hidden"
          )
        )
      );
    };
}

if (closeSettingsBtn) {
  closeSettingsBtn.onclick =
    () => {
      settingsPanel?.classList.add(
        "hidden"
      );
    };
}

if (bgmVolumeSlider) {
  bgmVolumeSlider.oninput =
    event => {
      bgmMasterVolume =
        Number(
          event.target.value
        )
        /
        100;

      localStorage.setItem(
        "battleTabsBgmVolumeV2",
        String(bgmMasterVolume)
      );

      if (
        bgmMasterVolume
        >
        0
      ) {
        bgmMuted = false;

        localStorage.setItem(
          "battleTabsBgmMuted",
          "false"
        );
      }

      renderBgmSettings();

      if (!bgmUnlocked) {
        unlockBgm();
      }
    };
}

if (bgmMuteBtn) {
  bgmMuteBtn.onclick =
    () => {
      bgmMuted =
        !bgmMuted;

      localStorage.setItem(
        "battleTabsBgmMuted",
        String(bgmMuted)
      );

      renderBgmSettings();

      if (
        !bgmMuted
        &&
        !bgmUnlocked
      ) {
        unlockBgm();
      }
    };
}

document.addEventListener(
  "pointerdown",
  event => {
    if (
      !settingsPanel
      ||
      settingsPanel.classList.contains(
        "hidden"
      )
    ) {
      return;
    }

    if (
      !settingsPanel.contains(
        event.target
      )
      &&
      event.target
      !==
      settingsBtn
    ) {
      settingsPanel.classList.add(
        "hidden"
      );
    }
  }
);

document.addEventListener(
  "keydown",
  event => {
    if (
      event.key === "Escape"
      &&
      settingsPanel
      &&
      !settingsPanel.classList.contains(
        "hidden"
      )
    ) {
      settingsPanel.classList.add(
        "hidden"
      );

      settingsBtn?.setAttribute(
        "aria-expanded",
        "false"
      );

      settingsBtn?.focus();
    }
  }
);

renderBgmSettings();

const sfxVolumeSlider =
  document.getElementById(
    "sfxVolumeSlider"
  );

const sfxVolumeValue =
  document.getElementById(
    "sfxVolumeValue"
  );

const sfxMuteBtn =
  document.getElementById(
    "sfxMuteBtn"
  );

function renderSfxSettings() {
  const percent =
    Math.round(
      sfxMasterVolume * 100
    );

  if (sfxVolumeSlider) {
    sfxVolumeSlider.value =
      String(percent);
  }

  if (sfxVolumeValue) {
    sfxVolumeValue.textContent =
      `${percent}%`;
  }

  if (sfxMuteBtn) {
    sfxMuteBtn.textContent =
      sfxMuted
        ? "🔇 特效關閉"
        : "💥 特效開啟";
  }
}

if (sfxVolumeSlider) {
  sfxVolumeSlider.oninput =
    event => {
      sfxMasterVolume =
        Number(
          event.target.value
        )
        /
        100;

      localStorage.setItem(
        "battleTabsSfxVolume",
        String(sfxMasterVolume)
      );

      if (
        sfxMasterVolume
        >
        0
      ) {
        sfxMuted = false;

        localStorage.setItem(
          "battleTabsSfxMuted",
          "false"
        );
      }

      renderSfxSettings();
    };
}

if (sfxMuteBtn) {
  sfxMuteBtn.onclick =
    () => {
      sfxMuted =
        !sfxMuted;

      localStorage.setItem(
        "battleTabsSfxMuted",
        String(sfxMuted)
      );

      renderSfxSettings();
    };
}

renderSfxSettings();


// ======================================================
// 大廳子選單
// ======================================================

function showLobbyPane(paneId) {
  const paneIds = [
    "lobbyMainMenu",
    "lobbyCreatePane",
    "lobbyJoinPane",
    "lobbyHelpPane"
  ];

  paneIds.forEach(id => {
    const pane = document.getElementById(id);
    if (pane) {
      pane.classList.toggle("hidden", id !== paneId);
    }
  });

  const status = document.getElementById("lobbyStatus");
  if (status) {
    status.textContent = "";
  }
}

const openCreateRoomBtn = document.getElementById("openCreateRoomBtn");
if (openCreateRoomBtn) {
  openCreateRoomBtn.onclick = () => showLobbyPane("lobbyCreatePane");
}

const openJoinRoomBtn = document.getElementById("openJoinRoomBtn");
if (openJoinRoomBtn) {
  openJoinRoomBtn.onclick = () => {
    showLobbyPane("lobbyJoinPane");
    requestAnimationFrame(() => {
      document.getElementById("roomCodeInput")?.focus();
    });
  };
}

const openHowToPlayBtn = document.getElementById("openHowToPlayBtn");
if (openHowToPlayBtn) {
  openHowToPlayBtn.onclick = () => showLobbyPane("lobbyHelpPane");
}

document.querySelectorAll("[data-lobby-back]").forEach(button => {
  button.onclick = () => showLobbyPane("lobbyMainMenu");
});

showLobbyPane("lobbyMainMenu");


// ======================================================
// WebSocket
// ======================================================

function wsUrl() {

  const protocol =
    location.protocol === "https:"
      ? "wss"
      : "ws";


  return (
    `${protocol}://${location.host}/ws`
  );
}


function connectSocket(onOpen) {

  socket =
    new WebSocket(
      wsUrl()
    );


  socket.onopen =
    () => {

      if (reconnectTimer) {

        clearTimeout(
          reconnectTimer
        );

        reconnectTimer = null;
      }


      if (onOpen) {
        onOpen();
      }
    };


  socket.onmessage =
    event => {

      let msg;


      try {

        msg =
          JSON.parse(
            event.data
          );

      } catch (error) {

        console.error(
          "WebSocket JSON error:",
          error
        );

        return;
      }


      handleMessage(
        msg
      );
    };


  socket.onclose =
    () => {

      if (intentionalClose) {
        return;
      }


      if (
        !roomCode
        ||
        !playerId
      ) {

        const status =
          document.getElementById(
            "lobbyStatus"
          );


        if (status) {

          status.textContent =
            "連線中斷，請重新連線。";
        }


        return;
      }


      scheduleReconnect();
    };


  socket.onerror =
    error => {

      console.error(
        "WebSocket error:",
        error
      );
    };
}


// ======================================================
// 自動重連
// ======================================================

function scheduleReconnect() {

  const status =
    document.getElementById(
      "statusText"
    );


  if (status) {

    status.textContent =
      "連線中斷，正在自動重新連線…";
  }


  if (reconnectTimer) {
    return;
  }


  reconnectTimer =
    setTimeout(
      () => {

        reconnectTimer = null;


        connectSocket(
          () => {

            send(
              "resume_room",
              {
                room_code:
                  roomCode,

                player_id:
                  playerId
              }
            );

          }
        );

      },
      1000
    );
}


// ======================================================
// 傳訊息
// ======================================================

function send(
  type,
  payload = {}
) {

  if (
    socket
    &&
    socket.readyState
      ===
      WebSocket.OPEN
  ) {

    socket.send(
      JSON.stringify({
        type,
        ...payload
      })
    );


    return true;
  }


  if (
    roomCode
    &&
    playerId
  ) {

    scheduleReconnect();

  } else {

    alert(
      "目前沒有連上遊戲伺服器，請重新整理頁面。"
    );
  }


  return false;
}


// ======================================================
// 建立房間
// ======================================================

const createRoomBtn =
  document.getElementById(
    "createRoomBtn"
  );


if (createRoomBtn) {

  createRoomBtn.onclick =
    () => {

      const status =
        document.getElementById(
          "lobbyStatus"
        );


      if (status) {

        status.textContent =
          "建立房間中...";
      }


      connectSocket(
        () => {

          send(
            "create_room"
          );

        }
      );
    };
}


// ======================================================
// 加入房間
// ======================================================

const joinRoomBtn =
  document.getElementById(
    "joinRoomBtn"
  );


const roomCodeInput =
  document.getElementById(
    "roomCodeInput"
  );

if (roomCodeInput && joinRoomBtn) {
  const syncJoinButton = () => {
    roomCodeInput.value =
      roomCodeInput.value
        .replace(/[^a-z0-9]/gi, "")
        .toUpperCase()
        .slice(0, 4);

    joinRoomBtn.disabled =
      roomCodeInput.value.length !== 4;
  };

  roomCodeInput.addEventListener(
    "input",
    () => {
      syncJoinButton();

      const status =
        document.getElementById(
          "lobbyStatus"
        );

      if (status) {
        status.textContent = "";
      }
    }
  );

  roomCodeInput.addEventListener(
    "keydown",
    event => {
      if (
        event.key === "Enter"
        &&
        roomCodeInput.value.length === 4
      ) {
        joinRoomBtn.click();
      }
    }
  );

  syncJoinButton();
}


if (joinRoomBtn) {

  joinRoomBtn.onclick =
    () => {

      const input =
        document.getElementById(
          "roomCodeInput"
        );


      if (!input) {
        return;
      }


      const code =
        input.value
          .trim()
          .toUpperCase();


      if (
        code.length !== 4
      ) {

        const status =
          document.getElementById(
            "lobbyStatus"
          );


        if (status) {

          status.textContent =
            "請輸入 4 碼房間代碼。";
        }


        return;
      }


      const status =
        document.getElementById(
          "lobbyStatus"
        );


      if (status) {

        status.textContent =
          "加入房間中...";
      }


      connectSocket(
        () => {

          send(
            "join_room",
            {
              room_code:
                code
            }
          );

        }
      );
    };
}


// ======================================================
// 處理 Server 訊息
// ======================================================

function handleMessage(msg) {


  // ====================================================
  // 建房成功
  // ====================================================

  if (
    msg.type ===
    "room_created"
  ) {

    roomCode =
      msg.room_code;

    playerId =
      msg.player_id;

    playerIndex =
      msg.player_index;


    const display =
      document.getElementById(
        "roomCodeDisplay"
      );


    if (display) {

      display.textContent =
        roomCode;
    }

    const copyStatus =
      document.getElementById(
        "copyRoomCodeStatus"
      );

    if (copyStatus) {
      copyStatus.textContent = "";
    }


    showScreen(
      "waiting"
    );


    return;
  }


  // ====================================================
  // 加入成功
  // ====================================================

  if (
    msg.type ===
    "joined_room"
  ) {

    roomCode =
      msg.room_code;

    playerId =
      msg.player_id;

    playerIndex =
      msg.player_index;


    beginSetup();

    return;
  }


  // ====================================================
  // 對手加入
  // ====================================================

  if (
    msg.type ===
    "opponent_joined"
  ) {

    beginSetup();

    return;
  }


  // ====================================================
  // 重連成功
  // ====================================================

  if (
    msg.type ===
    "room_resumed"
  ) {

    roomCode =
      msg.room_code;

    playerId =
      msg.player_id;

    playerIndex =
      msg.player_index;

    latestState =
      msg.state;


    if (
      latestState.phase
      ===
      "battle"
    ) {

      showScreen(
        "battle"
      );

      renderBattle();

    } else if (
      latestState.phase
      ===
      "finished"
    ) {

      showResultOverlay(
        latestState.you_won
      );

    } else if (
      latestState.phase
      ===
      "setup"
    ) {
      beginSetup();
      selectedLineup = normalizeLineup(latestState.own_lineup || selectedLineup);
      setupShips = latestState.own_ships || [];
      setupCover = latestState.own_cover || null;
      setupLocked = latestState.own_ready === true;
      renderSetup();
    }


    return;
  }


  // ====================================================
  // 對手斷線 / 重連
  // ====================================================

  if (
    msg.type ===
    "connection_notice"
  ) {

    const status =
      document.getElementById(
        "statusText"
      );


    if (status) {

      status.textContent =
        msg.message
        ||
        "對手連線狀態改變";
    }


    return;
  }


  // ====================================================
  // 擊沉
  // ====================================================

  if (
    msg.type ===
    "ship_sunk"
  ) {

    showSunkModal(
      msg.title
      ||
      "戰艦被擊沉！",

      msg.message
      ||
      ""
    );


    return;
  }


  // ====================================================
  // 遊戲結束
  // ====================================================

  if (
    msg.type ===
    "game_over"
  ) {

    // The following finished state contains the final attack and the outcome.
    if (latestState?.phase !== "battle") {
      showResultOverlay(msg.you_won);
    }


    return;
  }


  // ====================================================
  // State
  // ====================================================

  if (
    msg.type ===
    "state"
  ) {

    const previousBattle = latestState?.phase === "battle" ? latestState : null;
    latestState = msg.state;


    if (
      msg.state.phase
      ===
      "setup"
    ) {

      const status =
        document.getElementById(
          "setupStatus"
        );


      if (status) {

        status.textContent =
          msg.state.both_ready
            ?
            "雙方已準備完成"
            :
            "等待雙方完成部署";
      }
    }


    if (
      msg.state.phase
      ===
      "battle"
    ) {

      showScreen(
        "battle"
      );

      renderBattle(previousBattle);
    }


    if (
      msg.state.phase
      ===
      "finished"
    ) {

      const revealResult = () => {
        if (latestState === msg.state) showResultOverlay(msg.state.you_won);
      };
      const animationDuration = previousBattle ? renderBattle(previousBattle) : 0;
      if (animationDuration) {
        window.setTimeout(revealResult, animationDuration);
      } else {
        revealResult();
      }
    }


    return;
  }


  // ====================================================
  // Error
  // ====================================================

  if (
    msg.type ===
    "error"
  ) {

    alert(
      msg.message
    );

    return;
  }
}


// ======================================================
// 一鍵複製房間代碼
// ======================================================

const copyRoomCodeBtn =
  document.getElementById(
    "copyRoomCodeBtn"
  );

if (copyRoomCodeBtn) {
  copyRoomCodeBtn.onclick =
    async () => {

      if (!roomCode) {
        return;
      }

      const status =
        document.getElementById(
          "copyRoomCodeStatus"
        );

      try {
        if (
          navigator.clipboard
          &&
          window.isSecureContext
        ) {
          await navigator.clipboard.writeText(roomCode);
        } else {
          const textarea =
            document.createElement("textarea");

          textarea.value = roomCode;
          textarea.setAttribute("readonly", "");
          textarea.style.position = "fixed";
          textarea.style.opacity = "0";

          document.body.appendChild(textarea);
          textarea.select();

          document.execCommand("copy");
          textarea.remove();
        }

        if (status) {
          status.textContent =
            `已複製房號 ${roomCode} ✓`;
        }

        copyRoomCodeBtn.textContent =
          "已複製";

        setTimeout(
          () => {
            copyRoomCodeBtn.textContent =
              "複製房號";

            if (status) {
              status.textContent = "";
            }
          },
          1800
        );

      } catch (error) {

        console.error(
          "複製房號失敗:",
          error
        );

        if (status) {
          status.textContent =
            `房號：${roomCode}，請手動複製`;
        }
      }
    };
}


// ======================================================
// 開始部署
// ======================================================

function beginSetup() {

  showScreen(
    "setup"
  );


  const roomCodeTop =
    document.getElementById(
      "roomCodeTop"
    );


  if (roomCodeTop) {

    roomCodeTop.textContent =
      roomCode;
  }


  const playerLabel =
    document.getElementById(
      "playerLabel"
    );


  if (playerLabel) {

    playerLabel.textContent =
      `玩家 ${playerIndex + 1}`;
  }


  setupShips = [];
  setupCover = null;
  coverPlacementActive = false;

  setupShipIndex = 0;

  setupLocked = false;

  selectedSetupShip = null;

  selectedPlacementShipId = null;

  draggingShipIndex = null;
  coverDragPointerId = null;

  dragOffsetRow = 0;

  dragOffsetCol = 0;

  direction =
    0;


  updateDirectionButtons();

  renderSetup();
}


// ======================================================
// 基本棋盤工具
// ======================================================

function key(
  row,
  col
) {

  return (
    `${row},${col}`
  );
}


function inBounds(
  row,
  col
) {

  return (
    row >= 0
    &&
    row < BOARD_SIZE
    &&
    col >= 0
    &&
    col < BOARD_SIZE
  );
}


function renderBoard(
  container,
  onClick
) {

  if (!container) {
    return;
  }


  container.innerHTML =
    "";

  for (
    let row = 0;
    row < BOARD_SIZE;
    row++
  ) {

    for (
      let col = 0;
      col < BOARD_SIZE;
      col++
    ) {

      const cell =
        document.createElement(
          "button"
        );


      cell.type =
        "button";


      cell.className =
        "cell";


      cell.dataset.row =
        row;


      cell.dataset.col =
        col;


      if (onClick) {

        cell.onclick =
          () => {

            onClick(
              row,
              col
            );
          };
      }


      container.appendChild(
        cell
      );
    }
  }
}


// ======================================================
// 找棋盤格
// ======================================================

function getBoardCell(
  board,
  row,
  col
) {

  return [
    ...board.querySelectorAll(
      ".cell"
    )
  ].find(
    cell => {

      return (
        Number(
          cell.dataset.row
        )
        ===
        row
        &&
        Number(
          cell.dataset.col
        )
        ===
        col
      );
    }
  );
}


// ======================================================
// 顯示角色船身
// ======================================================

function renderShipSprites(
  board,
  ships,
  lineup = selectedLineup
) {

  if (
    !board
    ||
    !ships
  ) {
    return;
  }


  const boardRect =
    board.getBoundingClientRect();


  ships.forEach(
    ship => {

      let definition =
        SHIP_TYPES.find(
          item =>
            item.id
            ===
            ship.id
        );


      if (
        !definition
        ||
        !definition.sprite
        ||
        !ship.cells
        ||
        !ship.cells.length
      ) {
        return;
      }


      definition = { ...definition,
        sprite: "/static/images/ships/character-ship-sprites.png",
        logo: "/static/images/ships/character-line-logos.png"
      };
      const cells =
        ship.cells.map(
          cellKey => {
            const [row, col] =
              cellKey
                .split(",")
                .map(Number);

            return getBoardCell(
              board,
              row,
              col
            );
          }
        ).filter(Boolean);


      if (!cells.length) {
        return;
      }


      const rects =
        cells.map(
          cell =>
            cell.getBoundingClientRect()
        );


      const minLeft =
        Math.min(
          ...rects.map(
            rect => rect.left
          )
        );


      const minTop =
        Math.min(
          ...rects.map(
            rect => rect.top
          )
        );


      const maxRight =
        Math.max(
          ...rects.map(
            rect => rect.right
          )
        );


      const maxBottom =
        Math.max(
          ...rects.map(
            rect => rect.bottom
          )
        );


      const horizontalSpan =
        Math.max(
          maxRight - minLeft,
          maxBottom - minTop
        );


      const cellSize =
        rects[0].width;


      const angle =
        getPlacedShipRotation(
          ship
        );


      const occupiedWidth =
        angle % 180 === 0
          ? horizontalSpan
          : cellSize;


      const occupiedHeight =
        angle % 180 === 0
          ? cellSize
          : horizontalSpan;


      const centerX =
        minLeft
        +
        occupiedWidth / 2;


      const centerY =
        minTop
        +
        occupiedHeight / 2;


      const visual =
        document.createElement(
          "div"
        );


      visual.className =
        "ship-visual";

      visual.style.left =
        `${centerX - horizontalSpan / 2 - boardRect.left}px`;

      visual.style.top =
        `${centerY - cellSize / 2 - boardRect.top}px`;

      visual.style.width =
        `${horizontalSpan}px`;

      visual.style.height =
        `${cellSize}px`;

      visual.style.transform =
        `rotate(${angle}deg)`;


      const sprite =
        document.createElement(
          "div"
        );


      sprite.className =
        `ship-sprite ship-sprite--${definition.id}`;

      sprite.style.backgroundImage =
        `url("${definition.sprite}")`;

      sprite.setAttribute(
        "role",
        "img"
      );

      sprite.setAttribute(
        "aria-label",
        `${definition.name} character ship`
      );


      const logo =
        document.createElement(
          "div"
        );


      logo.className =
        `ship-logo ship-logo--${definition.id}`;

      logo.style.backgroundImage =
        `url("${definition.logo}")`;

      logo.setAttribute(
        "role",
        "img"
      );

      logo.setAttribute(
        "aria-label",
        `${definition.name} logo`
      );

      logo.style.width =
        `${cellSize * 0.78}px`;

      logo.style.height =
        `${cellSize * 0.78}px`;

      const quadrant = { destroyer: "0 0", radar: "100% 0", shield: "0 100%", missile: "100% 100%" }[ship.id];
      sprite.style.backgroundSize = ship.id === "missile" ? "188% 200%" : "200% 200%";
      sprite.style.backgroundPosition = quadrant;
      sprite.style.transform = ship.id === "destroyer" ? "scale(1.45)" : "none";
      sprite.style.bottom = "0";
      sprite.style.clipPath = "none";
      logo.style.backgroundSize = "200% 200%";
      logo.style.backgroundPosition = quadrant;
      logo.style.left = ["radar", "missile"].includes(ship.id) ? "12%" : "88%";
      if (ship.sunk && board.id === "enemyBoard") {
        visual.classList.add("sunk-ship-revealed");
        visual.style.opacity = "0.85";
        visual.setAttribute("aria-label", `已擊沉 ${definition.name}`);
      }

      if (CREW_ART[lineup]) {
        // Scale the full ship sprite uniformly; hull length follows its occupied cells.
        const crewWidth = Math.min(horizontalSpan, cellSize * definition.size);
        const shipIndex = SHIP_TYPES.findIndex(item => item.id === ship.id);
        const [cropStart, cropEnd] = CREW_SHIP_WINDOWS[lineup][shipIndex];
        const crewHeight = crewWidth * 724 / (cropEnd - cropStart);
        const crewLeft = (horizontalSpan - crewWidth) / 2;
        visual.dataset.crewLineup = lineup;
        const crewShip = makeCrewArt("crew-board-ship", lineup, ship.id, "ships");
        const crewHead = makeCrewArt("crew-board-head", lineup, ship.id, "portraits");
        const crewRail = makeCrewArt("crew-board-ship crew-board-rail", lineup, ship.id, "ships");
        [crewShip, crewRail].forEach(part => {
          part.style.width = `${crewWidth}px`;
          part.style.height = `${crewHeight}px`;
          part.style.left = `${crewLeft}px`;
          part.style.transform = "none";
        });
        crewHead.style.width = `${cellSize * 0.9}px`;
        crewHead.style.height = `${cellSize * 0.92}px`;
        const raisedPirate = lineup === "blacktide" && ship.id === "missile";
        crewHead.style.left = `${crewLeft + crewWidth * (raisedPirate ? 0.22 : 0.08)}px`;
        crewHead.style.bottom = `${cellSize * (raisedPirate ? 0.34 : 0.12)}px`;
        // Let the portrait rotate with its ship; keep it above the hull and rail.
        crewHead.style.zIndex = "2";
        crewHead.setAttribute("aria-hidden", "true");
        crewHead.removeAttribute("role");
        crewHead.removeAttribute("aria-label");
        crewRail.setAttribute("aria-hidden", "true");
        crewRail.removeAttribute("role");
        crewRail.removeAttribute("aria-label");
        visual.append(crewShip, crewRail, crewHead);
      } else {
        visual.append(sprite, logo);
      }

      board.appendChild(
        visual
      );
    }
  );
}


// ======================================================
// 建立一艘船的格子
// ======================================================

function buildShipCells(
  size,
  startRow,
  startCol,
  shipDirection
) {

  const cells =
    [];


  for (
    let i = 0;
    i < size;
    i++
  ) {

    let row =
      startRow;

    let col =
      startCol;


    if (shipDirection === 90) {
      row += i;
    } else if (shipDirection === 180) {
      col -= i;
    } else if (shipDirection === 270) {
      row -= i;
    } else {
      col += i;
    }


    if (
      !inBounds(
        row,
        col
      )
    ) {

      return null;
    }


    cells.push(
      key(
        row,
        col
      )
    );
  }


  return cells;
}


// ======================================================
// 判斷已放船方向
// ======================================================

function getPlacedShipRotation(
  ship
) {

  if (
    !ship
    ||
    ship.cells.length < 2
  ) {

    return 0;
  }


  const first =
    ship.cells[0]
      .split(",")
      .map(Number);


  const second =
    ship.cells[1]
      .split(",")
      .map(Number);


  if (first[0] === second[0]) {
    return second[1] > first[1] ? 0 : 180;
  }


  return second[0] > first[0] ? 90 : 270;
}


// ======================================================
// 碰撞檢查
// ======================================================

function hasSetupCollision(
  testCells,
  ignoredShipIndex = null
) {

  const occupied =
    new Set();


  setupShips.forEach(
    (
      ship,
      index
    ) => {

      if (
        index
        ===
        ignoredShipIndex
      ) {

        return;
      }


      ship.cells.forEach(
        cell => {

          occupied.add(
            cell
          );
        }
      );
    }
  );


  return testCells.some(
    cell =>
      cell === setupCover || occupied.has(
        cell
      )
  );
}

function applySetupFormation(formation) {
  if (setupLocked || setupShips.length !== 0) return;

  const anchors = {
    scattered: [[0, 0, 0], [1, 7, 90], [5, 1, 0], [6, 7, 90]],
    corners: [[0, 0, 0], [0, 9, 90], [7, 0, 90], [6, 6, 0]],
    clustered: [[2, 2, 0], [2, 5, 90], [5, 2, 90], [5, 5, 0]]
  };
  const chosen = anchors[formation];
  if (formation !== "random" && !chosen) return;
  const placements = [];

  for (let index = 0; index < SHIP_TYPES.length; index += 1) {
    const shipType = SHIP_TYPES[index];
    let placement = null;
    const candidates = formation === "random"
      ? Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, cell) => [Math.floor(cell / BOARD_SIZE), cell % BOARD_SIZE, Math.random() < 0.5 ? 0 : 90]).sort(() => Math.random() - 0.5)
      : [chosen[index]];

    const occupied = new Set(placements.flatMap(item => item.cells));
    for (const [row, col, angle] of candidates) {
      const cells = buildShipCells(shipType.size, row, col, angle);
      if (cells?.includes(setupCover) && formation !== "random") {
        document.getElementById("setupStatus").textContent = "陣型會與掩體重疊，請先移動掩體再套用。";
        return;
      }
      if (cells && cells.every(cell => cell !== setupCover && !occupied.has(cell))) {
        placement = { id: shipType.id, cells };
        break;
      }
    }
    if (!placement) return;
    placements.push(placement);
  }

  setupShips = placements;
  coverPlacementActive = false;
  document.getElementById("setupStatus").textContent = "";
  selectedSetupShip = null;
  selectedPlacementShipId = null;
  setupShipIndex = placements.length;
  renderSetup();
}


// ======================================================
// 部署畫面
// ======================================================

function renderSetup() {
  renderLineupPicker();
  const clearSetupBtn = document.getElementById("clearSetupBtn");
  if (clearSetupBtn) {
    clearSetupBtn.disabled = setupLocked || (setupShips.length === 0 && !setupCover);
    clearSetupBtn.onclick = () => {
      if (setupLocked) return;
      setupShips = [];
      setupCover = null;
      coverPlacementActive = false;
      clearSetupDrag();
      document.getElementById("setupStatus").textContent = "";
      selectedSetupShip = null;
      selectedPlacementShipId = null;
      setupShipIndex = 0;
      direction = 0;
      updateDirectionButtons();
      renderSetup();
    };
  }
  document.querySelectorAll("[data-formation]").forEach(button => {
    button.disabled = setupLocked || setupShips.length > 0;
    button.title = setupShips.length > 0 ? "清空目前部署後即可套用陣型" : "一鍵套用此陣型";
    button.onclick = () => applySetupFormation(button.dataset.formation);
  });

  const board =
    document.getElementById(
      "setupBoard"
    );


  if (!board) {
    return;
  }


  // ====================================================
  // 先畫空棋盤
  // ====================================================

  renderBoard(
    board,
    tryPlaceShip
  );
  const coverCell = renderCover(board, setupCover, selectedLineup);
  if (coverCell && !setupLocked) {
    coverCell.classList.add("draggable-cover");
    coverCell.onpointerdown = event => {
      if (event.button !== 0 || !event.isPrimary) return;
      event.preventDefault();
      coverDragPointerId = event.pointerId;
      coverCell.setPointerCapture(event.pointerId);
      document.body.classList.add("dragging-ship");
    };
  }

  const coverButton = document.getElementById("placeCoverBtn");
  coverButton.disabled = setupLocked || Boolean(setupCover);
  coverButton.dataset.obstacleTheme = selectedLineup;
  coverButton.classList.toggle("current", coverPlacementActive);
  coverButton.setAttribute("aria-pressed", String(coverPlacementActive));
  document.getElementById("coverCardName").textContent = COVER_NAMES[selectedLineup];
  document.getElementById("coverCardStatus").textContent = setupLocked
    ? "已鎖定"
    : coverPlacementActive
      ? "準備放置，請點棋盤空格"
      : setupCover
        ? "已部署，按住棋盤上的掩體可移動"
        : "尚未部署，點選卡片開始放置";


  // ====================================================
  // 顯示所有船
  // ====================================================

  setupShips.forEach(
    (
      ship,
      shipIndex
    ) => {

      ship.cells.forEach(
        cellKey => {

          const [
            row,
            col
          ] =
            cellKey
              .split(",")
              .map(Number);


          const cell =
            getBoardCell(
              board,
              row,
              col
            );


          if (!cell) {
            return;
          }


          cell.classList.add(
            "ship"
          );


          if (
            selectedSetupShip
            ===
            shipIndex
          ) {

            cell.classList.add(
              "selected-ship"
            );
          }


          // ==================================================
          // 確認部署後不能再調整
          // ==================================================

          if (setupLocked) {

            cell.onclick = null;

            cell.onpointerdown = null;

            return;
          }


          if (coverPlacementActive) {
            cell.onclick = () => tryPlaceShip(row, col);
            return;
          }

          // ==================================================
          // 點一下選船
          // ==================================================

          cell.onclick =
            event => {

              event.preventDefault();

              event.stopPropagation();


              selectedSetupShip =
                shipIndex;


              direction =
                getPlacedShipRotation(
                  ship
                );


              updateDirectionButtons();

              renderSetup();
            };


          // ==================================================
          // 開始拖曳
          // ==================================================

          cell.onpointerdown =
            event => {

              if (setupLocked) {
                return;
              }


              event.preventDefault();

              event.stopPropagation();


              selectedSetupShip =
                shipIndex;


              draggingShipIndex =
                shipIndex;


              direction =
                getPlacedShipRotation(
                  ship
                );


              const [
                firstRow,
                firstCol
              ] =
                ship.cells[0]
                  .split(",")
                  .map(Number);


              // 抓住船哪一格
              dragOffsetRow =
                row - firstRow;

              dragOffsetCol =
                col - firstCol;


              updateDirectionButtons();


              document.body.classList.add(
                "dragging-ship"
              );
            };
        }
      );
    }
  );


  renderShipSprites(
    board,
    setupShips
  );


  // ====================================================
  // 船列表
  // ====================================================

  const list =
    document.getElementById(
      "shipList"
    );


  if (list) {

    list.innerHTML =
      "";


    SHIP_TYPES.forEach(
      shipType => {

        const card =
          document.createElement(
            "div"
          );


        card.className =
          "ship-card";


        const placed =
          setupShips.some(
            ship =>
              ship.id
              ===
              shipType.id
          );


        if (placed) {
          card.classList.add(
            "used"
          );

          card.setAttribute(
            "aria-disabled",
            "true"
          );
        }


        if (
          !placed
          &&
          selectedPlacementShipId
          ===
          shipType.id
        ) {

          card.classList.add(
            "current"
          );
        }


        let stateText =
          "尚未部署";


        if (placed) {

          stateText =
            setupLocked
              ?
              "已鎖定"
              :
              "已使用（請點棋盤上的船調整）";
        } else if (
          selectedPlacementShipId
          ===
          shipType.id
        ) {
          stateText =
            "準備放置";
        }


        card.innerHTML = `
          <div class="ship-card-main">
            <div class="ship-card-art">
              <div
                class="ship-card-logo ship-card-logo--${shipType.id}"
                style="background-image: url('${shipType.logo}')"
                role="img"
                aria-label="${shipType.name} 角色 logo"
              ></div>

              <div
                class="ship-card-sprite ship-card-sprite--${shipType.id}"
                style="background-image: url('${shipType.sprite}')"
                role="img"
                aria-label="${shipType.name} 船隻"
              ></div>
            </div>

            <div class="ship-card-copy">
              <strong>
                ${getShipDisplayName(shipType.id)}
              </strong>

              <span>
                長度 ${shipType.size}
                ｜${shipType.description}
              </span>

              <span>
                ${stateText}
              </span>
            </div>
          </div>
        `;

        if (CREW_ART[selectedLineup]) {
          card.querySelector(".ship-card-art").replaceChildren(
            makeCrewArt("crew-card-portrait", selectedLineup, shipType.id, "portraits"),
            makeCrewArt("crew-card-ship", selectedLineup, shipType.id, "ships")
          );
        }


        if (!placed && !setupLocked) {
          card.onclick =
            () => {
              coverPlacementActive = false;
              selectedPlacementShipId =
                shipType.id;

              selectedSetupShip =
                null;

              direction =
                0;

              updateDirectionButtons();
              renderSetup();
            };
        }


        list.appendChild(
          card
        );
      }
    );
  }


  // ====================================================
  // 旋轉按鈕
  // ====================================================

  const rotateButton =
    document.getElementById(
      "rotateBtn"
    );


  if (rotateButton) {

    rotateButton.disabled =
      setupLocked;
  }


  // ====================================================
  // 確認部署
  // ====================================================

  const confirm =
    document.getElementById(
      "confirmSetupBtn"
    );


  if (confirm) {

    confirm.disabled =
      setupShips.length
      !==
      SHIP_TYPES.length
      ||
      !setupCover
      ||
      setupLocked;
  }
}


// ======================================================
// 放新船
// ======================================================

function tryPlaceShip(
  row,
  col
) {

  if (setupLocked) {
    return;
  }


  if (coverPlacementActive) {
    const position = key(row, col);
    if (!moveSetupCover(position)) {
      document.getElementById("coverCardStatus").textContent = "這格已有戰艦，請選擇其他空格。";
      return;
    }
    renderSetup();
    return;
  }

  // 正在拖船，不要同時新增船
  if (
    draggingShipIndex
    !==
    null
  ) {

    return;
  }


  if (
    setupShips.length
    >=
    SHIP_TYPES.length
  ) {

    return;
  }


  const shipType =
    SHIP_TYPES.find(
      item =>
        item.id
        ===
        selectedPlacementShipId
    );


  if (!shipType) {
    alert(
      "請先從艦隊清單選擇要放置的船"
    );

    return;
  }


  const cells =
    buildShipCells(
      shipType.size,
      row,
      col,
      direction
    );


  if (!cells) {

    alert(
      "超出戰場範圍"
    );

    return;
  }


  if (
    hasSetupCollision(
      cells
    )
  ) {

    alert(
      "戰艦不能與其他戰艦或掩體重疊"
    );

    return;
  }


  setupShips.push({
    id:
      shipType.id,

    cells
  });


  setupShipIndex =
    setupShips.length;

  selectedPlacementShipId =
    null;


  selectedSetupShip =
    setupShips.length - 1;


  direction =
    getPlacedShipRotation(
      setupShips[
        selectedSetupShip
      ]
    );


  updateDirectionButtons();

  // 放置完成後立即重畫，讓船身與 logo 同步出現在棋盤上
  renderSetup();
}


// ======================================================
// 移動已放的船
// ======================================================

function moveSetupShip(
  shipIndex,
  startRow,
  startCol
) {

  if (setupLocked) {
    return false;
  }


  const ship =
    setupShips[
      shipIndex
    ];


  if (!ship) {
    return false;
  }


  const definition =
    SHIP_TYPES.find(
      item =>
        item.id
        ===
        ship.id
    );


  if (!definition) {
    return false;
  }


  const shipDirection =
    getPlacedShipRotation(
      ship
    );


  const newCells =
    buildShipCells(
      definition.size,
      startRow,
      startCol,
      shipDirection
    );


  if (!newCells) {

    return false;
  }


  if (
    hasSetupCollision(
      newCells,
      shipIndex
    )
  ) {

    return false;
  }


  ship.cells =
    newCells;


  selectedSetupShip =
    shipIndex;


  return true;
}


// ======================================================
// 全域 pointerup：使用放開位置決定船或掩體的落點
// ======================================================

function moveSetupCover(position) {
  if (setupShips.some(ship => ship.cells.includes(position))) return false;
  setupCover = position;
  coverPlacementActive = false;
  return true;
}

function clearSetupDrag() {
  draggingShipIndex = null;
  coverDragPointerId = null;
  document.body.classList.remove("dragging-ship");
}

document.addEventListener("pointerup", event => {
  const draggingCover = coverDragPointerId === event.pointerId;
  if (setupLocked || (!draggingCover && draggingShipIndex === null)) return;

  const shipIndex = draggingShipIndex;
  clearSetupDrag();

  const board = document.getElementById("setupBoard");
  const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest(".cell");
  if (cell && board?.contains(cell)) {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    if (draggingCover) {
      moveSetupCover(key(row, col));
    } else {
      moveSetupShip(shipIndex, row - dragOffsetRow, col - dragOffsetCol);
    }
  }

  renderSetup();
});

document.addEventListener("pointercancel", event => {
  if (coverDragPointerId === event.pointerId || draggingShipIndex !== null) {
    clearSetupDrag();
  }
});
window.addEventListener("blur", clearSetupDrag);

// ======================================================
// 旋轉船
// ======================================================

function rotateSetupShip(
  shipIndex,
  newDirection
) {

  if (setupLocked) {
    return false;
  }


  const ship =
    setupShips[
      shipIndex
    ];


  if (!ship) {
    return false;
  }


  const definition =
    SHIP_TYPES.find(
      item =>
        item.id
        ===
        ship.id
    );


  if (!definition) {
    return false;
  }


  const [
    startRow,
    startCol
  ] =
    ship.cells[0]
      .split(",")
      .map(Number);


  const newCells =
    buildShipCells(
      definition.size,
      startRow,
      startCol,
      newDirection
    );


  if (!newCells) {

    alert(
      "這個方向會超出戰場範圍"
    );

    return false;
  }


  if (
    hasSetupCollision(
      newCells,
      shipIndex
    )
  ) {

    alert(
      "旋轉後會撞到其他戰艦或掩體"
    );

    return false;
  }


  ship.cells =
    newCells;


  direction =
    newDirection;


  return true;
}


// ======================================================
// 更新方向按鈕
// ======================================================

function updateDirectionButtons() {

  const rotateButton =
    document.getElementById(
      "rotateBtn"
    );


  if (rotateButton) {

    rotateButton.textContent =
      `右轉 90°（目前 ${direction}°）`;
  }
}


// ======================================================
// 旋轉 90 度
// ======================================================

const rotateBtn =
  document.getElementById(
    "rotateBtn"
  );


if (rotateBtn) {

  rotateBtn.onclick =
    () => {

      if (setupLocked) {
        return;
      }


      const nextDirection =
        (direction + 90) % 360;


      if (
        selectedSetupShip
        !==
        null
      ) {

        const rotated =
          rotateSetupShip(
          selectedSetupShip,
            nextDirection
          );


        if (!rotated) {
          updateDirectionButtons();
          renderSetup();
          return;
        }
      } else {
        direction =
          nextDirection;
      }


      updateDirectionButtons();

      renderSetup();
    };
}


// ======================================================
// 確認部署：從這一刻鎖死
// ======================================================

document.getElementById("placeCoverBtn").onclick = () => {
  coverPlacementActive = !coverPlacementActive;
  selectedPlacementShipId = null;
  selectedSetupShip = null;
  renderSetup();
};

const confirmSetupBtn =
  document.getElementById(
    "confirmSetupBtn"
  );


if (confirmSetupBtn) {

  confirmSetupBtn.onclick =
    () => {

      if (
        setupLocked
        ||
        !setupCover
        ||
        setupShips.length
        !==
        SHIP_TYPES.length
      ) {

        return;
      }


      const sent =
        send(
          "submit_setup",
          {
            room_code:
              roomCode,

            player_id:
              playerId,

            ships:
              setupShips,
            lineup: selectedLineup,
            cover: setupCover
          }
        );


      if (!sent) {
        return;
      }


      // =================================================
      // 正式鎖定
      // =================================================

      setupLocked =
        true;
      coverPlacementActive = false;


      clearSetupDrag();

      selectedSetupShip =
        null;


      const status =
        document.getElementById(
          "setupStatus"
        );


      if (status) {

        status.textContent =
          "部署已確認，不能再調整，等待對手...";
      }


      renderSetup();
    };
}


// ======================================================
// 戰鬥畫面
// ======================================================

function renderCover(board, position, lineup, attacks = {}, previousAttacks = null) {
  if (!board || !position) return;
  board.dataset.obstacleTheme = lineup;

  const [row, col] = position.split(",").map(Number);
  const cell = getBoardCell(board, row, col);
  if (!cell) return;

  const destroyed = attacks[position] === "obstacle";
  const marker = document.createElement("span");
  marker.className = "obstacle-marker";
  marker.setAttribute("aria-hidden", "true");
  cell.classList.add("obstacle-cell");
  cell.classList.toggle("obstacle-destroyed", destroyed);
  if (destroyed && previousAttacks && previousAttacks[position] !== "obstacle") {
    cell.classList.add("obstacle-impact-cover");
  }
  const name = COVER_NAMES[normalizeLineup(lineup)];
  cell.title = `${name}${destroyed ? "（已擊破）" : ""}：${COVER_RULE}`;
  const radarReading = cell.classList.contains("radar-center") ? ` 雷達讀數 ${cell.textContent}` : "";
  cell.setAttribute("aria-label", cell.title + radarReading);
  cell.append(marker);
  return cell;
}

// The impact in fire.mp3 starts about two seconds after launch.
const ATTACK_FLIGHT_MS = 2000;
const ATTACK_IMPACT_MS = 650;
const ATTACK_SHOT_INTERVAL_MS = 120;
let battleEffectsPlaying = false;

function getNewAttacks(attacks, previousAttacks) {
  if (!previousAttacks) return [];

  return Object.entries(attacks).filter(([position, outcome]) =>
    !Object.hasOwn(previousAttacks, position) &&
    (outcome === "hit" || outcome === "miss" || outcome === "obstacle")
  );
}

function animateNewAttacks(board, newAttacks, playLaunch = false) {
  if (!board) return 0;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let duration = 0;

  newAttacks.forEach(([position, outcome], index) => {
    const delay = index * ATTACK_SHOT_INTERVAL_MS;
    if (reducedMotion) {
      if (playLaunch) window.setTimeout(() => playFireSound(index), delay);
      else window.setTimeout(() => playImpactSound(outcome), delay + ATTACK_FLIGHT_MS);
      return;
    }

    const [row, col] = position.split(",").map(Number);
    const cell = getBoardCell(board, row, col);
    if (!cell) return;

    const pendingClass = outcome === "obstacle" ? (playLaunch ? "obstacle-cell" : null) : outcome;
    if (pendingClass) cell.classList.remove(pendingClass);

    const impactDuration = outcome === "obstacle" ? 480 : ATTACK_IMPACT_MS;
    const impact = document.createElement("span");
    impact.className = `attack-impact attack-impact--${outcome}`;
    impact.setAttribute("aria-hidden", "true");
    const projectile = document.createElement("span");
    projectile.className = "attack-projectile";
    impact.append(projectile);
    let illustration = null;
    if (outcome !== "obstacle") {
      illustration = document.createElement("canvas");
      illustration.className = "attack-illustration";
      illustration.width = 540;
      illustration.height = 380;
      impact.classList.add("attack-impact--illustrated");
      impact.append(illustration);
    }
    impact.addEventListener("animationstart", event => {
      if (event.animationName === "attack-flight" && playLaunch) {
        playFireSound(index);
      } else if (event.animationName === "attack-burst") {
        if (pendingClass) cell.classList.add(pendingClass);
        if (!playLaunch) playImpactSound(outcome);
        if (illustration) playAttackIllustration(illustration, outcome, impactDuration);
      }
    });
    cell.style.setProperty("--attack-delay", `${delay}ms`);
    cell.style.setProperty("--attack-flight", `${ATTACK_FLIGHT_MS}ms`);
    cell.style.setProperty("--attack-impact", `${impactDuration}ms`);
    cell.classList.add("attack-animating");
    cell.append(impact);
    impact.addEventListener("animationend", event => {
      if (event.animationName === "attack-burst") {
        impact.remove();
        cell.classList.remove("attack-animating");
      }
    });

    duration = Math.max(duration, delay + ATTACK_FLIGHT_MS + impactDuration);
  });

  return duration;
}

const RADAR_SWEEP_MS = 1450;

function animateRadarScan(board, scan, previousBattle) {
  if (!board || !scan || !previousBattle || scan.id === previousBattle.radar_scan?.id) {
    return 0;
  }

  const first = getBoardCell(board, Math.max(0, scan.row - 1), Math.max(0, scan.col - 1));
  const last = getBoardCell(board, Math.min(BOARD_SIZE - 1, scan.row + 1), Math.min(BOARD_SIZE - 1, scan.col + 1));
  if (!first || !last) return 0;

  const sweep = document.createElement("span");
  sweep.className = "radar-sweep";
  sweep.setAttribute("aria-hidden", "true");
  sweep.style.left = `${first.offsetLeft}px`;
  sweep.style.top = `${first.offsetTop}px`;
  sweep.style.width = `${last.offsetLeft + last.offsetWidth - first.offsetLeft}px`;
  sweep.style.height = `${last.offsetTop + last.offsetHeight - first.offsetTop}px`;
  sweep.style.setProperty("--radar-sweep-duration", `${RADAR_SWEEP_MS}ms`);
  board.append(sweep);
  window.setTimeout(() => sweep.remove(), RADAR_SWEEP_MS);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return 0;

  const reading = getBoardCell(board, scan.row, scan.col)?.querySelector(".radar-reading");
  reading?.classList.add("radar-reading-reveal");
  return RADAR_SWEEP_MS;
}

function renderBattle(previousBattle = null) {

  const state =
    latestState;


  if (!state) {
    return;
  }

  selectedLineup = normalizeLineup(state.own_lineup || selectedLineup);
  document.body.dataset.lineup = selectedLineup;


  const roomDisplay =
    document.getElementById(
      "battleRoomCode"
    );


  if (roomDisplay) {

    roomDisplay.textContent =
      roomCode;
  }


  const turnText =
    document.getElementById(
      "turnText"
    );


  if (turnText) {

    turnText.textContent =
      state.is_your_turn
        ?
        "你的回合"
        :
        "對手回合";
  }


  const statusText =
    document.getElementById(
      "statusText"
    );


  if (statusText) {

    statusText.textContent =
      state.message
      ||
      (
        state.is_your_turn
          ?
          "選擇攻擊格子"
          :
          "等待對手行動"
      );
  }


  const enemyPanel =
    document.getElementById(
      "enemyPanel"
    );


  const skillPanel =
    document.getElementById(
      "skillPanel"
    );


  const yourTurn =
    state.is_your_turn === true;


  if (enemyPanel) {
    enemyPanel.classList.toggle(
      "your-turn-highlight",
      yourTurn
    );
  }


  if (skillPanel) {
    skillPanel.classList.toggle(
      "your-turn-highlight",
      yourTurn
    );
  }


  const ownBoard =
    document.getElementById(
      "ownBoard"
    );


  const enemyBoard =
    document.getElementById(
      "enemyBoard"
    );


  renderBoard(
    ownBoard,
    null
  );


  renderBoard(
    enemyBoard,
    onEnemyClick
  );


  // ====================================================
  // 自己棋盤
  // ====================================================

  const ownShipCells =
    new Set(
      state.own_ships.flatMap(
        ship =>
          ship.cells
      )
    );


  if (ownBoard) {

    [
      ...ownBoard.children
    ].forEach(
      cell => {

        const cellKey =
          key(
            Number(
              cell.dataset.row
            ),
            Number(
              cell.dataset.col
            )
          );


        if (
          ownShipCells.has(
            cellKey
          )
        ) {

          cell.classList.add(
            "ship"
          );
        }


        const attackState =
          state.own_attacks[
            cellKey
          ];


        if (
          attackState ===
          "hit"
        ) {

          cell.classList.add(
            "hit"
          );
        }


        if (
          attackState ===
          "miss"
        ) {

          cell.classList.add(
            "miss"
          );
        }
      }
    );
  }


  renderShipSprites(
    ownBoard,
    state.own_ships
  );


  // ====================================================
  // 敵方棋盤
  // ====================================================

  if (enemyBoard) {

    [
      ...enemyBoard.children
    ].forEach(
      cell => {

        const cellKey =
          key(
            Number(
              cell.dataset.row
            ),
            Number(
              cell.dataset.col
            )
          );


        const attackState =
          state.enemy_attacks[
            cellKey
          ];


        if (
          attackState ===
          "hit"
        ) {

          cell.classList.add(
            "hit"
          );
        }


        if (
          attackState ===
          "miss"
        ) {

          cell.classList.add(
            "miss"
          );
        }


        // Radar 中心
        if (
          state.radar_numbers
          &&
          state.radar_numbers[
            cellKey
          ]
          !==
          undefined
        ) {

          cell.classList.add(
            "radar-center"
          );


          const reading = document.createElement("span");
          reading.className = "radar-reading";
          reading.textContent = state.radar_numbers[cellKey];
          cell.append(reading);
        }


        cell.disabled =
          !state.is_your_turn;
      }
    );
  }


  renderCover(
    ownBoard, state.own_cover, state.own_lineup || selectedLineup,
    state.own_attacks, previousBattle?.own_attacks
  );
  renderCover(
    enemyBoard, state.enemy_cover, normalizeLineup(state.enemy_lineup),
    state.enemy_attacks, previousBattle?.enemy_attacks
  );

  renderShipSprites(enemyBoard, state.enemy_sunk_ships || [], normalizeLineup(state.enemy_lineup));

  const incomingAttacks = getNewAttacks(state.own_attacks, previousBattle?.own_attacks);
  const outgoingAttacks = getNewAttacks(state.enemy_attacks, previousBattle?.enemy_attacks);
  const duration = Math.max(
    animateNewAttacks(ownBoard, incomingAttacks),
    animateNewAttacks(enemyBoard, outgoingAttacks, true),
    animateRadarScan(enemyBoard, state.radar_scan, previousBattle)
  );
  battleEffectsPlaying = Boolean(state.is_your_turn && duration);
  if (battleEffectsPlaying) {
    const targets = enemyBoard?.querySelectorAll(".cell") ?? [];
    targets.forEach(cell => { cell.disabled = true; });
    window.setTimeout(() => {
      if (latestState !== state) return;
      battleEffectsPlaying = false;
      targets.forEach(cell => { cell.disabled = false; });
      renderSkills(state);
    }, duration);
  }
  renderSkills(state);
  return duration;
}


// ======================================================
// 技能
// ======================================================

function renderSkills(state) {

  const list =
    document.getElementById(
      "skillList"
    );


  if (!list) {
    return;
  }


  list.innerHTML =
    "";


  state.own_ships.forEach(
    ship => {

      const definition =
        SHIP_TYPES.find(
          item =>
            item.id
            ===
            ship.id
        );


      if (!definition) {
        return;
      }


      const card =
        document.createElement(
          "div"
        );


      card.className =
        "skill-card";


      card.innerHTML = `
        <strong>
          ${getShipDisplayName(ship.id, state.own_lineup || selectedLineup)}
          ${
            ship.sunk
              ?
              "（已沉沒）"
              :
              ""
          }
        </strong>

        <span>
          ${definition.description}
        </span>
      `;

      if (CREW_ART[state.own_lineup]) {
        card.prepend(makeCrewArt("crew-skill-portrait", state.own_lineup, ship.id, "portraits"));
      }


      const button =
        document.createElement(
          "button"
        );


      button.className =
        "skill-btn";


      const disabled =
        (
          !state.is_your_turn
          ||
          battleEffectsPlaying
          ||
          ship.sunk
          ||
          ship.cooldown_remaining
            >
            0
        );


      button.disabled =
        disabled;


      if (
        ship.cooldown_remaining
        >
        0
      ) {

        button.textContent =
          `冷卻 ${ship.cooldown_remaining} 回合`;

      } else {

        button.textContent =
          "使用技能";
      }


      if (!disabled) {

        button.onclick =
          () => {

            // Shield 直接啟動
            if (
              ship.id
              ===
              "shield"
            ) {

              const sent =
                send(
                  "use_skill",
                  {
                    room_code:
                      roomCode,

                    player_id:
                      playerId,

                    skill:
                      "shield"
                  }
                );


              if (sent) {

                selectedSkill =
                  null;
              }


              return;
            }


            // Destroyer / Radar / Missile
            selectedSkill =
              ship.id;


            const status =
              document.getElementById(
                "statusText"
              );


            if (status) {

              status.textContent =
                `已選擇 ${getShipDisplayName(ship.id, state.own_lineup || selectedLineup)}，請點敵方格子`;
            }


            renderSkills(
              state
            );
          };
      }


      if (
        selectedSkill
        ===
        ship.id
      ) {

        button.classList.add(
          "active"
        );
      }


      card.appendChild(
        button
      );


      list.appendChild(
        card
      );
    }
  );
}


// ======================================================
// 攻擊音效
// ======================================================

const fireAudio = new Audio("/static/audio/fire.mp3");
fireAudio.preload = "auto";
const impactAudio = {
  hit: new Audio("/static/audio/impact-hit.wav"),
  miss: new Audio("/static/audio/impact-splash.wav"),
  obstacle: new Audio("/static/audio/impact-cover.wav")
};
Object.values(impactAudio).forEach(audio => { audio.preload = "auto"; });

function playAttackSound(source, baseVolume) {
  const volume = getSfxVolume(baseVolume);
  if (volume === 0) return;

  const audio = source.cloneNode();
  audio.volume = volume;
  audio.currentTime = 0;

  audio.play().catch(error => {
    console.debug("attack sound blocked:", error);
  });
}

function playFireSound(index) {
  playAttackSound(fireAudio, Math.min(0.58 + index * 0.085, 0.95));
}

function playImpactSound(outcome) {
  playAttackSound(impactAudio[outcome], outcome === "miss" ? 0.64 : 0.72);
}


// ======================================================
// 點敵方格子
// ======================================================

function onEnemyClick(
  row,
  col
) {

  if (
    !latestState
    ||
    !latestState.is_your_turn
    ||
    battleEffectsPlaying
  ) {

    return;
  }


  if (
    !socket
    ||
    socket.readyState
      !==
      WebSocket.OPEN
  ) {

    scheduleReconnect();

    return;
  }


  // 技能
  if (selectedSkill) {

    const skillToUse =
      selectedSkill;

    const sent =
      send(
        "use_skill",
        {
          room_code:
            roomCode,

          player_id:
            playerId,

          skill:
            skillToUse,

          row,
          col
        }
      );


    if (sent) selectedSkill = null;

    return;
  }


  // 普攻
  send(
    "attack",
    {
      room_code:
        roomCode,

      player_id:
        playerId,

      row,
      col
    }
  );
}


// ======================================================
// 擊沉通知
// ======================================================

let sunkToastTimer = null;

function hideSunkModal() {
  const modal =
    document.getElementById(
      "sunkModal"
    );

  if (!modal) {
    return;
  }

  modal.classList.add(
    "hidden"
  );

  modal.classList.remove(
    "show"
  );
}

function showSunkModal(
  title,
  message
) {

  const modal =
    document.getElementById(
      "sunkModal"
    );

  const modalTitle =
    document.getElementById(
      "sunkModalTitle"
    );

  const modalText =
    document.getElementById(
      "sunkModalText"
    );

  if (
    !modal
    ||
    !modalTitle
    ||
    !modalText
  ) {
    return;
  }

  modalTitle.textContent =
    title;

  modalText.textContent =
    message;

  if (sunkToastTimer) {
    clearTimeout(
      sunkToastTimer
    );
  }

  modal.classList.remove(
    "hidden"
  );

  requestAnimationFrame(
    () => {
      modal.classList.add(
        "show"
      );
    }
  );

  sunkToastTimer =
    setTimeout(
      () => {
        hideSunkModal();
        sunkToastTimer = null;
      },
      2600
    );
}


const closeSunkModalBtn =
  document.getElementById(
    "closeSunkModalBtn"
  );


if (closeSunkModalBtn) {

  closeSunkModalBtn.onclick =
    () => {

      if (sunkToastTimer) {
        clearTimeout(
          sunkToastTimer
        );

        sunkToastTimer = null;
      }

      hideSunkModal();
    };
}


// ======================================================
// WIN / LOSE
// ======================================================

function showResultOverlay(
  youWon
) {

  const existing =
    document.getElementById(
      "finalGameResult"
    );

  if (existing) {
    return;
  }

  settingsPanel?.classList.add(
    "hidden"
  );

  hideSunkModal();

  const overlay =
    document.createElement(
      "div"
    );

  overlay.id =
    "finalGameResult";

  overlay.className =
    youWon
      ? "result-overlay result-overlay--win"
      : "result-overlay result-overlay--lose";

  const video =
    document.createElement(
      "video"
    );

  video.className =
    "result-video";

  video.src =
    youWon
      ? "/static/videos/win.mp4"
      : "/static/videos/lose.mp4";

  video.autoplay = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "auto";
  video.muted = false;
  video.volume = getSfxVolume(1);

  // 結算時關掉遊戲 BGM，讓 WIN / LOSE 影片自己的聲音播放。
  lobbyBgm.volume = 0;
  gameBgm.volume = 0;

  document.querySelectorAll(
    ".battle-bg-video, .setup-bg-video"
  ).forEach(
    backgroundVideo => {
      backgroundVideo.pause();
      backgroundVideo.removeAttribute("src");
      backgroundVideo.load();
    }
  );

  const shade =
    document.createElement(
      "div"
    );

  shade.className =
    "result-shade";

  const content =
    document.createElement(
      "div"
    );

  content.className =
    "result-content";

  const title =
    document.createElement(
      "div"
    );

  title.className =
    "result-title";

  title.textContent =
    youWon
      ? "WIN"
      : "LOSE";

  const message =
    document.createElement(
      "div"
    );

  message.className =
    "result-message";

  message.textContent =
    youWon
      ? "你擊沉了敵方全部戰艦"
      : "你的艦隊已全數被擊沉";

  const button =
    document.createElement(
      "button"
    );

  button.className =
    "result-back-btn";

  button.textContent =
    "回到大廳";

  button.onclick =
    () => {

      intentionalClose =
        true;

      location.reload();
    };

  content.append(
    title,
    message,
    button
  );

  overlay.append(
    video,
    shade,
    content
  );

  document.body.appendChild(
    overlay
  );

  document.body.classList.add(
    "game-result-open"
  );

  video.addEventListener(
    "error",
    () => {
      overlay.classList.add(
        "result-overlay--video-fallback"
      );
      video.classList.add(
        "hidden"
      );
    },
    { once: true }
  );

  video.currentTime = 0;
  video.load();

  const startResultVideo = () => {
    video.play().catch(
      error => {
        console.debug(
          "Result video autoplay with sound blocked:",
          error
        );

        // 某些瀏覽器仍可能限制自動有聲播放；
        // 先顯示影片，使用者第一次點擊結算畫面時再立刻開聲。
        video.muted = true;
        video.play().catch(() => {});

        const unlockResultAudio = () => {
          video.muted = false;
          video.volume = getSfxVolume(1);
          video.play().catch(() => {});
          overlay.removeEventListener("pointerdown", unlockResultAudio);
        };

        overlay.addEventListener(
          "pointerdown",
          unlockResultAudio
        );
      }
    );
  };

  if (video.readyState >= 3) {
    startResultVideo();
  } else {
    video.addEventListener(
      "canplay",
      startResultVideo,
      { once: true }
    );
  }
}


// ======================================================
// 回首頁
// ======================================================

const resultBackBtn =
  document.getElementById(
    "resultBackBtn"
  );


if (resultBackBtn) {

  resultBackBtn.onclick =
    () => {

      intentionalClose =
        true;


      location.reload();
    };
}


const backLobbyBtn =
  document.getElementById(
    "backLobbyBtn"
  );


if (backLobbyBtn) {

  backLobbyBtn.onclick =
    () => {

      intentionalClose =
        true;


      location.reload();
    };
}
