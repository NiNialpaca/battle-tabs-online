const SHIP_TYPES = [
  {
    id: "destroyer",
    name: "Destroyer",
    skillLabel: "隨機轟炸",
    size: 2,
    cooldown: 3,
    description: "攻擊指定格，再從周圍隨機攻擊最多 4 格。礁岩不能瞄準，追加攻擊會略過礁岩與打過的格子。",
    sprite: "/static/images/ships/character-ship-sprites.png",
    logo: "/static/images/ships/character-line-logos.png"
  },
  {
    id: "radar",
    name: "Radar Ship",
    skillLabel: "雷達掃描",
    size: 3,
    cooldown: 3,
    description: "顯示指定格周圍 3×3 範圍內的敵艦格數（含中心格），並攻擊指定格一次。",
    sprite: "/static/images/ships/character-ship-sprites.png",
    logo: "/static/images/ships/character-line-logos.png"
  },
  {
    id: "shield",
    name: "Shield Ship",
    skillLabel: "護盾",
    size: 3,
    cooldown: 4,
    description: "啟動後，對手下一次攻擊你時，若上下左右有未被攻擊的鄰格，攻擊會隨機偏移到其中一格；否則仍攻擊原目標。",
    sprite: "/static/images/ships/character-ship-sprites.png",
    logo: "/static/images/ships/character-line-logos.png"
  },
  {
    id: "missile",
    name: "Missile Ship",
    skillLabel: "十字飛彈",
    size: 4,
    cooldown: 4,
    description: "攻擊中心與上下左右，最多 5 格。打過的格子會略過，護盾可偏轉首發飛彈。",
    sprite: "/static/images/ships/character-ship-sprites.png",
    logo: "/static/images/ships/character-line-logos.png"
  }
];

const BOARD_SIZE = 10;

const REEF_ART = {
  "square-2x2": { name: "方礁", rows: 2, cols: 2, crop: [59, 65, 1135, 1123] },
  "corner-3x2": { name: "缺角礁", rows: 2, cols: 3, crop: [40, 227, 1174, 793] },
  "long-2x3": { name: "長礁", rows: 3, cols: 2, crop: [343, 79, 568, 879] }
};
const REEF_IMAGE_SIZE = 1254;
let setupReefs = [];
let setupReefCells = new Set();

const LINEUPS = [
  { id: "nailong", name: "奶家大軍" },
  { id: "tidewatch", name: "星際遠征隊" },
  { id: "dawn", name: "晨港出航隊" },
  { id: "blacktide", name: "烏骸海盜團" },
  { id: "darkknights", name: "黑曜誓衛團" }
];

const SHIP_DISPLAY_NAMES = {
  nailong: {
    destroyer: "奶蛋・驅逐艦",
    radar: "奶蛇・雷達艦",
    shield: "奶雞・護盾艦",
    missile: "奶蛙・飛彈艦"
  },
  tidewatch: {
    destroyer: "零音-01・脈衝驅逐艦", radar: "雷序-02・星域偵察艦", shield: "光羽-03・光盾防衛艦", missile: "星隼-04・軌道飛彈艦"
  },
  dawn: {
    destroyer: "顧凌舟・火砲驅逐艦", radar: "蘇青禾・雷達偵察艦", shield: "沈朝雨・潮汐護盾艦", missile: "白雲程・飛彈巡洋艦"
  },
  blacktide: {
    destroyer: "Scarlett・掠襲炮艦", radar: "Atlas・海圖偵察艦", shield: "Drake・鐵甲護衛艦", missile: "Mira・火箭掠奪艦"
  },
  darkknights: {
    destroyer: "赤誓・破城槌",
    radar: "苔影・幽視者",
    shield: "紫棘・暮壁",
    missile: "熔燼・末日齊射"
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

const CREW_COMPOSITE_SHIPS = {
  nailong: {
    destroyer: { src: "/static/images/ships/crew-units/nailong-destroyer-v2.png?v=crew-units-2", width: 1774, height: 887 },
    radar: { src: "/static/images/ships/crew-units/nailong-radar-v2.png?v=crew-units-2", width: 1774, height: 887 },
    shield: { src: "/static/images/ships/crew-units/nailong-shield.png?v=crew-units-1", width: 2048, height: 682 },
    missile: { src: "/static/images/ships/crew-units/nailong-missile.png?v=crew-units-1", width: 1774, height: 887 }
  },
  tidewatch: {
    destroyer: { src: "/static/images/ships/crew-units/tidewatch-destroyer.png?v=crew-units-2", width: 421, height: 214 },
    radar: { src: "/static/images/ships/crew-units/tidewatch-radar.png?v=crew-units-2", width: 477, height: 225 },
    shield: { src: "/static/images/ships/crew-units/tidewatch-shield.png?v=crew-units-2", width: 488, height: 220 },
    missile: { src: "/static/images/ships/crew-units/tidewatch-missile.png?v=crew-units-2", width: 628, height: 230 }
  },
  dawn: {
    destroyer: { src: "/static/images/ships/crew-units/dawn-destroyer.png?v=crew-units-3", width: 426, height: 286 },
    radar: { src: "/static/images/ships/crew-units/dawn-radar.png?v=crew-units-3", width: 473, height: 264 },
    shield: { src: "/static/images/ships/crew-units/dawn-shield.png?v=crew-units-3", width: 492, height: 298 },
    missile: { src: "/static/images/ships/crew-units/dawn-missile.png?v=crew-units-3", width: 629, height: 333 }
  },
  blacktide: {
    destroyer: { src: "/static/images/ships/crew-units/blacktide-destroyer.png?v=crew-units-2", width: 436, height: 247 },
    radar: { src: "/static/images/ships/crew-units/blacktide-radar.png?v=crew-units-2", width: 514, height: 234 },
    shield: { src: "/static/images/ships/crew-units/blacktide-shield.png?v=crew-units-2", width: 554, height: 245 },
    missile: { src: "/static/images/ships/crew-units/blacktide-missile.png?v=crew-units-2", width: 639, height: 245 }
  },
  darkknights: {
    destroyer: { src: "/static/images/ships/crew-units/darkknights-destroyer.png?v=crew-units-1", width: 483, height: 347 },
    radar: { src: "/static/images/ships/crew-units/darkknights-radar.png?v=crew-units-1", width: 550, height: 337 },
    shield: { src: "/static/images/ships/crew-units/darkknights-shield.png?v=crew-units-1", width: 543, height: 370 },
    missile: { src: "/static/images/ships/crew-units/darkknights-missile.png?v=crew-units-1", width: 575, height: 312 }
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

const NAILONG_SHIP_DIMENSIONS = {
  destroyer: { width: 1536, height: 1024 },
  radar: { width: 1536, height: 1024 },
  shield: { width: 1536, height: 1024 },
  missile: { width: 1536, height: 1024 }
};

function getNailongAsset(shipId, kind) {
  return kind === "logo"
    ? `/static/images/ships/${shipId}-logo.png`
    : `/static/images/ships/${shipId}.png?v=egg-expedition-3`;
}

function makeCrewCompositeArt(className, lineup, shipId) {
  const art = document.createElement("div");
  const sprite = CREW_COMPOSITE_SHIPS[lineup]?.[shipId];

  art.className = className;

  if (!sprite) {
    return art;
  }

  art.style.backgroundImage = `url("${sprite.src}")`;
  art.style.backgroundPosition = "center";
  art.style.backgroundRepeat = "no-repeat";
  art.style.backgroundSize = "contain";
  art.setAttribute("role", "img");
  art.setAttribute("aria-label", getShipDisplayName(shipId, lineup));

  return art;
}

function getShipDisplayName(shipId, lineup = selectedLineup) {
  return (
    SHIP_DISPLAY_NAMES[lineup]?.[shipId]
    ||
    SHIP_TYPES.find(item => item.id === shipId)?.name
    ||
    shipId
  );
}

const DEFAULT_LINEUP = LINEUPS[0].id;

function normalizeLineup(lineup) {
  return LINEUPS.some(item => item.id === lineup) ? lineup : DEFAULT_LINEUP;
}

let selectedLineup = DEFAULT_LINEUP;
let lineupConfirmed = false;
let lineupSubmitting = false;
let opponentLineupConfirmed = false;

const confirmLineupBtn = document.getElementById("confirmLineupBtn");
const lineupOptions = document.getElementById("lineupOptions");

function renderLineupFleet() {
  const details = document.getElementById("lineupFleetDetails");
  if (details.dataset.fleet === selectedLineup) return;

  const fleet = LINEUPS.find(lineup => lineup.id === selectedLineup);
  const switchingFleet = Boolean(details.dataset.fleet);
  details.dataset.fleet = fleet.id;
  document.getElementById("lineupFleetName").textContent = fleet.name;
  const cards = SHIP_TYPES.map(({ id, skillLabel, description }) => {
    const card = document.createElement("article");
    card.className = "lineup-ship-card";
    card.classList.toggle("lineup-ship-card--entering", switchingFleet);

    const ship = CREW_COMPOSITE_SHIPS[fleet.id][id];
    const image = document.createElement("img");
    image.className = "lineup-ship-image";
    image.src = ship.src;
    image.width = ship.width;
    image.height = ship.height;
    image.alt = "";

    const name = document.createElement("h4");
    name.textContent = getShipDisplayName(id, fleet.id);
    const skill = document.createElement("span");
    skill.className = "lineup-ship-skill";
    skill.textContent = skillLabel;
    const summary = document.createElement("p");
    summary.textContent = description;

    card.append(image, name, skill, summary);
    return card;
  });
  document.getElementById("lineupFleetShips").replaceChildren(...cards);
}

function renderLineupPicker() {
  const options = lineupOptions;
  if (!options.childElementCount) {
    for (const lineup of LINEUPS) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "lineup-option";
      button.dataset.fleet = lineup.id;
      button.setAttribute("aria-controls", "lineupFleetDetails");

      const ship = document.createElement("img");
      ship.className = "lineup-option-ship";
      const representativeShipId = lineup.id === "nailong" ? "missile" : "destroyer";
      if (["nailong", "darkknights"].includes(lineup.id)) {
        ship.classList.add(`lineup-option-ship--${lineup.id}`);
      }
      ship.src = CREW_COMPOSITE_SHIPS[lineup.id]?.[representativeShipId].src
        || getNailongAsset("shield", "sprite");
      ship.alt = "";

      const title = document.createElement("strong");
      title.textContent = lineup.name;
      button.append(ship, title);
      button.onclick = () => {
        selectedLineup = lineup.id;
        renderLineupPicker();
      };
      options.append(button);
    }
  }

  const locked = lineupConfirmed || lineupSubmitting;
  for (const button of options.children) {
    button.setAttribute("aria-pressed", String(button.dataset.fleet === selectedLineup));
    button.disabled = locked;
  }
  renderLineupFleet();
  confirmLineupBtn.disabled = lineupSubmitting;
  confirmLineupBtn.classList.toggle("lineup-cancel-btn", lineupConfirmed);
  confirmLineupBtn.textContent = lineupConfirmed ? "取消選擇" : "確認艦隊";
  document.getElementById("lineupStatus").textContent = lineupSubmitting
    ? (lineupConfirmed ? "正在取消選擇…" : "正在確認艦隊…")
    : lineupConfirmed
      ? "已確認，等待對手選擇艦隊。"
      : opponentLineupConfirmed
        ? "對手已確認艦隊。"
        : "選好後，按下確認艦隊。";
}

lineupOptions.addEventListener("keydown", event => {
  const buttons = [...lineupOptions.querySelectorAll("button")];
  const current = buttons.indexOf(event.target);
  if (current < 0 || event.target.disabled) return;

  let next;
  switch (event.key) {
    case "ArrowUp": next = (current + buttons.length - 1) % buttons.length; break;
    case "ArrowDown": next = (current + 1) % buttons.length; break;
    case "Home": next = 0; break;
    case "End": next = buttons.length - 1; break;
    default: return;
  }
  event.preventDefault();
  buttons[next].focus();
  buttons[next].click();
});

function showLineupSelection(state = null) {
  const entering = currentScreenName !== "lineup";
  const confirmed = state?.own_lineup_confirmed === true;
  if (entering || confirmed) {
    selectedLineup = normalizeLineup(state?.own_lineup);
  }
  if (entering || lineupConfirmed !== confirmed) lineupSubmitting = false;
  lineupConfirmed = confirmed;
  opponentLineupConfirmed = state?.opponent_lineup_confirmed === true;
  document.getElementById("lineupRoomCode").textContent = roomCode;
  document.getElementById("lineupPlayerLabel").textContent = `玩家 ${playerIndex + 1}`;
  if (entering) showScreen("lineup");
  renderLineupPicker();
}

confirmLineupBtn.onclick = () => {
  if (lineupSubmitting) return;
  const action = lineupConfirmed ? "cancel_lineup" : "confirm_lineup";
  const payload = { room_code: roomCode, player_id: playerId };
  if (!lineupConfirmed) payload.lineup = selectedLineup;
  if (!send(action, payload)) return;
  lineupSubmitting = true;
  renderLineupPicker();
};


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

  lineup:
    document.getElementById("lineupScreen"),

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
    name === "lineup"
    ||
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
      currentScreenName === "lineup"
      ||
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

function setSettingsOpen(open, restoreFocus = false) {
  settingsPanel?.classList.toggle("hidden", !open);
  settingsBtn?.setAttribute("aria-expanded", String(open));
  if (open) closeSettingsBtn?.focus();
  if (restoreFocus) settingsBtn?.focus();
}

if (settingsBtn) {
  settingsBtn.setAttribute("aria-expanded", "false");
  settingsBtn.onclick = () => setSettingsOpen(settingsPanel?.classList.contains("hidden") === true);
}

if (closeSettingsBtn) {
  closeSettingsBtn.onclick = () => setSettingsOpen(false, true);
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

document.addEventListener("pointerdown", event => {
  if (!settingsPanel || settingsPanel.classList.contains("hidden")) return;
  if (!settingsPanel.contains(event.target) && !settingsBtn?.contains(event.target)) {
    setSettingsOpen(false);
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && settingsPanel && !settingsPanel.classList.contains("hidden")) {
    event.preventDefault();
    setSettingsOpen(false, true);
  }
});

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

let lobbyReturnFocus = null;

function showLobbyPane(paneId, trigger = null) {
  if (trigger) lobbyReturnFocus = trigger;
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

  if (paneId === "lobbyMainMenu") {
    lobbyReturnFocus?.focus();
    lobbyReturnFocus = null;
  }
}

const openCreateRoomBtn = document.getElementById("openCreateRoomBtn");
if (openCreateRoomBtn) {
  openCreateRoomBtn.onclick = () => {
    showLobbyPane("lobbyCreatePane", openCreateRoomBtn);
    document.getElementById("createRoomBtn")?.focus();
  };
}

const openJoinRoomBtn = document.getElementById("openJoinRoomBtn");
if (openJoinRoomBtn) {
  openJoinRoomBtn.onclick = () => {
    showLobbyPane("lobbyJoinPane", openJoinRoomBtn);
    document.getElementById("roomCodeInput")?.focus();
  };
}

const openHowToPlayBtn = document.getElementById("openHowToPlayBtn");
if (openHowToPlayBtn) {
  openHowToPlayBtn.onclick = () => {
    showLobbyPane("lobbyHelpPane", openHowToPlayBtn);
    document.getElementById("lobbyHelpHeading")?.focus();
  };
}

document.querySelectorAll("[data-lobby-back]").forEach(button => {
  button.onclick = () => showLobbyPane("lobbyMainMenu");
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !event.defaultPrevented && currentScreenName === "lobby" && lobbyReturnFocus) {
    event.preventDefault();
    showLobbyPane("lobbyMainMenu");
  }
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


let lobbyRequestPending = false;
let requestedLobbyAction = null;

function connectSocket(onOpen) {

  socket =
    new WebSocket(
      wsUrl()
    );
  const connectedSocket = socket;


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

      if (connectedSocket !== socket) return;
      lobbyRequestPending = false;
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
      if (lobbyRequestPending) return;
      lobbyRequestPending = true;
      requestedLobbyAction = "create";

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
  const normalizeRoomCode = value => value.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 4);
  const syncJoinButton = () => {
    roomCodeInput.value = normalizeRoomCode(roomCodeInput.value);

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
        && !event.isComposing
        && event.keyCode !== 229
        && roomCodeInput.value.length === 4
      ) {
        joinRoomBtn.click();
      }
    }
  );

  roomCodeInput.addEventListener("paste", event => {
    const pasted = event.clipboardData?.getData("text/plain");
    if (pasted === undefined) return;
    event.preventDefault();
    roomCodeInput.value = normalizeRoomCode(pasted);
    roomCodeInput.dispatchEvent(new Event("input"));
  });

  syncJoinButton();
}


if (joinRoomBtn) {

  joinRoomBtn.onclick =
    () => {
      if (lobbyRequestPending) return;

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


      lobbyRequestPending = true;
      requestedLobbyAction = "join";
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
    lobbyRequestPending = false;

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
    lobbyRequestPending = false;

    roomCode =
      msg.room_code;

    playerId =
      msg.player_id;

    playerIndex =
      msg.player_index;


    showLineupSelection();

    return;
  }


  // ====================================================
  // 對手加入
  // ====================================================

  if (
    msg.type ===
    "opponent_joined"
  ) {

    showLineupSelection();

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

      if (!pendingAttackEffects) showResultOverlay(latestState.you_won);

    } else if (
      latestState.phase
      ===
      "setup"
    ) {
      if (currentScreenName !== "setup" || latestState.own_ready) beginSetup(latestState);
    } else if (latestState.phase === "lineup") {
      lineupSubmitting = false;
      showLineupSelection(latestState);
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

    let message = msg.message || "";
    if (Array.isArray(msg.ship_ids) && msg.ship_ids.length) {
      const names = msg.ship_ids.map(id => getShipDisplayName(id, msg.lineup)).join("、");
      message = msg.is_attacker ? `你擊沉了對方的 ${names}` : `你的 ${names} 被擊沉了`;
    }
    showSunkModal(msg.title || "戰艦被擊沉！", message);


    return;
  }


  // ====================================================
  // State
  // ====================================================

  if (
    msg.type ===
    "state"
  ) {

    const previousState = latestState;
    latestState =
      msg.state;

    if (latestState.phase === "lineup") {
      showLineupSelection(latestState);
      return;
    }


    if (
      msg.state.phase
      ===
      "setup"
    ) {

      if (currentScreenName !== "setup") beginSetup(latestState);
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

      renderBattleWithAttacks(previousState, latestState);
    }


    if (
      msg.state.phase
      ===
      "finished"
    ) {

      if (previousState?.phase === "battle") {
        renderBattleWithAttacks(previousState, latestState);
      }
      if (!pendingAttackEffects) showResultOverlay(latestState.you_won);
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

    if (currentScreenName === "lobby") {
      if (lobbyRequestPending) {
        const rejectedSocket = socket;
        socket = null;
        rejectedSocket?.close();
      }
      lobbyRequestPending = false;
      document.getElementById("lobbyStatus").textContent = msg.message;
      if (requestedLobbyAction === "join" && !document.getElementById("lobbyJoinPane").classList.contains("hidden")) {
        roomCodeInput.focus();
        roomCodeInput.select();
      }
      requestedLobbyAction = null;
      return;
    }

    if (currentScreenName === "lineup" && lineupSubmitting) {
      lineupSubmitting = false;
      renderLineupPicker();
      document.getElementById("lineupStatus").textContent = msg.message;
      return;
    }

    if (currentScreenName === "setup") {
      setupLocked = Boolean(latestState?.own_ready);
      document.getElementById("setupStatus").textContent = "等待雙方完成部署";
      renderSetup();
      setSetupActionStatus(msg.message);
      return;
    }

    if (currentScreenName === "battle") {
      document.getElementById("statusText").textContent = msg.message;
      return;
    }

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

let copyRoomCodeTimer;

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

          try {
            if (!document.execCommand("copy")) throw new Error("Copy command failed");
          } finally {
            textarea.remove();
            copyRoomCodeBtn.focus({ preventScroll: true });
          }
        }

        if (status) {
          status.textContent =
            `已複製房號 ${roomCode} ✓`;
        }

        copyRoomCodeBtn.textContent =
          "已複製";

        clearTimeout(copyRoomCodeTimer);
        copyRoomCodeTimer = setTimeout(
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

        clearTimeout(copyRoomCodeTimer);
        copyRoomCodeBtn.textContent = "複製房號";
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

function beginSetup(state) {
  setSetupActionStatus();
  setupReefs = state.own_reefs;
  setupReefCells = new Set(setupReefs.flatMap(reef => reef.cells));
  selectedLineup = normalizeLineup(state.own_lineup);
  document.body.dataset.lineup = selectedLineup;
  document.getElementById("setupLineupName").textContent = LINEUPS.find(lineup => lineup.id === selectedLineup).name;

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


  setupShips = state.own_ships || [];

  setupShipIndex = setupShips.length;

  setupLocked = state.own_ready === true;

  selectedSetupShip = null;

  selectedPlacementShipId = null;

  draggingShipIndex = null;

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


      definition = {
        ...definition,
        sprite: lineup === "nailong"
          ? getNailongAsset(ship.id, "sprite")
          : "/static/images/ships/character-ship-sprites.png",
        logo: lineup === "nailong"
          ? getNailongAsset(ship.id, "logo")
          : "/static/images/ships/character-line-logos.png"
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

      const fitCrewToCell = lineup === "darkknights";
      const targetShipOffset =
        !fitCrewToCell && definition.size >= 3 && ["shield", "missile"].includes(ship.id)
          ? cellSize * 0.08
          : 0;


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
        `${centerY - cellSize / 2 - boardRect.top - targetShipOffset}px`;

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
      if (ship.sunk) {
        visual.classList.add("ship-visual--sunk");
        visual.setAttribute("aria-label", `已擊沉 ${getShipDisplayName(ship.id, lineup)}`);
      }

      if (CREW_COMPOSITE_SHIPS[lineup]?.[ship.id]) {
        const baseCrewScale = definition.size >= 3
          ? (["shield", "missile"].includes(ship.id) ? 0.9 * 0.75 * 1.2 : 0.9)
          : 1;
        const crewScale = lineup === "nailong" && ship.id === "shield"
          ? baseCrewScale * 1.3
          : baseCrewScale;
        const combinedShip = fitCrewToCell
          ? { width: definition.size, height: 1 }
          : CREW_COMPOSITE_SHIPS[lineup][ship.id];
        const maxCrewWidth = fitCrewToCell
          ? horizontalSpan
          : Math.min(horizontalSpan, cellSize * definition.size) * crewScale;
        const crewWidth = fitCrewToCell
          ? Math.min(maxCrewWidth, cellSize * combinedShip.width / combinedShip.height)
          : maxCrewWidth;
        const crewHeight = crewWidth * combinedShip.height / combinedShip.width;
        const crewLeft = (horizontalSpan - crewWidth) / 2;
        const crewShip = makeCrewCompositeArt("crew-board-ship", lineup, ship.id);
        if (fitCrewToCell) {
          crewShip.style.backgroundImage = `url("/static/images/ships/crew-units/darkknights-${ship.id}-board.png")`;
          crewShip.style.backgroundSize = "100% 130%";
        }
        visual.dataset.crewLineup = lineup;
        crewShip.style.width = `${crewWidth}px`;
        crewShip.style.height = `${crewHeight}px`;
        crewShip.style.left = `${crewLeft}px`;
        crewShip.style.bottom = `${(cellSize - crewHeight) / 2}px`;
        crewShip.style.transform = "none";
        visual.append(crewShip);
      } else if (lineup === "nailong") {
        const nailongShip = document.createElement("div");
        nailongShip.className = "nailong-board-ship";
        nailongShip.style.backgroundImage = `url("${getNailongAsset(ship.id, "sprite")}")`;
        nailongShip.style.backgroundRepeat = "no-repeat";
        nailongShip.style.backgroundPosition = "center";
        nailongShip.style.backgroundSize = "contain";
        nailongShip.style.width = `${horizontalSpan}px`;
        nailongShip.style.height = `${Math.max(cellSize, horizontalSpan * 0.42)}px`;
        nailongShip.style.left = "0";
        nailongShip.style.bottom = `${(cellSize - Math.max(cellSize, horizontalSpan * 0.42)) / 2}px`;
        nailongShip.style.pointerEvents = "none";
        nailongShip.setAttribute("role", "img");
        nailongShip.setAttribute("aria-label", getShipDisplayName(ship.id, lineup));
        visual.append(nailongShip);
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
  shipDirection,
  allowOutside = false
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
      !allowOutside && !inBounds(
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

function inspectSetupPlacement(size, row, col, shipDirection, ignoredShipIndex = null) {
  const footprint = buildShipCells(size, row, col, shipDirection, true);
  const cells = footprint.filter(cell => inBounds(...cell.split(",").map(Number)));
  let reason = "";

  if (cells.length !== footprint.length) {
    reason = "超出棋盤範圍";
  } else if (cells.some(cell => setupReefCells.has(cell))) {
    reason = "會撞到礁岩";
  } else if (setupShips.some((ship, index) =>
    index !== ignoredShipIndex && ship.cells.some(cell => cells.includes(cell))
  )) {
    reason = "會撞到其他戰艦";
  }

  return { cells, reason };
}

let invalidSetupCells = [];
let setupPlacementFeedbackTimer;

function paintSetupPlacementFeedback() {
  const board = document.getElementById("setupBoard");
  board.querySelectorAll(".setup-placement-invalid").forEach(cell => {
    cell.classList.remove("setup-placement-invalid");
  });
  invalidSetupCells.forEach(cell => {
    getBoardCell(board, ...cell.split(",").map(Number))?.classList.add("setup-placement-invalid");
  });
}

function showSetupPlacementFeedback({ cells, reason }) {
  clearTimeout(setupPlacementFeedbackTimer);
  invalidSetupCells = reason ? cells : [];
  setSetupActionStatus(reason);
  paintSetupPlacementFeedback();

  if (reason && draggingShipIndex === null) {
    setupPlacementFeedbackTimer = setTimeout(() => {
      invalidSetupCells = [];
      paintSetupPlacementFeedback();
    }, 1500);
  }
}

function applySetupFormation(formation) {
  if (setupLocked || setupShips.length !== 0) return;

  const anchors = {
    scattered: [[0, 0, 0], [1, 7, 90], [5, 1, 0], [6, 7, 90]],
    corners: [[0, 0, 0], [0, 9, 90], [7, 0, 90], [6, 6, 0]],
    clustered: [[2, 2, 0], [2, 5, 90], [5, 2, 90], [5, 5, 0]]
  };
  const randomFormation = formation === "random";
  const chosen = anchors[formation];
  if (!randomFormation && !chosen) return;

  const occupied = new Set(setupReefCells);
  const placements = [];

  for (const [index, ship] of SHIP_TYPES.entries()) {
    const anchor = chosen?.[index];
    const candidates = [];

    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        for (const angle of [0, 90]) {
          const cells = buildShipCells(ship.size, row, col, angle);
          if (!cells || cells.some(cell => occupied.has(cell))) continue;

          // Keep preset ships as close to their original anchors as the map allows.
          const priority = randomFormation
            ? Math.random()
            : Math.abs(row - anchor[0]) + Math.abs(col - anchor[1]) + (angle === anchor[2] ? 0 : 2);
          candidates.push({ cells, priority });
        }
      }
    }

    candidates.sort((a, b) => a.priority - b.priority);
    const placement = candidates[0];
    if (!placement) {
      setSetupActionStatus("找不到可用的陣型，請手動部署。");
      return;
    }
    placements.push({ id: ship.id, cells: placement.cells });
    placement.cells.forEach(cell => occupied.add(cell));
  }

  setSetupActionStatus();
  setupShips = placements;
  selectedSetupShip = null;
  selectedPlacementShipId = null;
  setupShipIndex = placements.length;
  renderSetup();
}


// ======================================================
// 部署畫面
// ======================================================

const clearSetupBtn = document.getElementById("clearSetupBtn");
const clearSetupDialog = document.getElementById("clearSetupDialog");
const setupActionStatus = document.getElementById("setupActionStatus");

function setSetupActionStatus(message = "") {
  if (!message) {
    clearTimeout(setupPlacementFeedbackTimer);
    if (invalidSetupCells.length) {
      invalidSetupCells = [];
      paintSetupPlacementFeedback();
    }
  }
  if (setupActionStatus.textContent !== message) setupActionStatus.textContent = message;
}

clearSetupBtn?.addEventListener("click", () => {
  if (clearSetupBtn.disabled) return;
  clearSetupDialog.returnValue = "";
  clearSetupDialog.showModal();
});

clearSetupDialog?.addEventListener("close", () => {
  if (clearSetupDialog.returnValue !== "clear" || setupLocked || !setupShips.length) return;

  setSetupActionStatus();
  setupShips = [];
  selectedSetupShip = null;
  selectedPlacementShipId = null;
  setupShipIndex = 0;
  draggingShipIndex = null;
  dragOffsetRow = 0;
  dragOffsetCol = 0;
  direction = 0;
  document.body.classList.remove("dragging-ship");
  updateDirectionButtons();
  renderSetup();
  document.querySelector("#setupBoard .cell")?.focus({ preventScroll: true });
});

function renderSetup() {
  if (clearSetupBtn) clearSetupBtn.disabled = setupLocked || setupShips.length === 0;
  if (rotateBtn) rotateBtn.disabled = setupLocked;
  const progress = document.getElementById("setupPlacementCount");
  const countText = `已放置 ${setupShips.length} / ${SHIP_TYPES.length} 艘`;
  if (progress && progress.textContent !== countText) progress.textContent = countText;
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
  renderReefs(board, setupReefs);
  paintSetupPlacementFeedback();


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


              setSetupActionStatus();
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

        if (CREW_COMPOSITE_SHIPS[selectedLineup]?.[shipType.id]) {
          card.querySelector(".ship-card-art").replaceChildren(
            makeCrewCompositeArt("crew-card-ship", selectedLineup, shipType.id)
          );
        } else if (selectedLineup === "nailong") {
          const art = document.createElement("div");
          art.className = "crew-card-ship";
          art.style.backgroundImage = `url("${getNailongAsset(shipType.id, "sprite")}")`;
          art.style.backgroundRepeat = "no-repeat";
          art.style.backgroundPosition = "center";
          art.style.backgroundSize = "contain";
          art.setAttribute("role", "img");
          art.setAttribute("aria-label", getShipDisplayName(shipType.id, selectedLineup));
          card.querySelector(".ship-card-art").replaceChildren(art);
        }


        if (!placed && !setupLocked) {
          card.onclick =
            () => {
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
    setSetupActionStatus("請先從艦隊清單選擇要放置的船");

    return;
  }


  const placement = inspectSetupPlacement(shipType.size, row, col, direction);
  showSetupPlacementFeedback(placement);
  if (placement.reason) return;

  const { cells } = placement;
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

function inspectSetupDrag(event, shipIndex) {
  const ship = setupShips[shipIndex];
  const board = document.getElementById("setupBoard");
  const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest(".cell");

  if (!cell || !board.contains(cell)) {
    return { cells: ship.cells, reason: "超出棋盤範圍" };
  }

  return inspectSetupPlacement(
    ship.cells.length,
    Number(cell.dataset.row) - dragOffsetRow,
    Number(cell.dataset.col) - dragOffsetCol,
    getPlacedShipRotation(ship),
    shipIndex
  );
}

document.addEventListener("pointermove", event => {
  if (setupLocked || draggingShipIndex === null) return;
  showSetupPlacementFeedback(inspectSetupDrag(event, draggingShipIndex));
});

document.addEventListener("pointerup", event => {
  if (setupLocked || draggingShipIndex === null) return;

  const shipIndex = draggingShipIndex;
  const placement = inspectSetupDrag(event, shipIndex);
  draggingShipIndex = null;
  document.body.classList.remove("dragging-ship");
  showSetupPlacementFeedback(placement);

  if (!placement.reason) {
    setupShips[shipIndex].cells = placement.cells;
    selectedSetupShip = shipIndex;
  }
  renderSetup();
});

function cancelSetupDrag() {
  if (draggingShipIndex === null) return;
  draggingShipIndex = null;
  document.body.classList.remove("dragging-ship");
  setSetupActionStatus();
}

document.addEventListener("pointercancel", cancelSetupDrag);
window.addEventListener("blur", cancelSetupDrag);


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


  const placement = inspectSetupPlacement(
    definition.size, startRow, startCol, newDirection, shipIndex
  );
  showSetupPlacementFeedback(placement);
  if (placement.reason) return false;

  const newCells = placement.cells;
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


      setSetupActionStatus();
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
              setupShips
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

      setSetupActionStatus();

      draggingShipIndex =
        null;


      selectedSetupShip =
        null;


      document.body.classList.remove(
        "dragging-ship"
      );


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

function renderReefs(board, reefs = []) {
  if (!board) return;

  for (const reef of reefs) {
    const art = REEF_ART[reef.id];
    if (!art) continue;

    const rotation = reef.rotation ?? 0;
    const sideways = rotation === 90 || rotation === 270;
    const [rows, cols] = sideways ? [art.cols, art.rows] : [art.rows, art.cols];
    const overlay = document.createElement("span");
    overlay.className = `reef-art reef-art--${reef.id}`;
    overlay.classList.toggle("reef-art--sideways", sideways);
    overlay.style.gridArea = `${reef.row + 1} / ${reef.col + 1} / span ${rows} / span ${cols}`;
    overlay.setAttribute("aria-hidden", "true");

    const frame = document.createElement("span");
    frame.className = "reef-art-frame";
    frame.style.setProperty("--reef-rotation", `${rotation}deg`);
    const image = document.createElement("img");
    image.src = `/static/images/reefs/reef-${reef.id}.webp`;
    image.alt = "";
    const [left, top, width, height] = art.crop;
    image.style.left = `${-left / width * 100}%`;
    image.style.top = `${-top / height * 100}%`;
    image.style.width = `${REEF_IMAGE_SIZE / width * 100}%`;
    image.style.height = `${REEF_IMAGE_SIZE / height * 100}%`;
    frame.append(image);
    overlay.append(frame);
    board.append(overlay);

    for (const position of reef.cells) {
      const [row, col] = position.split(",").map(Number);
      const cell = getBoardCell(board, row, col);
      if (!cell) continue;

      cell.classList.add("reef-cell");
      cell.dataset.reefName = art.name;
      cell.title = art.name;
      cell.setAttribute("aria-label", cell.title);
    }
  }
}

function renderAttackMark(cell, outcome, radarNumber) {
  if (outcome === "hit" || outcome === "miss") cell.classList.add(outcome);
  if (radarNumber !== undefined) {
    cell.classList.add("radar-center");
    cell.textContent = radarNumber;
  }
  if (outcome === "reef") cell.classList.add("reef-blocked");
  if (cell.dataset.reefName && (outcome === "reef" || radarNumber !== undefined)) {
    const blocked = outcome === "reef" ? "（已擋下攻擊）" : "";
    const reading = radarNumber === undefined ? "" : `，雷達讀數 ${radarNumber}`;
    cell.title = `${cell.dataset.reefName}${blocked}${reading}`;
    cell.setAttribute("aria-label", cell.title);
  }
}

function renderBattle() {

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


  renderReefs(ownBoard, state.own_reefs);
  renderReefs(enemyBoard, state.enemy_reefs);

  const ownShipCells = new Set(state.own_ships.flatMap(ship => ship.cells));
  for (const cell of ownBoard.querySelectorAll(".cell")) {
    const target = key(cell.dataset.row, cell.dataset.col);
    if (ownShipCells.has(target)) cell.classList.add("ship");
    if (!pendingAttackCells.ownBoard.has(target)) renderAttackMark(cell, state.own_attacks[target]);
  }
  renderBattleShips(ownBoard, state);
  updateOwnShield(ownBoard, state);

  for (const cell of enemyBoard.querySelectorAll(".cell")) {
    const target = key(cell.dataset.row, cell.dataset.col);
    if (!pendingAttackCells.enemyBoard.has(target)) {
      renderAttackMark(cell, state.enemy_attacks[target], state.radar_numbers?.[target]);
    }
  }

  renderBattleShips(enemyBoard, state);
  renderEnemySunkShips(state);
  renderBattleTurn(state);
}

function canActInBattle(state) {
  return state?.phase === "battle" && state.is_your_turn && pendingAttackEffects === 0;
}

function renderBattleTurn(state) {
  const settling = pendingAttackEffects > 0;
  const canAct = canActInBattle(state);
  const turnText = document.getElementById("turnText");
  const statusText = document.getElementById("statusText");

  const turnLabel = canAct ? "你的回合" : "對手回合";
  if (settling) {
    turnText.textContent = "攻擊結算中";
    statusText.textContent = "等待這一波攻擊特效播完。";
  } else {
    turnText.textContent = state.phase === "finished" ? "對戰結束" : turnLabel;
    statusText.textContent = state.message || (canAct ? "選擇攻擊格子" : "等待對手行動");
  }

  for (const id of ["enemyPanel", "skillPanel"]) {
    document.getElementById(id).classList.toggle("your-turn-highlight", canAct);
  }
  for (const cell of skillPreviewBoard.querySelectorAll(".cell")) {
    cell.disabled = !canAct;
  }
  renderSkills(state);
}


function renderEnemySunkShips(state) {
  const list = document.getElementById("enemySunkShips");
  if (!list) return;

  const sunkShips = state.enemy_sunk_ships || [];
  const enemyLineup = normalizeLineup(state.enemy_lineup);
  if (sunkShips.length === 0) {
    const empty = document.createElement("span");
    empty.className = "enemy-sunk-empty";
    empty.textContent = "尚無對手船艦被擊沉";
    list.replaceChildren(empty);
    return;
  }

  const label = document.createElement("span");
  label.className = "enemy-sunk-label";
  label.textContent = "已擊沉：";
  const names = sunkShips.map(ship => {
    const name = document.createElement("span");
    name.className = "enemy-sunk-name";
    name.textContent = getShipDisplayName(ship.id, enemyLineup);
    return name;
  });
  list.replaceChildren(label, ...names);
}


// ======================================================
// 技能
// ======================================================

const shieldConfirmDialog = document.getElementById("shieldConfirmDialog");

function canUseSkill(state, ship) {
  return canActInBattle(state) && !ship.sunk && ship.cooldown_remaining === 0;
}

function canConfirmShield(state) {
  return state?.phase === "battle" && state.own_ships.some(ship =>
    ship.id === "shield" && canUseSkill(state, ship)
  );
}

shieldConfirmDialog.addEventListener("close", () => {
  if (shieldConfirmDialog.returnValue !== "confirm" || !canConfirmShield(latestState)) return;
  if (send("use_skill", { room_code: roomCode, player_id: playerId, skill: "shield" })) {
    selectedSkill = null;
    renderSkills(latestState);
  }
});

const skillPreviewBoard = document.getElementById("enemyBoard");
const squarePreviewOffsets = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 0], [0, 1],
  [1, -1], [1, 0], [1, 1]
];
const skillPreviewOffsets = {
  destroyer: squarePreviewOffsets,
  missile: [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]],
  radar: squarePreviewOffsets
};
const skillPreviewClasses = [
  "missile-preview", "radar-scan-preview", "radar-strike-preview",
  "destroyer-strike-preview", "destroyer-candidate-preview"
];

let skillPreviewAnchor = null;
let skillPreviewFromFocus = false;

function clearSkillPreview() {
  skillPreviewAnchor = null;
  skillPreviewFromFocus = false;
  const selector = skillPreviewClasses.map(name => `.${name}`).join(", ");
  skillPreviewBoard.querySelectorAll(selector).forEach(cell => {
    cell.classList.remove(...skillPreviewClasses);
  });
}

function previewSkillTargets(event) {
  const offsets = skillPreviewOffsets[selectedSkill];
  const state = latestState;
  if (!offsets || !canActInBattle(state)) return;
  if (!state.own_ships.some(ship =>
    ship.id === selectedSkill && canUseSkill(state, ship)
  )) return;

  const center = event.target.closest(".cell");
  const fromFocus = event.type === "focusin";
  if (center && center === skillPreviewAnchor && fromFocus === skillPreviewFromFocus) return;
  clearSkillPreview();
  if (!center || (selectedSkill === "destroyer" && center.classList.contains("reef-cell"))) return;

  skillPreviewAnchor = center;
  skillPreviewFromFocus = fromFocus;
  const row = Number(center.dataset.row);
  const col = Number(center.dataset.col);
  for (const [rowOffset, colOffset] of offsets) {
    const targetRow = row + rowOffset;
    const targetCol = col + colOffset;
    if (!inBounds(targetRow, targetCol)) continue;

    const cell = getBoardCell(skillPreviewBoard, targetRow, targetCol);
    if (!cell) continue;

    const canAttack = !state.enemy_attacks[key(targetRow, targetCol)] && !cell.classList.contains("reef-cell");
    if (selectedSkill === "radar") {
      cell.classList.add(cell === center && canAttack ? "radar-strike-preview" : "radar-scan-preview");
    } else if (canAttack) {
      const preview = selectedSkill === "missile"
        ? "missile-preview"
        : cell === center ? "destroyer-strike-preview" : "destroyer-candidate-preview";
      cell.classList.add(preview);
    }
  }
}
skillPreviewBoard.addEventListener("pointermove", previewSkillTargets);
skillPreviewBoard.addEventListener("pointerleave", () => {
  if (!skillPreviewFromFocus) clearSkillPreview();
});
skillPreviewBoard.addEventListener("focusin", previewSkillTargets);
skillPreviewBoard.addEventListener("focusout", event => {
  if (!skillPreviewBoard.contains(event.relatedTarget)) clearSkillPreview();
});

document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || event.defaultPrevented || currentScreenName !== "battle"
      || !selectedSkill || shieldConfirmDialog.open) return;

  selectedSkill = null;
  renderSkills(latestState);
});

let nailongMissileSkillAnimationPlaying = false;

function playNailongMissileSkillAnimation() {
  const existing = document.getElementById("nailongMissileSkillOverlay");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "nailongMissileSkillOverlay";
  overlay.className = "nailong-missile-skill-overlay";
  overlay.setAttribute("aria-hidden", "true");

  const canvas = document.createElement("canvas");
  canvas.className = "nailong-missile-skill-canvas";

  const video = document.createElement("video");
  video.src = "/static/videos/nailong-missile-skill.mp4?v=skill-2";
  video.playsInline = true;
  video.preload = "auto";
  video.muted = false;
  video.volume = getSfxVolume(1);
  video.crossOrigin = "anonymous";
  video.className = "nailong-missile-skill-source";

  overlay.append(canvas, video);
  document.body.appendChild(overlay);
  nailongMissileSkillAnimationPlaying = true;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let rafId = null;
  let finished = false;

  const originalGameVolume = gameBgm.volume;
  const originalLobbyVolume = lobbyBgm.volume;
  gameBgm.volume = Math.min(originalGameVolume, getBgmVolume(0.05));
  lobbyBgm.volume = Math.min(originalLobbyVolume, getBgmVolume(0.05));

  const drawChromaFrame = () => {
    if (finished || video.ended) {
      return;
    }

    if (
      !video.videoWidth
      || !video.videoHeight
      || video.readyState < 2
    ) {
      rafId = requestAnimationFrame(drawChromaFrame);
      return;
    }

    if (
      canvas.width !== video.videoWidth
      || canvas.height !== video.videoHeight
    ) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = frame.data;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const maxRB = Math.max(r, b);
      const minRB = Math.min(r, b);
      const greenDominance = g - maxRB;
      const greenPurity = g - minRB;

      // Wider chroma-key range for compressed green-screen video.
      if (
        g > 85
        && greenDominance > 28
        && greenPurity > 38
      ) {
        const dominanceStrength = Math.min(
          1,
          (greenDominance - 28) / 95
        );

        const brightnessStrength = Math.min(
          1,
          Math.max(0, (g - 85) / 135)
        );

        const strength = Math.min(
          1,
          Math.max(
            dominanceStrength,
            brightnessStrength * 0.72
          )
        );

        // Remove most green pixels completely; feather edge pixels.
        const alphaScale =
          strength > 0.72
            ? 0
            : 1 - strength * 1.18;

        data[i + 3] = Math.max(
          0,
          Math.round(
            data[i + 3] * alphaScale
          )
        );

        if (data[i + 3] > 0) {
          // Strong spill suppression on semi-transparent edges.
          const neutralGreen =
            Math.max(r, b);

          data[i + 1] = Math.round(
            g
            - (g - neutralGreen)
              * Math.min(1, strength * 1.35)
          );
        }
      }
    }

    ctx.putImageData(frame, 0, 0);
    rafId = requestAnimationFrame(drawChromaFrame);
  };

  const finish = () => {
    if (finished) return;
    finished = true;

    nailongMissileSkillAnimationPlaying = false;

    if (rafId !== null) {
      cancelAnimationFrame(rafId);
    }

    overlay.classList.add("is-ending");
    gameBgm.volume = originalGameVolume;
    lobbyBgm.volume = originalLobbyVolume;

    window.setTimeout(() => overlay.remove(), 180);

    const status = document.getElementById("statusText");
    if (status && selectedSkill === "missile") {
      status.textContent = "奶蛙變身完成！請點敵方格子發射十字飛彈。";
    }
  };

  let chromaStarted = false;

  const startChroma = () => {
    if (chromaStarted || finished) return;
    chromaStarted = true;
    drawChromaFrame();
  };

  video.addEventListener("loadeddata", startChroma, { once: true });
  video.addEventListener("canplay", startChroma, { once: true });
  video.addEventListener("play", startChroma, { once: true });

  video.addEventListener("ended", finish, { once: true });
  video.addEventListener("error", finish, { once: true });

  video.currentTime = 0;

  video.play().catch(() => {
    video.muted = true;
    video.play().catch(finish);
  });

  // Let the skill video play to its real end.
  // Keep only a long safety fallback in case the media element gets stuck.
  window.setTimeout(finish, 20000);
}


function renderSkills(state) {
  clearSkillPreview();
  if (shieldConfirmDialog.open && !canConfirmShield(state)) shieldConfirmDialog.close("cancel");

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


      card.className = ship.sunk ? "skill-card is-sunk" : "skill-card";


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

      const skillArt = CREW_COMPOSITE_SHIPS[state.own_lineup]?.[ship.id]
        ? makeCrewCompositeArt("crew-skill-portrait", state.own_lineup, ship.id)
        : CREW_ART[state.own_lineup]
          ? makeCrewArt("crew-skill-portrait", state.own_lineup, ship.id, "portraits")
          : null;
      if (skillArt) {
        if (ship.sunk) {
          const wreckBadge = document.createElement("span");
          wreckBadge.className = "skill-wreck-badge";
          wreckBadge.textContent = "💥 已炸毀";
          wreckBadge.setAttribute("aria-hidden", "true");
          skillArt.append(wreckBadge);
        }
        card.prepend(skillArt);
      }


      const button =
        document.createElement(
          "button"
        );


      button.className =
        "skill-btn";


      const disabled = !canUseSkill(state, ship);


      button.disabled =
        disabled;

      const isSelected = !disabled && selectedSkill === ship.id;
      if (ship.id === "shield") {
        button.setAttribute("aria-haspopup", "dialog");
        button.setAttribute("aria-controls", "shieldConfirmDialog");
      } else {
        button.dataset.targetSkill = ship.id;
        button.setAttribute("aria-pressed", String(isSelected));
      }


      if (
        ship.cooldown_remaining
        >
        0
      ) {

        button.textContent =
          `冷卻 ${ship.cooldown_remaining} 回合`;

      } else {

        button.textContent = isSelected ? "取消使用" : "使用技能";
      }


      if (!disabled) {

        button.onclick =
          () => {

            if (ship.id === "shield") {
              shieldConfirmDialog.returnValue = "";
              shieldConfirmDialog.showModal();
              return;
            }

            // Destroyer / Radar / Missile
            const wasSelected = selectedSkill === ship.id;
            selectedSkill = wasSelected ? null : ship.id;

            if (
              !wasSelected
              && ship.id === "missile"
              && normalizeLineup(state.own_lineup || selectedLineup) === "nailong"
            ) {
              playNailongMissileSkillAnimation();
            }


            const status =
              document.getElementById(
                "statusText"
              );


            if (status) {

              status.textContent = selectedSkill
                ? (
                    ship.id === "missile"
                    && normalizeLineup(state.own_lineup || selectedLineup) === "nailong"
                    && nailongMissileSkillAnimationPlaying
                      ? "奶蛙變身中…"
                      : `已選擇 ${getShipDisplayName(ship.id, state.own_lineup || selectedLineup)}，請點敵方格子`
                  )
                : "已取消技能，請選擇普攻格子。";
            }


            renderSkills(
              state
            );
            list.querySelector(`[data-target-skill="${ship.id}"]`)?.focus({ preventScroll: true });
          };
      }


      button.classList.toggle("active", isSelected);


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
// 發射音效
// ======================================================

const FIRE_AUDIO_SRC = "/static/audio/fire.mp3";
// The impact in fire.mp3 starts about two seconds after launch.
const ATTACK_FLIGHT_MS = 2000;
const ATTACK_STAGGER_MS = 120;
const WATER_SPLASH_MS = 650;
const SHIP_HIT_MS = 850;
const attackMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const pendingAttackCells = { ownBoard: new Set(), enemyBoard: new Set() };
let pendingAttackEffects = 0;
let shieldImpactTarget = null;

function finishAttackEffect() {
  pendingAttackEffects--;
  if (pendingAttackEffects) return;

  if (latestState?.phase === "battle") {
    renderBattleTurn(latestState);
  } else if (latestState?.phase === "finished") {
    showResultOverlay(latestState.you_won);
  }
}

function updateOwnShield(board, state) {
  const visible = state?.own_shield_active === true || shieldImpactTarget !== null;
  board.classList.toggle("shield-active", visible);
  document.getElementById("ownShieldStatus").classList.toggle("hidden", !visible);
}

function finishShieldImpact(board, target) {
  if (board.id !== "ownBoard" || shieldImpactTarget !== target) return;
  shieldImpactTarget = null;
  updateOwnShield(board, latestState);
}

function renderBattleShips(board, state) {
  const own = board.id === "ownBoard";
  const lineup = normalizeLineup(own ? state.own_lineup : state.enemy_lineup);
  const pending = pendingAttackCells[board.id];
  const ships = (own ? state.own_ships : state.enemy_sunk_ships || []).flatMap(ship => {
    const waitingForImpact = ship.sunk && ship.cells.some(cell => pending.has(cell));
    if (!waitingForImpact) return [ship];
    return own ? [{ ...ship, sunk: false }] : [];
  });
  board.querySelectorAll(".ship-visual").forEach(visual => visual.remove());
  renderShipSprites(board, ships, lineup);
}

const battleBoardResizeObserver = new ResizeObserver(entries => {
  if (latestState?.phase !== "battle") return;
  for (const { target: board, contentRect } of entries) {
    if (contentRect.width > 0) renderBattleShips(board, latestState);
  }
});
for (const id of ["ownBoard", "enemyBoard"]) {
  battleBoardResizeObserver.observe(document.getElementById(id));
}

function playFireSound(volume = 0.72) {
  const audio = new Audio(FIRE_AUDIO_SRC);
  audio.preload = "auto";
  audio.volume = getSfxVolume(volume);
  audio.currentTime = 0;

  audio.play().catch(error => {
    console.debug("fire sound blocked:", error);
  });
}

function renderBattleWithAttacks(previousState, state) {
  if (previousState?.phase !== "battle") {
    renderBattle();
    return;
  }

  // Only animate newly resolved shots, including targets redirected by shields.
  const groups = [
    ["enemyBoard", "enemy_attacks", true],
    ["ownBoard", "own_attacks", false]
  ].map(([boardId, field, outgoing]) => ({
    boardId,
    field,
    outgoing,
    targets: Object.keys(state[field]).filter(cell => !previousState[field][cell])
  }));
  const reducedMotion = attackMotion.matches;
  if (!reducedMotion && previousState.own_shield_active && !state.own_shield_active) {
    shieldImpactTarget = groups.find(group => group.boardId === "ownBoard").targets[0] ?? null;
  }
  if (!reducedMotion) {
    for (const { boardId, targets } of groups) {
      pendingAttackEffects += targets.length;
      for (const target of targets) pendingAttackCells[boardId].add(target);
    }
  }
  renderBattle();

  for (const { boardId, field, outgoing, targets } of groups) {
    if (!targets.length) continue;

    const board = document.getElementById(boardId);
    const panel = board.parentElement;
    const bounds = panel.getBoundingClientRect();
    targets.forEach((target, index) => {
      const delay = index * ATTACK_STAGGER_MS;
      const playLaunch = () => playFireSound(Math.min(0.58 + index * 0.085, 0.95));
      if (reducedMotion) {
        if (outgoing) window.setTimeout(playLaunch, delay);
        return;
      }

      const [row, col] = target.split(",").map(Number);
      const cell = getBoardCell(board, row, col);
      if (!cell) {
        pendingAttackCells[boardId].delete(target);
        finishShieldImpact(board, target);
        finishAttackEffect();
        return;
      }

      const rect = cell.getBoundingClientRect();
      const effect = document.createElement("span");
      effect.className = "attack-effect";
      effect.setAttribute("aria-hidden", "true");
      effect.style.left = `${rect.left - bounds.left - panel.clientLeft}px`;
      effect.style.top = `${rect.top - bounds.top - panel.clientTop}px`;
      effect.style.width = `${rect.width}px`;
      effect.style.height = `${rect.height}px`;
      effect.style.setProperty("--attack-flight", `${ATTACK_FLIGHT_MS}ms`);
      effect.style.setProperty("--attack-delay", `${delay}ms`);

      const missile = document.createElement("span");
      missile.className = "attack-projectile";
      if (outgoing) missile.addEventListener("animationstart", playLaunch, { once: true });
      const outcome = state[field][target];
      const impactDuration = { hit: SHIP_HIT_MS, miss: WATER_SPLASH_MS }[outcome] ?? 0;
      const revealTarget = () => {
        if (!pendingAttackCells[boardId].delete(target)) return;
        finishShieldImpact(board, target);
        const currentCell = getBoardCell(board, row, col);
        const radarNumber = outgoing ? latestState?.radar_numbers?.[target] : undefined;
        if (currentCell) {
          renderAttackMark(currentCell, outcome, radarNumber);
        }
        const ships = outgoing ? latestState?.enemy_sunk_ships : latestState?.own_ships;
        if (outcome === "hit" && ships?.some(ship =>
          ship.sunk && ship.cells.includes(target) &&
          !ship.cells.some(cell => pendingAttackCells[boardId].has(cell))
        )) {
          renderBattleShips(board, latestState);
        }
      };
      let fallbackTimer;
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(fallbackTimer);
        revealTarget();
        effect.remove();
        finishAttackEffect();
      };
      missile.addEventListener("animationend", () => {
        if (finished) return;
        revealTarget();
        window.clearTimeout(fallbackTimer);
        if (!impactDuration) {
          finish();
          return;
        }
        const impact = document.createElement("canvas");
        impact.className = "attack-impact";
        impact.dataset.outcome = outcome;
        impact.width = 540;
        impact.height = 380;
        effect.append(impact);
        fallbackTimer = window.setTimeout(finish, impactDuration + 750);
        playAttackImpact(impact, outcome, impactDuration, finish);
      }, { once: true });
      effect.append(missile);
      panel.append(effect);
      fallbackTimer = window.setTimeout(finish, delay + ATTACK_FLIGHT_MS + impactDuration + 750);
    });
  }
}


// ======================================================
// 點敵方格子
// ======================================================

function onEnemyClick(
  row,
  col
) {

  if (!canActInBattle(latestState)) return;

  if (nailongMissileSkillAnimationPlaying) {
    const status = document.getElementById("statusText");
    if (status) {
      status.textContent = "奶蛙變身中，動畫結束後再選擇目標。";
    }
    return;
  }

  const target = key(row, col);
  if (!selectedSkill && latestState.enemy_attacks[target]) {
    document.getElementById("statusText").textContent = "這格已經攻擊過了，請選另一格。";
    return;
  }
  if (!selectedSkill || selectedSkill === "destroyer") {
    if (latestState.enemy_reefs.some(reef => reef.cells.includes(target))) {
      document.getElementById("statusText").textContent = "請選擇沒有礁岩的格子。";
      return;
    }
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


    if (sent) {
      selectedSkill = null;
      renderSkills(latestState);
    }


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

  setSettingsOpen(false);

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
