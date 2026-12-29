(() => {
  "use strict";

  const canvas = document.querySelector("#game");
  const ctx = canvas.getContext("2d");
  const startButton = document.querySelector("#start-button");
  const continueButton = document.querySelector("#continue-button");
  const message = document.querySelector("#game-message");
  const menuScreens = [...document.querySelectorAll(".menu-screen")];
  const reducedMotionInput = document.querySelector("#reduced-motion");
  const soundEnabledInput = document.querySelector("#sound-enabled");
  const soundVolumeInput = document.querySelector("#sound-volume");
  const soundVolumeValue = document.querySelector("#sound-volume-value");
  const draftHint = document.querySelector("#draft-hint");
  const drawCount = document.querySelector("#draw-count");
  const foldCount = document.querySelector("#fold-count");
  const layerTabs = [...document.querySelectorAll(".layer-tabs button")];
  const activeLayerLabel = document.querySelector("#active-layer-label");
  const statusLabel = document.querySelector("#status-label");
  const status = document.querySelector(".system-status");
  const timeReadout = document.querySelector("#time-readout");
  const glyphCount = document.querySelector("#glyph-count");
  const glyphTotal = document.querySelector("#glyph-total");
  const objectiveTitle = document.querySelector("#objective-title");
  const objectiveStatus = document.querySelector("#objective-status");
  const puzzleClue = document.querySelector("#puzzle-clue");
  const checkpointStatus = document.querySelector("#checkpoint-status");
  const chargeBar = document.querySelector("#charge-bar");
  const chargeLabel = document.querySelector("#charge-label");
  const toast = document.querySelector("#toast");
  const coordX = document.querySelector("#coord-x");
  const coordY = document.querySelector("#coord-y");
  const glyphSlots = [...document.querySelectorAll(".glyph-slot")];
  const sketchbookChapterButtons = [...document.querySelectorAll("[data-sketch-level]")];
  const sketchbookTabButtons = [...document.querySelectorAll("[data-sketch-tab]")];
  const sketchbookPages = [...document.querySelectorAll("[data-sketch-page]")];
  const sketchbookResumeButton = document.querySelector("#resume-sketchbook-button");
  const progressionKey = "glyph-chronograph-progression-v1";
  const abilityIds = ["jump", "rewind", "redraw", "fold", "rotate", "erase", "layers"];
  const defaultSettings = { reducedMotion: false, soundEnabled: true, soundVolume: 0.35 };

  const W = 1000;
  const H = 560;
  const colors = {
    paper: "#eee8d8",
    paperShade: "#e5ddcb",
    ink: "#38372f",
    inkSoft: "#726d5e",
    sage: "#788a70",
    sageLight: "#a9b49a",
    coat: "#d7c6a5",
    coatLight: "#eee2c9",
    satchel: "#94714f",
    orange: "#bd5b3c"
  };
  const fixedStep = 1 / 60;
  const maxFrameDelta = 0.1;
  const maxDraftPlatforms = 6;
  const gravity = 1450;
  const rotatingRoom = { x: 700, y: 160, w: 300, h: 300, hingeX: 850, label: "THE TURNING ARCHIVE", rotated: false, everRotated: false, angle: 0 };
  const erasedBuilding = { x: 0, y: 145, w: 260, h: 348, label: "THE ERASED HALL" };
  const level = {
    width: 1800,
    platforms: [
      { x: 0, y: 493, w: 1800, h: 67, base: true, layer: "shared" },
      { x: 135, y: 415, w: 155, h: 15, layer: "foreground" },
      { x: 355, y: 339, w: 165, h: 15, layer: "foreground" },
      { x: 624, y: 263, w: 157, h: 15, layer: "foreground" },
      { x: 720, y: 415, w: 100, h: 12, roomId: "archive", homeX: 720, homeY: 415, layer: "construction" },
      { x: 820, y: 340, w: 100, h: 12, roomId: "archive", homeX: 820, homeY: 340, layer: "construction" },
      { x: 910, y: 270, w: 90, h: 12, roomId: "archive", homeX: 910, homeY: 270, layer: "construction" },
      { x: 960, y: 465, w: 48, h: 12, stair: true, layer: "construction" },
      { x: 1004, y: 437, w: 48, h: 12, stair: true, layer: "construction" },
      { x: 1048, y: 409, w: 48, h: 12, stair: true, layer: "construction" },
      { x: 1092, y: 381, w: 48, h: 12, stair: true, layer: "construction" },
      { x: 1136, y: 353, w: 48, h: 12, stair: true, layer: "construction" },
      { x: 1200, y: 339, w: 155, h: 15, layer: "foreground" },
      { x: 1420, y: 263, w: 160, h: 15, layer: "foreground" },
      { x: 1630, y: 399, w: 120, h: 15, layer: "foreground" }
    ],
    hazards: [
      { x: 322, y: 477, w: 66, h: 16 },
      { x: 548, y: 477, w: 72, h: 16 },
      { x: 785, y: 477, w: 62, h: 16 },
      { x: 1158, y: 477, w: 54, h: 16 },
      { x: 1570, y: 477, w: 52, h: 16 }
    ],
    glyphs: [
      { x: 220, y: 380, symbol: "◇", collected: false, layer: "foreground" },
      { x: 438, y: 304, symbol: "⌁", collected: false, layer: "foreground" },
      { x: 695, y: 228, symbol: "✳", collected: false, layer: "foreground" },
      { x: 1275, y: 304, symbol: "⌖", collected: false, layer: "foreground" },
      { x: 1494, y: 228, symbol: "✣", collected: false, layer: "foreground" }
    ],
    gate: { x: 1665, y: 330, w: 46, h: 69 }
  };
  const { platforms, hazards, glyphs, gate } = level;
  let redrawPuzzles = [
    { x: 305, y: 444, w: 100, label: "BRIDGE STUDY A", solved: false },
    { x: 775, y: 444, w: 90, label: "BRIDGE STUDY B", solved: false }
  ];
  let erasePuzzles = [];
  let checkpoints = [
    { x: 875, y: 493, label: "FOUNDATION", activated: false },
    { x: 1380, y: 493, label: "SKYLINE", activated: false }
  ];
  let activeCheckpoint = -1;
  let foldSections = [
    { anchorX: 600, cutoffX: 1200, shift: -220, hiddenArea: 0, folded: false },
    { anchorX: 1210, cutoffX: 1260, shift: -140, hiddenArea: 1, folded: false }
  ];
  let hiddenAreas = [
    { x: 1040, y: 198, w: 112, h: 141, glyphX: 1095, glyphY: 270, symbol: "✧", revealed: false, collected: false },
    { x: 1540, y: 170, w: 126, h: 169, glyphX: 1603, glyphY: 244, symbol: "✣", revealed: false, collected: false }
  ];
  const copyRows = rows => rows.map(row => ({ ...row }));
  const levelDefinitions = {
    1: {
      title: "THE UNFINISHED CITY",
      description: "Restore the broken bridges, recover five glyphs, and redraw the unfinished city.",
      completion: "Every glyph is back in place. The unfinished city can finally hold its shape.",
      width: level.width,
      spawn: { x: 48, y: 447 },
      platforms: copyRows(platforms),
      hazards: copyRows(hazards),
      glyphs: copyRows(glyphs),
      gate: { ...gate },
      redrawPuzzles: copyRows(redrawPuzzles),
      erasePuzzles: [],
      checkpoints: copyRows(checkpoints),
      foldSections: copyRows(foldSections),
      hiddenAreas: copyRows(hiddenAreas),
      room: { x: 700, y: 160, w: 300, h: 300, hingeX: 850, label: "THE TURNING ARCHIVE" },
      building: { x: 0, y: 145, w: 260, h: 348, label: "THE ERASED HALL" },
      requirements: { redraw: true, fold: false, rotation: false, erase: false, hidden: false }
    },
    2: {
      title: "THE FOLDER DISTRICT",
      description: "Redraw three paper streets, fold the district at its creases, then switch to the Construction sheet and turn the apartments to reach the chronogate.",
      completion: "The streets align, the apartments turn, and the district remembers its shape.",
      width: 2000,
      spawn: { x: 48, y: 447 },
      platforms: [
        { x: 0, y: 493, w: 2000, h: 67, base: true, layer: "shared" },
        { x: 140, y: 413, w: 140, h: 15, layer: "foreground" },
        { x: 350, y: 343, w: 120, h: 15, layer: "foreground" },
        { x: 550, y: 413, w: 90, h: 12, roomId: "archive", homeX: 550, homeY: 413, layer: "construction" },
        { x: 655, y: 333, w: 90, h: 12, roomId: "archive", homeX: 655, homeY: 333, layer: "construction" },
        { x: 760, y: 253, w: 90, h: 12, roomId: "archive", homeX: 760, homeY: 253, layer: "construction" },
        { x: 925, y: 413, w: 135, h: 15, layer: "foreground" },
        { x: 1125, y: 343, w: 145, h: 15, layer: "foreground" },
        { x: 1340, y: 413, w: 130, h: 15, layer: "foreground" },
        { x: 1570, y: 343, w: 135, h: 15, layer: "foreground" },
        { x: 1805, y: 273, w: 140, h: 15, layer: "foreground" }
      ],
      hazards: [
        { x: 285, y: 477, w: 65, h: 16 },
        { x: 480, y: 477, w: 70, h: 16 },
        { x: 990, y: 477, w: 70, h: 16 },
        { x: 1215, y: 477, w: 70, h: 16 },
        { x: 1470, y: 477, w: 70, h: 16 },
        { x: 1850, y: 477, w: 70, h: 16 }
      ],
      glyphs: [
        { x: 205, y: 378, symbol: "◇", collected: false, layer: "foreground" },
        { x: 410, y: 308, symbol: "⌁", collected: false, layer: "foreground" },
        { x: 700, y: 218, symbol: "✳", collected: false, layer: "foreground" },
        { x: 1190, y: 308, symbol: "⌖", collected: false, layer: "foreground" },
        { x: 1640, y: 308, symbol: "✣", collected: false, layer: "foreground" }
      ],
      gate: { x: 1960, y: 340, w: 46, h: 69 },
      redrawPuzzles: [
        { x: 270, y: 444, w: 100, label: "PAPER STREET / I", solved: false },
        { x: 1200, y: 444, w: 100, label: "FOLIO SPAN / II", solved: false },
        { x: 1825, y: 444, w: 110, label: "FOLDED WAY / III", solved: false }
      ],
      erasePuzzles: [],
      checkpoints: [
        { x: 870, y: 493, label: "PAPER GATE", activated: false },
        { x: 1420, y: 493, label: "TURNING BLOCK", activated: false },
        { x: 1670, y: 493, label: "LAST CREASE", activated: false }
      ],
      foldSections: [
        { anchorX: 440, cutoffX: 900, shift: -100, hiddenArea: 0, folded: false },
        { anchorX: 1050, cutoffX: 1280, shift: -100, hiddenArea: 1, folded: false },
        { anchorX: 1510, cutoffX: 1620, shift: -80, hiddenArea: 2, folded: false }
      ],
      hiddenAreas: [
        { x: 720, y: 185, w: 112, h: 141, glyphX: 776, glyphY: 258, symbol: "✧", revealed: false, collected: false },
        { x: 1310, y: 175, w: 112, h: 141, glyphX: 1366, glyphY: 248, symbol: "✥", revealed: false, collected: false },
        { x: 1740, y: 160, w: 112, h: 141, glyphX: 1796, glyphY: 233, symbol: "✦", revealed: false, collected: false }
      ],
      room: { x: 530, y: 145, w: 340, h: 320, hingeX: 700, label: "ROTATING APARTMENTS" },
      building: { x: 0, y: 145, w: 260, h: 348, label: "THE ERASED HALL" },
      requirements: { redraw: true, fold: true, rotation: true, erase: false, hidden: false }
    },
    3: {
      title: "THE LAST BLUEPRINT",
      description: "Restore four broken spans, fold three creases, rotate the archive, erase both seals, then change to the Hidden sheet and recover every archive glyph.",
      completion: "The last lines align. Every hidden room and erased wall has found its place.",
      width: 2200,
      spawn: { x: 48, y: 447 },
      platforms: [
        { x: 0, y: 493, w: 2200, h: 67, base: true, layer: "shared" },
        { x: 125, y: 415, w: 135, h: 15, layer: "foreground" },
        { x: 340, y: 345, w: 135, h: 15, layer: "foreground" },
        { x: 550, y: 413, w: 90, h: 12, roomId: "archive", homeX: 550, homeY: 413, layer: "construction" },
        { x: 655, y: 333, w: 90, h: 12, roomId: "archive", homeX: 655, homeY: 333, layer: "construction" },
        { x: 760, y: 253, w: 90, h: 12, roomId: "archive", homeX: 760, homeY: 253, layer: "construction" },
        { x: 830, y: 415, w: 90, h: 14, erasePuzzleId: "west-seal", layer: "foreground" },
        { x: 955, y: 335, w: 90, h: 14, erasePuzzleId: "east-seal", layer: "construction" },
        { x: 1260, y: 345, w: 140, h: 15, layer: "foreground" },
        { x: 1480, y: 415, w: 140, h: 15, layer: "foreground" },
        { x: 1710, y: 345, w: 140, h: 15, layer: "foreground" },
        { x: 1985, y: 275, w: 145, h: 15, layer: "foreground" }
      ],
      hazards: [
        { x: 280, y: 477, w: 70, h: 16 },
        { x: 500, y: 477, w: 70, h: 16 },
        { x: 920, y: 477, w: 70, h: 16 },
        { x: 1280, y: 477, w: 70, h: 16 },
        { x: 1560, y: 477, w: 70, h: 16 },
        { x: 1930, y: 477, w: 70, h: 16 }
      ],
      glyphs: [
        { x: 200, y: 380, symbol: "◇", collected: false, layer: "foreground" },
        { x: 415, y: 310, symbol: "⌁", collected: false, layer: "foreground" },
        { x: 700, y: 218, symbol: "✳", collected: false, layer: "foreground" },
        { x: 1370, y: 310, symbol: "⌖", collected: false, layer: "foreground" },
        { x: 1800, y: 310, symbol: "✣", collected: false, layer: "foreground" }
      ],
      gate: { x: 2110, y: 340, w: 46, h: 69 },
      redrawPuzzles: [
        { x: 265, y: 444, w: 105, label: "LAST SPAN / I", solved: false },
        { x: 900, y: 444, w: 110, label: "LAST SPAN / II", solved: false },
        { x: 1260, y: 444, w: 110, label: "LAST SPAN / III", solved: false },
        { x: 1905, y: 444, w: 110, label: "LAST SPAN / IV", solved: false }
      ],
      erasePuzzles: [
        { id: "west-seal", x: 822, y: 408, w: 108, layer: "foreground", label: "WEST SEAL", solved: false },
        { id: "east-seal", x: 947, y: 328, w: 108, layer: "construction", label: "EAST SEAL", solved: false }
      ],
      checkpoints: [
        { x: 855, y: 493, label: "GHOST QUARTER", activated: false },
        { x: 1430, y: 493, label: "ARCHIVE CROSSING", activated: false },
        { x: 1880, y: 493, label: "FINAL FOLIO", activated: false }
      ],
      foldSections: [
        { anchorX: 450, cutoffX: 1000, shift: -100, hiddenArea: 0, folded: false },
        { anchorX: 1080, cutoffX: 1380, shift: -120, hiddenArea: 1, folded: false },
        { anchorX: 1600, cutoffX: 1650, shift: -100, hiddenArea: 2, folded: false }
      ],
      hiddenAreas: [
        { x: 690, y: 182, w: 118, h: 152, glyphX: 749, glyphY: 301, symbol: "✧", revealed: false, collected: false },
        { x: 1435, y: 170, w: 118, h: 152, glyphX: 1494, glyphY: 289, symbol: "✥", revealed: false, collected: false },
        { x: 1850, y: 150, w: 118, h: 152, glyphX: 1909, glyphY: 269, symbol: "✦", revealed: false, collected: false }
      ],
      room: { x: 540, y: 145, w: 360, h: 320, hingeX: 720, label: "THE LAST APARTMENTS" },
      building: { x: 800, y: 145, w: 270, h: 348, label: "THE ERASED HALL" },
      requirements: { redraw: true, fold: true, rotation: true, erase: true, hidden: true }
    }
  };
  let originalWorldX = new Map();
  let originalWorldY = new Map();
  let originalHiddenX = new Map();
  let originalLevelWidth = level.width;
  let floorPlatform = platforms.find(platform => platform.base);
  let spawnPoint = { x: 48, y: 447 };
  let selectedLevel = 1;
  const keys = new Set();
  const history = [];
  const historySeconds = 3.2;
  const maxCharge = 3.2;
  const player = { x: 48, y: 447, w: 30, h: 42, vx: 0, vy: 0, grounded: false, facing: 1, jumpBuffer: 0, coyoteTimer: 0 };
  const stars = Array.from({ length: 76 }, (_, i) => ({
    x: (i * 173 + 31) % W,
    y: (i * 97 + 23) % 475,
    r: i % 9 === 0 ? 1.5 : .7,
    phase: i * .71
  }));
  const traces = [];
  const particles = [];
  let running = false;
  let won = false;
  let lastTime = 0;
  let accumulator = 0;
  let elapsed = 0;
  let charge = maxCharge;
  let rewinding = false;
  let reducedMotion = false;
  let currentScreen = "home";
  let toastTimer = 0;
  let sceneTime = 0;
  let cameraX = 0;
  let footstepTimer = 0;
  let ambientTimer = 0;
  let gateHintTimer = 0;
  let mapDiscoveryTimer = 0;
  let draftMode = false;
  let eraseMode = false;
  let draftStart = null;
  let draftCurrent = null;
  let activeLayer = "foreground";
  let progression = {
    unlockedLevel: 1, completedLevels: [], journals: {},
    unlockedAbilities: [...abilityIds], settings: { ...defaultSettings }, currentRun: null
  };
  let progressionLoadFailed = false;
  let progressionNeedsMigration = false;
  let savedRunRestoreFailed = false;
  let sketchbookLevel = 1;
  let sketchbookTab = "glyphs";
  let journalFocus = null;
  let hasSavedRun = false;
  let soundEnabled = defaultSettings.soundEnabled;
  let soundVolume = defaultSettings.soundVolume;
  let audioContext = null;
  let masterGain = null;
  let musicGain = null;
  let effectsGain = null;
  let audioNoiseBuffer = null;
  let musicStarted = false;
  let autosaveTimer = 0;
  const storyClueCatalog = [
    { id: "origin", title: "The first line", text: "The city is not broken. It is unfinished; every missing stroke is an invitation." },
    { id: "glyph-memory", title: "Glyph memory", text: "A glyph is a small anchor. It keeps one fragment of the blueprint from drifting away." },
    { id: "checkpoint", title: "Pinned to the page", text: "A checkpoint holds the page steady when the chronograph pulls the world apart." },
    { id: "redrawn-line", title: "A bridge remembers", text: "A drawn line is not a copy of the old road. It is a promise that the route can exist again." },
    { id: "folded-path", title: "Distance, folded", text: "The paper remembers paths that distance tried to hide." },
    { id: "turning-room", title: "Two orientations", text: "The apartments turn because the blueprint carries two possible orientations at once." },
    { id: "erased-lines", title: "The deliberate absence", text: "Some lines were erased on purpose. The blank space is part of the archive." },
    { id: "hidden-archive", title: "Beyond the visible city", text: "Hidden folios preserve the last draft outside the city that can still be seen." },
    { id: "chronogate", title: "The chronogate", text: "The gate opens only when the page's required studies agree with one another." }
  ];

  function configureLevel(levelNumber) {
    const definition = levelDefinitions[levelNumber];
    if (!definition) return;
    selectedLevel = levelNumber;
    level.width = definition.width;
    platforms.splice(0, platforms.length, ...copyRows(definition.platforms));
    hazards.splice(0, hazards.length, ...copyRows(definition.hazards));
    glyphs.splice(0, glyphs.length, ...copyRows(definition.glyphs));
    Object.assign(gate, definition.gate);
    redrawPuzzles = copyRows(definition.redrawPuzzles);
    erasePuzzles = copyRows(definition.erasePuzzles);
    checkpoints = copyRows(definition.checkpoints);
    foldSections = copyRows(definition.foldSections);
    hiddenAreas = copyRows(definition.hiddenAreas);
    Object.assign(rotatingRoom, definition.room, { rotated: false, everRotated: false, angle: 0 });
    Object.assign(erasedBuilding, definition.building);
    spawnPoint = { ...definition.spawn };
    floorPlatform = platforms.find(platform => platform.base);
    originalWorldX = new Map(
      [...platforms, ...hazards, ...glyphs, gate, ...checkpoints, ...redrawPuzzles, ...erasePuzzles, erasedBuilding]
        .map(object => [object, object.x])
    );
    originalWorldY = new Map(
      [...platforms, ...hazards, ...glyphs, gate, ...checkpoints, ...redrawPuzzles, ...erasePuzzles, erasedBuilding]
        .map(object => [object, object.y])
    );
    originalHiddenX = new Map(hiddenAreas.map(area => [area, { x: area.x, glyphX: area.glyphX }]));
    originalLevelWidth = level.width;
    document.querySelector(".level-label").innerHTML =
      `LEVEL <strong>${String(levelNumber).padStart(2, "0")}</strong><span> / </span>${definition.title}`;
    document.querySelector(".menu-stamp b").textContent = String(levelNumber).padStart(2, "0");
    document.querySelector(".menu-issue").textContent = `PLATE ${String(levelNumber).padStart(2, "0")} ✳`;
    canvas.setAttribute(
      "aria-label",
      `Level ${levelNumber}, ${definition.title}. ${definition.description} Use arrows or A and D to move, space to jump, Q to redraw, F to fold, T to rotate, and 1 to 3 to switch world sheets.`
    );
  }

  function loadProgression() {
    try {
      const saved = window.localStorage.getItem(progressionKey);
      if (saved === null) {
        return {
          unlockedLevel: 1, completedLevels: [], journals: {}, unlockedAbilities: [...abilityIds],
          settings: { ...defaultSettings }, currentRun: null
        };
      }
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.completedLevels)) {
        throw new TypeError("Saved progression has an invalid shape.");
      }
      const completedLevels = [...new Set(parsed.completedLevels.filter(
        number => Number.isInteger(number) && number >= 1 && number <= 3
      ))];
      if (!Number.isInteger(parsed.unlockedLevel) || parsed.unlockedLevel < 1 || parsed.unlockedLevel > 3) {
        throw new TypeError("Saved progression has an invalid unlock level.");
      }
      const completedUnlock = Math.min(3, Math.max(1, ...completedLevels) + (completedLevels.length ? 1 : 0));
      const settings = { ...defaultSettings, ...(parsed.settings || {}) };
      if (parsed.settings !== undefined && (!parsed.settings || typeof parsed.settings !== "object" || Array.isArray(parsed.settings))) {
        throw new TypeError("Saved player settings have an invalid shape.");
      }
      if (typeof settings.reducedMotion !== "boolean" || typeof settings.soundEnabled !== "boolean" ||
        typeof settings.soundVolume !== "number" || !Number.isFinite(settings.soundVolume) ||
        settings.soundVolume < 0 || settings.soundVolume > 1) {
        throw new TypeError("Saved player settings contain invalid values.");
      }
      if (parsed.unlockedAbilities !== undefined && !Array.isArray(parsed.unlockedAbilities)) {
        throw new TypeError("Saved ability unlocks have an invalid shape.");
      }
      const unlockedAbilities = parsed.unlockedAbilities === undefined
        ? [...abilityIds]
        : [...new Set(parsed.unlockedAbilities.filter(ability => abilityIds.includes(ability)))];
      if (parsed.currentRun !== undefined && parsed.currentRun !== null &&
        (typeof parsed.currentRun !== "object" || Array.isArray(parsed.currentRun))) {
        throw new TypeError("Saved run has an invalid shape.");
      }
      if (parsed.journals !== undefined &&
        (!parsed.journals || typeof parsed.journals !== "object" || Array.isArray(parsed.journals))) {
        throw new TypeError("Saved journal records have an invalid shape.");
      }
      const journals = {};
      for (let number = 1; number <= 3; number++) {
        const savedJournal = parsed.journals && parsed.journals[number];
        if (savedJournal === undefined) continue;
        if (!savedJournal || typeof savedJournal !== "object" || Array.isArray(savedJournal)) {
          throw new TypeError(`Saved journal ${number} has an invalid shape.`);
        }
        journals[number] = {};
        for (const section of ["locations", "puzzles", "clues"]) {
          const entries = savedJournal[section] === undefined ? [] : savedJournal[section];
          if (!Array.isArray(entries) || entries.some(entry => typeof entry !== "string")) {
            throw new TypeError(`Saved journal ${number} has invalid ${section} entries.`);
          }
          journals[number][section] = [...new Set(entries)];
        }
      }
      for (const number of completedLevels) {
        const definition = levelDefinitions[number];
        const journal = journals[number] || { locations: [], puzzles: [], clues: [] };
        journals[number] = journal;
        const add = (section, entry) => {
          if (journal[section].includes(entry)) return;
          journal[section].push(entry);
          progressionNeedsMigration = true;
        };
        add("locations", "origin");
        add("locations", "gate");
        add("clues", "origin");
        add("clues", "glyph-memory");
        add("clues", "chronogate");
        definition.glyphs.forEach((glyph, index) => add("locations", `glyph:${index}`));
        if (definition.requirements.redraw) {
          definition.redrawPuzzles.forEach((puzzle, index) => {
            add("locations", `span:${index}`);
            add("puzzles", `redraw:${index}`);
          });
          add("clues", "redrawn-line");
        }
        if (definition.requirements.fold) {
          definition.foldSections.forEach((section, index) => {
            add("locations", `fold:${index}`);
            add("puzzles", `fold:${index}`);
            add("locations", `archive:${section.hiddenArea}`);
          });
          add("clues", "folded-path");
          add("clues", "hidden-archive");
        }
        if (definition.requirements.rotation) {
          add("locations", "room");
          add("puzzles", "rotation");
          add("clues", "turning-room");
        }
        if (definition.requirements.erase) {
          definition.erasePuzzles.forEach((puzzle, index) => {
            add("locations", `seal:${index}`);
            add("puzzles", `erase:${index}`);
          });
          add("clues", "erased-lines");
        }
        if (definition.requirements.hidden) {
          definition.hiddenAreas.forEach((area, index) => add("puzzles", `archive:${index}`));
        }
      }
      return {
        unlockedLevel: Math.max(parsed.unlockedLevel, completedUnlock),
        completedLevels,
        journals,
        unlockedAbilities,
        settings,
        currentRun: parsed.currentRun || null
      };
    } catch (error) {
      progressionLoadFailed = true;
      console.error("Could not load saved chapter progression.", error);
      return {
        unlockedLevel: 1, completedLevels: [], journals: {}, unlockedAbilities: [...abilityIds],
        settings: { ...defaultSettings }, currentRun: null
      };
    }
  }

  function getJournal(levelNumber) {
    if (!progression.journals) progression.journals = {};
    if (!progression.journals[levelNumber]) {
      progression.journals[levelNumber] = { locations: [], puzzles: [], clues: [] };
    }
    return progression.journals[levelNumber];
  }

  function recordJournal(levelNumber, section, entry) {
    if (!Number.isInteger(levelNumber) || levelNumber < 1 || levelNumber > 3 ||
      !["locations", "puzzles", "clues"].includes(section) || typeof entry !== "string" || !entry) {
      throw new TypeError("Invalid journal record.");
    }
    const records = getJournal(levelNumber)[section];
    if (records.includes(entry)) return false;
    records.push(entry);
    saveProgression();
    if (currentScreen === "sketchbook" && sketchbookLevel === levelNumber) renderSketchbook();
    return true;
  }

  function saveProgression() {
    try {
      window.localStorage.setItem(progressionKey, JSON.stringify(progression));
    } catch (error) {
      console.error("Could not save chapter progression.", error);
      showToast("SAVE FAILED · PROGRESS MAY NOT PERSIST");
    }
  }

  function getRunSnapshot() {
    return {
      level: selectedLevel,
      player: {
        x: player.x, y: player.y, vx: player.vx, vy: player.vy,
        grounded: player.grounded, facing: player.facing
      },
      elapsed,
      charge,
      activeLayer,
      activeCheckpoint,
      levelWidth: level.width,
      platforms: platforms.map(platform => ({
        x: platform.x, y: platform.y, w: platform.w, h: platform.h,
        erased: Boolean(platform.erased),
        custom: Boolean(platform.custom),
        hiddenAreaPlatform: Boolean(platform.hiddenAreaPlatform),
        hiddenAreaIndex: platform.hiddenAreaIndex,
        layer: platform.layer,
        puzzleId: platform.puzzleId
      })),
      hazards: hazards.map(hazard => ({ x: hazard.x, y: hazard.y })),
      glyphs: glyphs.map(glyph => ({ x: glyph.x, y: glyph.y, collected: glyph.collected })),
      gate: { x: gate.x, y: gate.y },
      redrawPuzzles: redrawPuzzles.map(puzzle => ({ x: puzzle.x, y: puzzle.y, solved: puzzle.solved })),
      erasePuzzles: erasePuzzles.map(puzzle => ({ x: puzzle.x, y: puzzle.y, solved: puzzle.solved })),
      checkpoints: checkpoints.map(checkpoint => ({ x: checkpoint.x, activated: checkpoint.activated })),
      foldSections: foldSections.map(section => ({
        anchorX: section.anchorX, cutoffX: section.cutoffX, shift: section.shift,
        hiddenArea: section.hiddenArea, folded: section.folded
      })),
      hiddenAreas: hiddenAreas.map(area => ({
        x: area.x, y: area.y, glyphX: area.glyphX,
        revealed: area.revealed, collected: area.collected
      })),
      room: { rotated: rotatingRoom.rotated, everRotated: rotatingRoom.everRotated },
      building: { x: erasedBuilding.x, y: erasedBuilding.y }
    };
  }

  function restoreSavedRun(saved) {
    try {
      if (!saved || !Number.isInteger(saved.level) || !levelDefinitions[saved.level] ||
        !saved.player || !Number.isFinite(saved.player.x) || !Number.isFinite(saved.player.y) ||
        !Number.isFinite(saved.player.vx) || !Number.isFinite(saved.player.vy) ||
        typeof saved.player.grounded !== "boolean" || !Number.isFinite(saved.player.facing) ||
        !Number.isFinite(saved.elapsed) || saved.elapsed < 0 ||
        !Number.isFinite(saved.charge) || saved.charge < 0 || saved.charge > maxCharge ||
        !["foreground", "construction", "hidden"].includes(saved.activeLayer) ||
        !Number.isInteger(saved.activeCheckpoint) || !Number.isFinite(saved.levelWidth)) {
        throw new TypeError("Saved run has invalid player or campaign values.");
      }
      configureLevel(saved.level);
      reset();
      const basePlatformCount = levelDefinitions[saved.level].platforms.length;
      if (!Array.isArray(saved.platforms) || saved.platforms.length < basePlatformCount ||
        saved.platforms.length > basePlatformCount + maxDraftPlatforms + hiddenAreas.length) {
        throw new TypeError("Saved run has an invalid platform list.");
      }
      for (const [name, target, numericFields, booleanFields] of [
        ["hazards", hazards, ["x", "y"], []],
        ["glyphs", glyphs, ["x", "y"], ["collected"]],
        ["redrawPuzzles", redrawPuzzles, ["x", "y"], ["solved"]],
        ["erasePuzzles", erasePuzzles, ["x", "y"], ["solved"]],
        ["checkpoints", checkpoints, ["x"], ["activated"]],
        ["foldSections", foldSections, ["anchorX", "cutoffX", "shift"], ["folded"]],
        ["hiddenAreas", hiddenAreas, ["x", "y", "glyphX"], ["revealed", "collected"]]
      ]) {
        const rows = saved[name];
        if (!Array.isArray(rows) || rows.length !== target.length ||
          rows.some(row => !row || typeof row !== "object" ||
            numericFields.some(field => !Number.isFinite(row[field])) ||
            booleanFields.some(field => typeof row[field] !== "boolean"))) {
          throw new TypeError(`Saved run has invalid ${name} state.`);
        }
      }
      saved.platforms.forEach((platform, index) => {
        if (!platform || !Number.isFinite(platform.x) || !Number.isFinite(platform.y) ||
          !Number.isFinite(platform.w) || !Number.isFinite(platform.h) ||
          typeof platform.erased !== "boolean" || typeof platform.custom !== "boolean" ||
          typeof platform.hiddenAreaPlatform !== "boolean") {
          throw new TypeError("Saved run contains an invalid platform.");
        }
        if (index < basePlatformCount) Object.assign(platforms[index], platform);
        else platforms.push({ ...platform });
      });
      hazards.forEach((hazard, index) => Object.assign(hazard, saved.hazards[index]));
      glyphs.forEach((glyph, index) => Object.assign(glyph, saved.glyphs[index]));
      redrawPuzzles.forEach((puzzle, index) => Object.assign(puzzle, saved.redrawPuzzles[index]));
      erasePuzzles.forEach((puzzle, index) => Object.assign(puzzle, saved.erasePuzzles[index]));
      checkpoints.forEach((checkpoint, index) => Object.assign(checkpoint, saved.checkpoints[index]));
      foldSections.forEach((section, index) => Object.assign(section, saved.foldSections[index]));
      hiddenAreas.forEach((area, index) => {
        Object.assign(area, saved.hiddenAreas[index]);
        area.platform = platforms.find(platform => platform.hiddenAreaPlatform && platform.hiddenAreaIndex === index) || null;
      });
      if (!saved.gate || !Number.isFinite(saved.gate.x) || !Number.isFinite(saved.gate.y) ||
        !saved.room || typeof saved.room.rotated !== "boolean" || typeof saved.room.everRotated !== "boolean" ||
        !saved.building || !Number.isFinite(saved.building.x) || !Number.isFinite(saved.building.y) ||
        saved.activeCheckpoint < -1 || saved.activeCheckpoint >= checkpoints.length ||
        saved.levelWidth < W || saved.levelWidth > originalLevelWidth) {
        throw new TypeError("Saved run has invalid world state.");
      }
      Object.assign(gate, saved.gate);
      Object.assign(rotatingRoom, saved.room, { angle: saved.room.rotated ? Math.PI : 0 });
      Object.assign(erasedBuilding, saved.building);
      level.width = saved.levelWidth;
      floorPlatform.w = level.width;
      Object.assign(player, saved.player, { jumpBuffer: 0, coyoteTimer: 0 });
      activeCheckpoint = saved.activeCheckpoint;
      activeLayer = saved.activeLayer;
      elapsed = saved.elapsed;
      charge = saved.charge;
      cameraX = Math.max(0, Math.min(level.width - W, player.x + player.w / 2 - W * .42));
      history.length = 0;
      traces.length = 0;
      particles.length = 0;
      won = false;
      running = false;
      rewinding = false;
      hasSavedRun = true;
      updateHud();
      return true;
    } catch (error) {
      console.error("Could not restore the saved run.", error);
      progression.currentRun = null;
      configureLevel(1);
      reset();
      hasSavedRun = false;
      savedRunRestoreFailed = true;
      return false;
    }
  }

  function saveCurrentRun() {
    if (!hasSavedRun || won) return;
    progression.currentRun = getRunSnapshot();
    autosaveTimer = 0;
    saveProgression();
  }

  function updateAutosave(dt) {
    if (!hasSavedRun || won) return;
    autosaveTimer += dt;
    if (autosaveTimer >= 2) saveCurrentRun();
  }

  function savePlayerSettings() {
    progression.settings = {
      reducedMotion,
      soundEnabled,
      soundVolume
    };
    saveProgression();
  }

  function applyPlayerSettings() {
    reducedMotion = progression.settings.reducedMotion;
    soundEnabled = progression.settings.soundEnabled;
    soundVolume = progression.settings.soundVolume;
    reducedMotionInput.checked = reducedMotion;
    soundEnabledInput.checked = soundEnabled;
    soundVolumeInput.value = String(soundVolume);
    soundVolumeInput.disabled = !soundEnabled;
    soundVolumeValue.textContent = `${Math.round(soundVolume * 100)}%`;
  }

  function startAtmosphericAudio() {
    if (!soundEnabled) return;
    if (!audioContext) {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        console.error("Web Audio is not available in this browser.");
        showToast("WEB AUDIO IS UNAVAILABLE IN THIS BROWSER");
        return;
      }
      try {
        audioContext = new AudioContextConstructor();
        masterGain = audioContext.createGain();
        masterGain.gain.value = soundVolume;
        masterGain.connect(audioContext.destination);
        musicGain = audioContext.createGain();
        musicGain.gain.value = .16;
        musicGain.connect(masterGain);
        effectsGain = audioContext.createGain();
        effectsGain.gain.value = .7;
        effectsGain.connect(masterGain);
        audioNoiseBuffer = audioContext.createBuffer(1, Math.floor(audioContext.sampleRate * .3), audioContext.sampleRate);
        const noise = audioNoiseBuffer.getChannelData(0);
        for (let index = 0; index < noise.length; index++) noise[index] = Math.random() * 2 - 1;
      } catch (error) {
        audioContext = null;
        masterGain = null;
        musicGain = null;
        effectsGain = null;
        audioNoiseBuffer = null;
        console.error("Could not initialize atmospheric audio.", error);
        showToast("SOUND SYSTEM COULD NOT INITIALIZE");
        return;
      }
    }

    if (!musicStarted) {
      for (const note of [
        { frequency: 55, type: "sine", gain: .42 },
        { frequency: 82.41, type: "triangle", gain: .13 },
        { frequency: 110, type: "sine", gain: .08 }
      ]) {
        const oscillator = audioContext.createOscillator();
        const noteGain = audioContext.createGain();
        oscillator.type = note.type;
        oscillator.frequency.value = note.frequency;
        noteGain.gain.value = note.gain;
        oscillator.connect(noteGain);
        noteGain.connect(musicGain);
        oscillator.start();
      }
      const swell = audioContext.createOscillator();
      const swellGain = audioContext.createGain();
      swell.frequency.value = .075;
      swellGain.gain.value = .055;
      swell.connect(swellGain);
      swellGain.connect(musicGain.gain);
      swell.start();
      musicStarted = true;
    }

    masterGain.gain.setTargetAtTime(soundVolume, audioContext.currentTime, .08);
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(error => {
        console.error("Could not resume atmospheric audio.", error);
        showToast("SOUND COULD NOT START");
      });
    }
  }

  function playTone(frequency, duration, volume, type) {
    if (!soundEnabled || !audioContext || !effectsGain) return;
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    envelope.gain.setValueAtTime(.001, now);
    envelope.gain.exponentialRampToValueAtTime(volume, now + .012);
    envelope.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(effectsGain);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(now);
    oscillator.stop(now + duration + .02);
  }

  function playNoiseBurst(duration, frequency, volume, endFrequency) {
    if (!soundEnabled || !audioContext || !effectsGain || !audioNoiseBuffer) return;
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const envelope = audioContext.createGain();
    const now = audioContext.currentTime;
    source.buffer = audioNoiseBuffer;
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(frequency, now);
    if (endFrequency) filter.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    filter.Q.value = .65;
    envelope.gain.setValueAtTime(.001, now);
    envelope.gain.exponentialRampToValueAtTime(volume, now + .012);
    envelope.gain.exponentialRampToValueAtTime(.001, now + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(effectsGain);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
    source.start(now);
    source.stop(now + duration + .02);
  }

  function playFootstepSound() {
    playTone(82 + Math.random() * 18, .07, .09, "sine");
    playNoiseBurst(.055, 280, .06, 170);
  }

  function playPencilSound() {
    playNoiseBurst(.14, 1800, .08, 620);
    playTone(520, .09, .035, "triangle");
  }

  function playPaperFoldSound() {
    playNoiseBurst(.26, 760, .14, 2400);
    playNoiseBurst(.12, 1500, .07, 480);
    playTone(115, .2, .045, "triangle");
  }

  function playEraseSound() {
    playNoiseBurst(.2, 1300, .13, 190);
    playTone(180, .13, .025, "sine");
  }

  function renderLevelCards() {
    for (let number = 1; number <= 3; number++) {
      const button = document.querySelector(`#level-${["one", "two", "three"][number - 1]}`);
      const state = button.querySelector(".level-state");
      const isUnlocked = number <= progression.unlockedLevel;
      const isComplete = progression.completedLevels.includes(number);
      button.disabled = !isUnlocked;
      button.classList.toggle("available", isUnlocked);
      button.classList.toggle("locked", !isUnlocked);
      button.setAttribute("aria-label", isUnlocked
        ? `Play chapter ${number}${isComplete ? ", completed" : ""}`
        : `Chapter ${number} locked; complete chapter ${number - 1} first`);
      state.textContent = isComplete ? "COMPLETE ✓" : isUnlocked ? "AVAILABLE ↗" : `SEALED · COMPLETE 0${number - 1}`;
    }
  }

  function nextPlayableLevel() {
    for (let number = 1; number <= progression.unlockedLevel; number++) {
      if (!progression.completedLevels.includes(number)) return number;
    }
    return progression.unlockedLevel;
  }

  function reset() {
    player.x = spawnPoint.x;
    player.y = spawnPoint.y;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.facing = 1;
    player.jumpBuffer = 0;
    player.coyoteTimer = 0;
    cameraX = 0;
    footstepTimer = 0;
    ambientTimer = 0;
    gateHintTimer = 0;
    mapDiscoveryTimer = 0;
    draftMode = false;
    eraseMode = false;
    draftStart = null;
    draftCurrent = null;
    canvas.classList.remove("draft-mode");
    canvas.classList.remove("erase-mode");
    draftHint.classList.remove("visible");
    activeLayer = "foreground";
    activeCheckpoint = -1;
    checkpoints.forEach(checkpoint => { checkpoint.activated = false; });
    redrawPuzzles.forEach(puzzle => { puzzle.solved = false; });
    erasePuzzles.forEach(puzzle => { puzzle.solved = false; });
    glyphs.forEach(glyph => { glyph.collected = false; });
    for (let i = platforms.length - 1; i >= 0; i--) {
      if (platforms[i].custom || platforms[i].hiddenAreaPlatform) platforms.splice(i, 1);
    }
    for (const platform of platforms) platform.erased = false;
    originalWorldX.forEach((x, object) => { object.x = x; });
    originalWorldY.forEach((y, object) => { object.y = y; });
    originalHiddenX.forEach((position, area) => {
      area.x = position.x;
      area.glyphX = position.glyphX;
      area.revealed = false;
      area.collected = false;
      area.platform = null;
    });
    foldSections.forEach(section => { section.folded = false; });
    rotatingRoom.rotated = false;
    rotatingRoom.everRotated = false;
    rotatingRoom.angle = 0;
    level.width = originalLevelWidth;
    floorPlatform.w = originalLevelWidth;
    history.length = 0;
    traces.length = 0;
    particles.length = 0;
    elapsed = 0;
    charge = maxCharge;
    won = false;
    running = false;
    rewinding = false;
    accumulator = 0;
    autosaveTimer = 0;
    hasSavedRun = false;
    keys.clear();
    document.querySelector("#menu-kicker").textContent = "A BLUEPRINT IN MOTION";
    document.querySelector("#menu-title").innerHTML = "Glyph<br><em>Chronograph</em>";
    document.querySelector("#menu-description").textContent = levelDefinitions[selectedLevel].description;
    updateHud();
    statusLabel.textContent = "SYSTEM DORMANT";
    status.classList.remove("active");
    hideToast();
  }

  function launchGame() {
    if (soundEnabled) startAtmosphericAudio();
    running = true;
    currentScreen = "game";
    lastTime = performance.now();
    accumulator = 0;
    statusLabel.textContent = "CHRONOGRAPH ONLINE";
    status.classList.add("active");
    message.classList.add("hidden");
    requestAnimationFrame(loop);
  }

  function startNewGame() {
    reset();
    recordJournal(selectedLevel, "locations", "origin");
    recordJournal(selectedLevel, "clues", "origin");
    hasSavedRun = true;
    saveCurrentRun();
    launchGame();
  }

  function startLevel(levelNumber) {
    if (!Number.isInteger(levelNumber) || !levelDefinitions[levelNumber]) return;
    if (levelNumber > progression.unlockedLevel) {
      showToast(`CHAPTER ${String(levelNumber).padStart(2, "0")} SEALED · COMPLETE THE PRIOR CHAPTER`);
      return;
    }
    configureLevel(levelNumber);
    startNewGame();
  }

  function continueGame() {
    if (!hasSavedRun || won) return;
    launchGame();
  }

  function showMenu(screenName) {
    const canResume = running || hasSavedRun;
    if (canResume) saveCurrentRun();
    running = false;
    rewinding = false;
    keys.clear();
    player.jumpBuffer = 0;
    setDraftMode(false, false);
    currentScreen = screenName;
    if (screenName === "sketchbook") {
      sketchbookLevel = selectedLevel;
      sketchbookResumeButton.disabled = !canResume;
      renderSketchbook();
    }
    menuScreens.forEach(screen => {
      const active = screen.dataset.screen === screenName;
      screen.hidden = !active;
      screen.classList.toggle("active", active);
    });
    continueButton.disabled = !hasSavedRun || won;
    message.classList.remove("hidden");
    message.setAttribute("aria-label", screenName === "home" ? "Main menu" : screenName === "complete" ? "Chapter complete" : screenName);
    if (elapsed > 0 && !won) statusLabel.textContent = "SEQUENCE PAUSED";
  }

  function loop(now) {
    if (!running) return;
    const frameDelta = Math.min((now - lastTime) / 1000, maxFrameDelta);
    lastTime = now;
    accumulator += frameDelta;
    while (accumulator >= fixedStep && running) {
      sceneTime += fixedStep;
      elapsed += fixedStep;
      update(fixedStep);
      accumulator -= fixedStep;
    }
    draw();
    updateHud();
    if (running) requestAnimationFrame(loop);
  }

  function snapshot() {
    return {
      x: player.x, y: player.y, vx: player.vx, vy: player.vy,
      grounded: player.grounded, facing: player.facing,
      jumpBuffer: player.jumpBuffer, coyoteTimer: player.coyoteTimer
    };
  }

  function update(dt) {
    if (rewinding && charge > 0 && history.length > 1) {
      const stepCount = Math.min(4, Math.ceil(dt * 60));
      for (let i = 0; i < stepCount && history.length > 1; i++) {
        history.pop();
        Object.assign(player, history[history.length - 1]);
        charge = Math.max(0, charge - 1 / 60);
      }
      traces.push({ x: player.x + player.w / 2, y: player.y + player.h, life: .28 });
      if (charge <= 0 || history.length <= 1) rewinding = false;
      updateCamera(dt);
      updateWorldEffects(dt);
      updateAutosave(dt);
      return;
    }

    charge = Math.min(maxCharge, charge + dt * .34);
    const left = keys.has("arrowleft") || keys.has("a");
    const right = keys.has("arrowright") || keys.has("d");
    const speed = 248;
    const direction = (right ? 1 : 0) - (left ? 1 : 0);
    const targetVx = direction * speed;
    const acceleration = direction === 0 ? 2400 : player.grounded ? 1900 : 1300;
    const velocityChange = Math.max(-acceleration * dt, Math.min(acceleration * dt, targetVx - player.vx));
    player.vx += velocityChange;
    if (Math.abs(player.vx) > 8) player.facing = Math.sign(player.vx);
    player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
    player.coyoteTimer = player.grounded ? .1 : Math.max(0, player.coyoteTimer - dt);
    if (player.jumpBuffer > 0 && player.coyoteTimer > 0) {
      player.vy = -570;
      player.grounded = false;
      player.jumpBuffer = 0;
      player.coyoteTimer = 0;
    }
    player.vy += gravity * dt;
    const previousBottom = player.y + player.h;
    const nextX = player.x + player.vx * dt;
    player.y += player.vy * dt;
    if (nextX < 9) {
      player.x = 9;
      player.vx = Math.max(0, player.vx);
    } else if (nextX > level.width - player.w - 9) {
      player.x = level.width - player.w - 9;
      player.vx = Math.min(0, player.vx);
    } else {
      player.x = nextX;
    }
    player.grounded = false;

    for (const platform of platforms) {
      if (platform.erased || (platform.layer !== "shared" && platform.layer !== activeLayer)) continue;
      const bottom = player.y + player.h;
      const horizontalOverlap = player.x + player.w > platform.x && player.x < platform.x + platform.w;
      if (horizontalOverlap && player.vy >= 0 && previousBottom <= platform.y + 2 && bottom >= platform.y) {
        player.y = platform.y - player.h;
        player.vy = 0;
        player.grounded = true;
      }
    }

    for (const hazard of hazards) {
      if (rectsOverlap(player.x + 3, player.y + 5, player.w - 6, player.h - 6, hazard.x, hazard.y + 4, hazard.w, hazard.h)) {
        respawnPlayer();
        spawnDraftBurst(player.x + player.w / 2, player.y + player.h - 4, 10);
        showToast(activeCheckpoint >= 0 ? "SIGNAL LOST · CHECKPOINT RESTORED" : "SIGNAL LOST · RECONSTRUCTING");
        break;
      }
    }

    activateCheckpoint();
    mapDiscoveryTimer -= dt;
    if (mapDiscoveryTimer <= 0) {
      mapDiscoveryTimer = .2;
      discoverNearbyMapLocations();
    }

    for (const glyph of glyphs) {
      if (glyph.layer === activeLayer && !glyph.collected &&
        Math.hypot(player.x + player.w / 2 - glyph.x, player.y + player.h / 2 - glyph.y) < 31) {
        glyph.collected = true;
        const glyphIndex = glyphs.indexOf(glyph);
        recordJournal(selectedLevel, "locations", `glyph:${glyphIndex}`);
        recordJournal(selectedLevel, "clues", "glyph-memory");
        saveCurrentRun();
        spawnDraftBurst(glyph.x, glyph.y, 22);
        showToast("GLYPH RECOVERED · " + glyph.symbol);
      }
    }
    for (const area of hiddenAreas) {
      if (activeLayer === "hidden" && area.revealed && !area.collected &&
        Math.hypot(player.x + player.w / 2 - area.glyphX, player.y + player.h / 2 - area.glyphY) < 30) {
        area.collected = true;
        const archiveIndex = hiddenAreas.indexOf(area);
        recordJournal(selectedLevel, "locations", `archive:${archiveIndex}`);
        if (levelDefinitions[selectedLevel].requirements.hidden) {
          recordJournal(selectedLevel, "puzzles", `archive:${archiveIndex}`);
        }
        saveCurrentRun();
        spawnDraftBurst(area.glyphX, area.glyphY, 18);
        showToast((selectedLevel === 3 ? "HIDDEN ARCHIVE FOUND · " : "HIDDEN FOLIO FOUND · ") + area.symbol);
      }
    }
    const touchingGate = rectsOverlap(player.x, player.y, player.w, player.h, gate.x, gate.y, gate.w, gate.h);
    if (touchingGate) {
      recordJournal(selectedLevel, "locations", "gate");
      recordJournal(selectedLevel, "clues", "chronogate");
      if (isExitOpen()) {
        win();
      } else if (gateHintTimer <= 0) {
        gateHintTimer = 1.2;
        showToast(getGateHint());
      }
    } else {
      gateHintTimer = 0;
    }
    gateHintTimer = Math.max(0, gateHintTimer - dt);

    if (player.y > H + 50) {
      respawnPlayer();
      showToast(activeCheckpoint >= 0 ? "FOLIO RESTORED · CHECKPOINT" : "FOLIO RESTORED · STARTING PAGE");
    }

    updateCamera(dt);
    if (player.grounded && Math.abs(player.vx) > 40) {
      footstepTimer += dt;
      if (footstepTimer >= .17) {
        footstepTimer = 0;
        spawnFootstep(player.x + (player.facing < 0 ? player.w : 0), player.y + player.h - 2);
      }
    } else {
      footstepTimer = 0;
    }
    updateWorldEffects(dt);

    if (!rewinding) {
      history.push(snapshot());
      const maxFrames = Math.ceil(historySeconds * 60);
      if (history.length > maxFrames) history.shift();
    }
    for (let i = traces.length - 1; i >= 0; i--) {
      traces[i].life -= dt;
      if (traces[i].life <= 0) traces.splice(i, 1);
    }
    updateAutosave(dt);
  }

  function updateCamera(dt) {
    const maxCameraX = Math.max(0, level.width - W);
    const targetX = Math.max(0, Math.min(maxCameraX, player.x + player.w / 2 - W * .42));
    cameraX += (targetX - cameraX) * (1 - Math.exp(-8 * dt));
    if (Math.abs(targetX - cameraX) < .05) cameraX = targetX;
  }

  function spawnDraftBurst(x, y, count) {
    const palette = [colors.orange, colors.sage, colors.inkSoft];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 25 + Math.random() * 105;
      const lifetime = .35 + Math.random() * .45;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 16,
        life: lifetime,
        maxLife: lifetime,
        size: 1 + Math.random() * 2,
        color: palette[Math.floor(Math.random() * palette.length)],
        kind: "draft"
      });
    }
  }

  function spawnFootstep(x, y) {
    playFootstepSound();
    for (let i = 0; i < 3; i++) {
      const lifetime = .22 + Math.random() * .18;
      particles.push({
        x: x + (Math.random() - .5) * 5,
        y: y + Math.random() * 2,
        vx: -player.facing * (12 + Math.random() * 20),
        vy: -12 - Math.random() * 20,
        life: lifetime,
        maxLife: lifetime,
        size: 1 + Math.random() * 1.5,
        color: i === 0 ? colors.orange : colors.inkSoft,
        kind: "dust"
      });
    }
  }

  function updateWorldEffects(dt) {
    const targetAngle = rotatingRoom.rotated ? Math.PI : 0;
    if (reducedMotion) {
      rotatingRoom.angle = targetAngle;
    } else {
      rotatingRoom.angle += (targetAngle - rotatingRoom.angle) * (1 - Math.exp(-9 * dt));
      if (Math.abs(targetAngle - rotatingRoom.angle) < .01) rotatingRoom.angle = targetAngle;
    }
    ambientTimer += dt;
    if (ambientTimer >= .32) {
      ambientTimer = 0;
      const lifetime = 2 + Math.random() * 1.5;
      particles.push({
        x: cameraX + Math.random() * W,
        y: 30 + Math.random() * 415,
        vx: (Math.random() - .5) * 10,
        vy: -5 - Math.random() * 9,
        life: lifetime,
        maxLife: lifetime,
        size: 2 + Math.random() * 4,
        color: Math.random() > .5 ? colors.sage : colors.inkSoft,
        kind: "draft"
      });
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.life -= dt;
      if (particle.life <= 0) particles.splice(i, 1);
    }
    if (particles.length > 180) particles.splice(0, particles.length - 180);
  }

  function rotateArchive() {
    const playerX = player.x + player.w / 2;
    if (Math.abs(playerX - rotatingRoom.hingeX) > 140) {
      showToast("MOVE CLOSE TO THE " + rotatingRoom.label);
      return;
    }

    rotatingRoom.rotated = !rotatingRoom.rotated;
    if (rotatingRoom.rotated) {
      rotatingRoom.everRotated = true;
      recordJournal(selectedLevel, "locations", "room");
      recordJournal(selectedLevel, "puzzles", "rotation");
      recordJournal(selectedLevel, "clues", "turning-room");
    }
    const centerX = rotatingRoom.x + rotatingRoom.w / 2;
    const centerY = rotatingRoom.y + rotatingRoom.h / 2;
    for (const platform of platforms) {
      if (platform.roomId !== "archive") continue;
      if (rotatingRoom.rotated) {
        platform.x = centerX * 2 - (platform.homeX + platform.w);
        platform.y = centerY * 2 - (platform.homeY + platform.h);
      } else {
        platform.x = platform.homeX;
        platform.y = platform.homeY;
      }
    }
    spawnDraftBurst(rotatingRoom.hingeX, rotatingRoom.y + rotatingRoom.h / 2, 24);
    updateHud();
    saveCurrentRun();
    showToast(rotatingRoom.rotated
      ? rotatingRoom.label + " TURNED · NEW ROUTE REVEALED"
      : rotatingRoom.label + " RETURNED · ORIGINAL ROUTE");
  }

  function win() {
    won = true;
    running = false;
    hasSavedRun = false;
    progression.currentRun = null;
    const completed = new Set(progression.completedLevels);
    completed.add(selectedLevel);
    progression.completedLevels = [...completed].sort((a, b) => a - b);
    progression.unlockedLevel = Math.max(progression.unlockedLevel, Math.min(3, selectedLevel + 1));
    saveProgression();
    renderLevelCards();
    statusLabel.textContent = selectedLevel === 3 ? "BLUEPRINT COMPLETE" : "CHAPTER COMPLETE";
    document.querySelector("#completion-kicker").textContent = selectedLevel === 3
      ? "THE FULL BLUEPRINT REMEMBERED"
      : `CHAPTER 0${selectedLevel} COMPLETE · CHAPTER 0${selectedLevel + 1} UNSEALED`;
    document.querySelector("#completion-title").innerHTML = selectedLevel === 3
      ? "The lines <em>remember.</em>"
      : "Blueprint <em>restored.</em>";
    document.querySelector("#completion-description").textContent = levelDefinitions[selectedLevel].completion;
    document.querySelector("#completion-glyphs").textContent = `${glyphs.filter(glyph => glyph.collected).length} / ${glyphs.length}`;
    const requirements = levelDefinitions[selectedLevel].requirements;
    const studyCount = (requirements.redraw ? redrawPuzzles.filter(puzzle => puzzle.solved).length : 0) +
      (requirements.fold ? foldSections.filter(section => section.folded).length : 0) +
      (requirements.rotation && rotatingRoom.everRotated ? 1 : 0) +
      (requirements.erase ? erasePuzzles.filter(puzzle => puzzle.solved).length : 0) +
      (requirements.hidden ? hiddenAreas.filter(area => area.collected).length : 0);
    const totalStudies = (requirements.redraw ? redrawPuzzles.length : 0) +
      (requirements.fold ? foldSections.length : 0) +
      Number(requirements.rotation) +
      (requirements.erase ? erasePuzzles.length : 0) +
      (requirements.hidden ? hiddenAreas.length : 0);
    document.querySelector("#completion-studies").textContent = `${studyCount} / ${totalStudies}`;
    const nextLevelButton = document.querySelector("#next-level-button");
    nextLevelButton.disabled = selectedLevel >= 3;
    nextLevelButton.innerHTML = selectedLevel >= 3
      ? "<span>—</span> ALL CHAPTERS COMPLETE <b>✳</b>"
      : `<span>0${selectedLevel + 1}</span> NEXT CHAPTER <b>↗</b>`;
    document.querySelector("#replay-level-button").innerHTML =
      `<span>${String(selectedLevel).padStart(2, "0")}</span> REPLAY CHAPTER <b>↻</b>`;
    showMenu("complete");
  }

  function getGateHint() {
    const requirements = levelDefinitions[selectedLevel].requirements;
    if (glyphs.some(glyph => !glyph.collected)) return "CHRONOGATE SEALED · RECOVER EVERY GLYPH";
    if (requirements.redraw && redrawPuzzles.some(puzzle => !puzzle.solved)) return "CHRONOGATE SEALED · REDRAW THE DASHED SPANS";
    if (requirements.fold && foldSections.some(section => !section.folded)) return "CHRONOGATE SEALED · FOLD EVERY MARKED CREASE";
    if (requirements.rotation && !rotatingRoom.everRotated) return "CHRONOGATE SEALED · TURN THE MARKED APARTMENTS";
    if (requirements.erase && erasePuzzles.some(puzzle => !puzzle.solved)) return "CHRONOGATE SEALED · ERASE BOTH MARKED SEALS";
    if (requirements.hidden && hiddenAreas.some(area => !area.collected)) return "CHRONOGATE SEALED · FIND THE HIDDEN ARCHIVES";
    return "CHRONOGATE SEALED · COMPLETE THE BLUEPRINT STUDIES";
  }

  function getPuzzleClue() {
    const requirements = levelDefinitions[selectedLevel].requirements;
    if (glyphs.some(glyph => !glyph.collected)) return "Search each sheet for the remaining glyphs.";
    if (requirements.redraw && redrawPuzzles.some(puzzle => !puzzle.solved)) {
      return "Follow the dashed spans; press Q, then drag across each gap.";
    }
    if (requirements.fold && foldSections.some(section => !section.folded)) {
      return "Stand by each crease and press F to fold the distant street.";
    }
    if (requirements.rotation && !rotatingRoom.everRotated) {
      return "Near the marked apartments, press T to turn the room.";
    }
    if (requirements.erase && erasePuzzles.some(puzzle => !puzzle.solved)) {
      return "Select each seal's sheet, press E, then click the marked structure.";
    }
    if (requirements.hidden && hiddenAreas.some(area => !area.collected)) {
      return "Switch to the Hidden sheet (3) and search the revealed folios.";
    }
    return "The chronogate is open. Follow the orange mark to leave this chapter.";
  }

  function getSketchbookClue(levelNumber) {
    if (levelNumber === selectedLevel) return getPuzzleClue();
    if (progression.completedLevels.includes(levelNumber)) {
      return "This chapter is filed as complete. Open its plate to revisit the recovered route.";
    }
    const requirements = levelDefinitions[levelNumber].requirements;
    if (requirements.redraw) return "Follow the dashed spans; press Q, then drag across each gap.";
    if (requirements.fold) return "Stand beside each crease and press F to fold the distant street.";
    if (requirements.rotation) return "Near the marked apartments, switch to Construction and press T.";
    if (requirements.erase) return "Select each seal's sheet, press E, then click the marked structure.";
    if (requirements.hidden) return "Switch to the Hidden sheet (3) and search the revealed folios.";
    return "Collect all five glyphs, then follow the orange mark to the chronogate.";
  }

  function getMapMarkers(levelNumber) {
    const definition = levelDefinitions[levelNumber];
    const isCurrentRun = levelNumber === selectedLevel;
    const levelGlyphs = isCurrentRun ? glyphs : definition.glyphs;
    const levelCheckpoints = isCurrentRun ? checkpoints : definition.checkpoints;
    const levelRedraw = isCurrentRun ? redrawPuzzles : definition.redrawPuzzles;
    const levelFolds = isCurrentRun ? foldSections : definition.foldSections;
    const levelErases = isCurrentRun ? erasePuzzles : definition.erasePuzzles;
    const levelArchives = isCurrentRun ? hiddenAreas : definition.hiddenAreas;
    const markers = [{ id: "origin", label: "STARTING FOLIO", x: definition.spawn.x, kind: "origin" }];
    levelGlyphs.forEach((glyph, index) => markers.push({
      id: `glyph:${index}`, label: `GLYPH 0${index + 1}`, x: glyph.x, kind: "glyph"
    }));
    levelCheckpoints.forEach((checkpoint, index) => markers.push({
      id: `checkpoint:${index}`, label: checkpoint.label, x: checkpoint.x, kind: "checkpoint"
    }));
    levelRedraw.forEach((puzzle, index) => markers.push({
      id: `span:${index}`, label: puzzle.label, x: puzzle.x + puzzle.w / 2, kind: "span"
    }));
    levelFolds.forEach((section, index) => markers.push({
      id: `fold:${index}`, label: `FOLD CREASE 0${index + 1}`, x: section.anchorX, kind: "fold"
    }));
    if (definition.requirements.rotation) {
      const room = isCurrentRun ? rotatingRoom : definition.room;
      markers.push({ id: "room", label: room.label, x: room.hingeX, kind: "room" });
    }
    levelErases.forEach((seal, index) => markers.push({
      id: `seal:${index}`, label: seal.label, x: seal.x + seal.w / 2, kind: "seal"
    }));
    levelArchives.forEach((area, index) => markers.push({
      id: `archive:${index}`,
      label: `${definition.requirements.hidden ? "ARCHIVE" : "HIDDEN FOLIO"} 0${index + 1}`,
      x: area.x + area.w / 2,
      kind: "archive",
      revealed: area.revealed
    }));
    markers.push({ id: "gate", label: "CHRONOGATE", x: definition.gate.x, kind: "gate" });
    return markers;
  }

  function discoverNearbyMapLocations() {
    const playerX = player.x + player.w / 2;
    for (const marker of getMapMarkers(selectedLevel)) {
      if (marker.kind === "archive" && !marker.revealed) continue;
      if (Math.abs(playerX - marker.x) <= 58) {
        recordJournal(selectedLevel, "locations", marker.id);
      }
    }
  }

  function getPuzzleRecords(levelNumber) {
    const definition = levelDefinitions[levelNumber];
    const records = [];
    definition.redrawPuzzles.forEach((puzzle, index) => records.push({
      id: `redraw:${index}`, markerId: `span:${index}`, label: puzzle.label,
      required: definition.requirements.redraw
    }));
    definition.foldSections.forEach((section, index) => records.push({
      id: `fold:${index}`, markerId: `fold:${index}`, label: `FOLD CREASE 0${index + 1}`,
      required: definition.requirements.fold
    }));
    if (definition.requirements.rotation) {
      records.push({ id: "rotation", markerId: "room", label: definition.room.label, required: true });
    }
    definition.erasePuzzles.forEach((seal, index) => records.push({
      id: `erase:${index}`, markerId: `seal:${index}`, label: seal.label, required: true
    }));
    if (definition.requirements.hidden) {
      definition.hiddenAreas.forEach((area, index) => records.push({
        id: `archive:${index}`, markerId: `archive:${index}`, label: `HIDDEN ARCHIVE 0${index + 1}`, required: true
      }));
    }
    return records;
  }

  function renderBlueprintMap() {
    const definition = levelDefinitions[sketchbookLevel];
    const journal = getJournal(sketchbookLevel);
    const markers = getMapMarkers(sketchbookLevel);
    const knownLocations = new Set(journal.locations);
    const markerLayer = document.querySelector("#map-marker-layer");
    const mapStart = 36;
    const mapEnd = 784;
    const mapWidth = selectedLevel === sketchbookLevel ? originalLevelWidth : definition.width;
    const mapX = worldX => mapStart + Math.max(0, Math.min(1, worldX / mapWidth)) * (mapEnd - mapStart);
    const markerY = { origin: 132, glyph: 74, checkpoint: 132, span: 185, fold: 101, room: 48, seal: 185, archive: 74, gate: 132 };
    const knownMarkers = markers.filter(marker => knownLocations.has(marker.id));
    const farthestKnown = knownMarkers.reduce((farthest, marker) => Math.max(farthest, mapX(marker.x)), mapStart);
    document.querySelector("#map-chapter-label").textContent = `PLATE 0${sketchbookLevel}`;
    document.querySelector("#map-discovered-count").textContent = `${knownMarkers.length} / ${markers.length} LOCATIONS LOGGED`;
    document.querySelector("#map-route-known").setAttribute("d", `M${mapStart} 132H${farthestKnown}`);
    markerLayer.replaceChildren();

    for (const marker of markers) {
      const known = knownLocations.has(marker.id);
      const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
      group.setAttribute("class", `map-marker ${known ? "map-marker-known" : "map-marker-unknown"}${journalFocus === `${sketchbookLevel}:${marker.id}` ? " journal-focus" : ""}`);
      group.setAttribute("transform", `translate(${mapX(marker.x)} ${markerY[marker.kind]})`);
      const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      title.textContent = known ? marker.label : "Uncharted landmark";
      group.append(title);
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("r", known ? "5" : "3.2");
      group.append(circle);
      if (known) {
        group.setAttribute("role", "button");
        group.setAttribute("tabindex", "0");
        group.setAttribute("aria-label", `${marker.label}, open journal entry`);
        const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
        label.setAttribute("x", "8");
        label.setAttribute("y", "2");
        label.textContent = marker.label;
        group.append(label);
        const openJournal = () => {
          journalFocus = `${sketchbookLevel}:${marker.id}`;
          sketchbookTab = "journal";
          renderSketchbook();
        };
        group.addEventListener("click", openJournal);
        group.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openJournal();
          }
        });
      } else {
        group.setAttribute("aria-hidden", "true");
      }
      markerLayer.append(group);
    }

    const playerMarker = document.querySelector("#map-player-marker");
    const hasLivePosition = sketchbookLevel === selectedLevel && elapsed > 0;
    playerMarker.toggleAttribute("hidden", !hasLivePosition);
    if (hasLivePosition) playerMarker.setAttribute("transform", `translate(${mapX(player.x + player.w / 2)} 132)`);
  }

  function renderJournal() {
    const journal = getJournal(sketchbookLevel);
    const markers = getMapMarkers(sketchbookLevel);
    const records = getPuzzleRecords(sketchbookLevel);
    const isArchived = progression.completedLevels.includes(sketchbookLevel);
    const knownLocations = new Set(journal.locations);
    const completedPuzzles = new Set(journal.puzzles);
    const locationList = document.querySelector("#journal-location-list");
    const puzzleList = document.querySelector("#journal-puzzle-list");
    const clueList = document.querySelector("#journal-clue-list");
    document.querySelector("#journal-chapter-label").textContent = `PLATE 0${sketchbookLevel}`;
    document.querySelector("#journal-record-count").textContent =
      `${journal.locations.length + journal.puzzles.length + journal.clues.length} ENTRIES`;
    locationList.replaceChildren();
    puzzleList.replaceChildren();
    clueList.replaceChildren();

    const emptyMessage = message => {
      const empty = document.createElement("p");
      empty.className = "journal-empty";
      empty.textContent = message;
      return empty;
    };
    const appendJournalButton = (container, text, state, markerId, active) => {
      const button = document.createElement("button");
      button.className = "journal-entry" + (active ? " journal-focus" : "");
      button.type = "button";
      const label = document.createElement("span");
      label.textContent = text;
      const statusText = document.createElement("small");
      statusText.textContent = state;
      button.append(label, statusText);
      button.addEventListener("click", () => {
        if (!markerId) return;
        journalFocus = `${sketchbookLevel}:${markerId}`;
        sketchbookTab = "map";
        renderSketchbook();
      });
      if (!markerId) button.disabled = true;
      container.append(button);
    };

    const discoveredMarkers = markers.filter(marker => knownLocations.has(marker.id));
    if (!discoveredMarkers.length) locationList.append(emptyMessage("No locations have been surveyed yet."));
    discoveredMarkers.forEach(marker => {
      appendJournalButton(
        locationList,
        marker.label,
        marker.kind.toUpperCase(),
        marker.id,
        journalFocus === `${sketchbookLevel}:${marker.id}`
      );
    });

    if (!records.length) puzzleList.append(emptyMessage("No puzzle studies are attached to this chapter."));
    records.forEach(record => {
      const complete = completedPuzzles.has(record.id) || (isArchived && record.required);
      appendJournalButton(
        puzzleList,
        record.label,
        complete ? "COMPLETE" : record.required ? "UNRESOLVED" : "OPTIONAL",
        complete ? record.markerId : null,
        journalFocus === `${sketchbookLevel}:${record.markerId}`
      );
    });

    const clues = storyClueCatalog.filter(clue => journal.clues.includes(clue.id));
    if (!clues.length) clueList.append(emptyMessage("Story fragments will be filed as the chapter is explored."));
    clues.forEach(clue => {
      const entry = document.createElement("article");
      entry.className = "journal-clue-entry";
      const title = document.createElement("b");
      title.textContent = clue.title;
      const text = document.createElement("p");
      text.textContent = clue.text;
      entry.append(title, text);
      clueList.append(entry);
    });
  }

  function renderSketchbook() {
    const definition = levelDefinitions[sketchbookLevel];
    const isCurrentRun = sketchbookLevel === selectedLevel;
    const isArchived = progression.completedLevels.includes(sketchbookLevel);
    sketchbookChapterButtons.forEach(button => {
      const active = Number(button.dataset.sketchLevel) === sketchbookLevel;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    document.querySelector("#sketchbook-caption").textContent = definition.description;
    document.querySelector("#sketchbook-record-state").textContent = isArchived
      ? "ARCHIVED · COMPLETE"
      : isCurrentRun ? "LIVE FIELD NOTES"
        : sketchbookLevel <= progression.unlockedLevel ? "UNSEALED · NOT ENTERED" : "SEALED · PREVIEW";
    sketchbookTabButtons.forEach(button => {
      const active = button.dataset.sketchTab === sketchbookTab;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    sketchbookPages.forEach(page => { page.hidden = page.dataset.sketchPage !== sketchbookTab; });

    const glyphRecords = isCurrentRun ? glyphs : definition.glyphs;
    const inventoryRecords = glyphRecords.map((glyph, index) => ({
      symbol: glyph.symbol,
      label: `GLYPH 0${index + 1}`,
      collected: glyph.collected
    }));
    if (definition.requirements.hidden) {
      const archiveRecords = isCurrentRun ? hiddenAreas : definition.hiddenAreas;
      inventoryRecords.push(...archiveRecords.map((area, index) => ({
        symbol: area.symbol,
        label: `ARCHIVE 0${index + 1}`,
        collected: area.collected
      })));
    }
    const recovered = inventoryRecords.filter(record => isArchived || record.collected).length;
    document.querySelector("#sketchbook-glyph-summary").textContent = `${recovered} / ${inventoryRecords.length} recovered`;
    const glyphList = document.querySelector("#sketchbook-glyph-list");
    glyphList.replaceChildren();
    inventoryRecords.forEach(record => {
      const collected = isArchived || record.collected;
      const card = document.createElement("article");
      card.className = "sketchbook-glyph" + (collected ? " collected" : "");
      const symbol = document.createElement("span");
      symbol.className = "sketchbook-glyph-symbol";
      symbol.textContent = record.symbol;
      const name = document.createElement("b");
      name.textContent = record.label;
      const state = document.createElement("small");
      state.textContent = collected ? "RECOVERED" : "TRACE ONLY";
      card.append(symbol, name, state);
      glyphList.append(card);
    });

    document.querySelector("#sketchbook-drawing-label").textContent = `PLATE 0${sketchbookLevel}`;
    document.querySelector("#architecture-title").textContent = definition.title;
    document.querySelector("#architecture-description").textContent = definition.description;
    document.querySelector("#sketchbook-drawing-note").textContent = [
      "Scaffold elevations · interrupted bridge spans.",
      "Folded street plan · rotating apartment block.",
      "Erased hall · concealed archive stacks."
    ][sketchbookLevel - 1];
    document.querySelectorAll("[data-drawing-level]").forEach(drawing => {
      drawing.toggleAttribute("hidden", Number(drawing.dataset.drawingLevel) !== sketchbookLevel);
    });

    document.querySelector("#sketchbook-document-label").textContent = `NOTES · 0${sketchbookLevel}`;
    document.querySelector("#sketchbook-clue-text").textContent = getSketchbookClue(sketchbookLevel);
    const documentList = document.querySelector("#sketchbook-document-list");
    documentList.replaceChildren();
    const currentCount = (items, completed) => {
      if (isArchived) return "FILED";
      if (!isCurrentRun) return "OPEN IN FIELD";
      return `${items.filter(completed).length} / ${items.length}`;
    };
    const notes = [
      { text: "Recover the five glyphs before approaching the chronogate.", state: currentCount(glyphRecords, glyph => glyph.collected) }
    ];
    if (definition.redrawPuzzles.length) {
      notes.push({
        text: `Use Q and drag across ${definition.redrawPuzzles.length} dashed architectural span${definition.redrawPuzzles.length === 1 ? "" : "s"}.`,
        state: definition.requirements.redraw ? currentCount(isCurrentRun ? redrawPuzzles : definition.redrawPuzzles, puzzle => puzzle.solved) : "OPTIONAL STUDY"
      });
    }
    if (definition.requirements.fold) {
      notes.push({
        text: `Press F at each of the ${definition.foldSections.length} marked creases to reveal the folded route.`,
        state: currentCount(isCurrentRun ? foldSections : definition.foldSections, section => section.folded)
      });
    }
    if (definition.requirements.rotation) {
      notes.push({
        text: "Stand near the marked apartments, select Construction, and press T.",
        state: isArchived ? "FILED" : isCurrentRun ? (rotatingRoom.everRotated ? "TURNED" : "NOT TURNED") : "OPEN IN FIELD"
      });
    }
    if (definition.requirements.erase) {
      notes.push({
        text: `Select each seal's sheet, press E, then click both marked seals (${definition.erasePuzzles.length}).`,
        state: currentCount(isCurrentRun ? erasePuzzles : definition.erasePuzzles, puzzle => puzzle.solved)
      });
    }
    if (definition.requirements.hidden) {
      notes.push({
        text: `After folding, switch to Hidden (3) and recover all ${definition.hiddenAreas.length} archive marks.`,
        state: currentCount(isCurrentRun ? hiddenAreas : definition.hiddenAreas, area => area.collected)
      });
    }
    if (definition.checkpoints.length) {
      notes.push({ text: `Checkpoint flags preserve a safe return point (${definition.checkpoints.length} in this chapter).`, state: "FIELD AID" });
    }
    notes.forEach(note => {
      const item = document.createElement("li");
      const body = document.createElement("p");
      body.textContent = note.text;
      const state = document.createElement("small");
      state.textContent = note.state;
      item.append(body, state);
      documentList.append(item);
    });
    renderBlueprintMap();
    renderJournal();
  }

  function isExitOpen() {
    const requirements = levelDefinitions[selectedLevel].requirements;
    return glyphs.every(glyph => glyph.collected) &&
      (!requirements.redraw || redrawPuzzles.every(puzzle => puzzle.solved)) &&
      (!requirements.fold || foldSections.every(section => section.folded)) &&
      (!requirements.rotation || rotatingRoom.everRotated) &&
      (!requirements.erase || erasePuzzles.every(puzzle => puzzle.solved)) &&
      (!requirements.hidden || hiddenAreas.every(area => area.collected));
  }

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function updateHud() {
    const seconds = Math.floor(elapsed);
    timeReadout.textContent = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
    const found = glyphs.filter(glyph => glyph.collected).length;
    glyphCount.textContent = found;
    glyphTotal.textContent = glyphs.length;
    glyphSlots.forEach((slot, index) => slot.classList.toggle("collected", glyphs[index].collected));
    const requirements = levelDefinitions[selectedLevel].requirements;
    objectiveTitle.textContent = isExitOpen()
      ? "Reach the chronogate"
      : selectedLevel === 3 ? "Reconstruct the last blueprint"
        : selectedLevel === 2 ? "Align the Folder District" : "Recover the five glyphs";
    const progress = [`${found}/${glyphs.length} glyphs`];
    if (requirements.redraw) {
      progress.push(`${redrawPuzzles.filter(puzzle => puzzle.solved).length}/${redrawPuzzles.length} spans`);
    }
    if (requirements.fold) {
      progress.push(`${foldSections.filter(section => section.folded).length}/${foldSections.length} folds`);
    }
    if (requirements.rotation) {
      progress.push(rotatingRoom.everRotated ? "apartments turned" : "apartments unturned");
    }
    if (requirements.erase) {
      progress.push(`${erasePuzzles.filter(puzzle => puzzle.solved).length}/${erasePuzzles.length} seals`);
    }
    if (requirements.hidden) {
      progress.push(`${hiddenAreas.filter(area => area.collected).length}/${hiddenAreas.length} archives`);
    }
    objectiveStatus.textContent = isExitOpen()
      ? "All studies complete · chronogate open"
      : `${progress.join(" · ")} · chronogate sealed`;
    puzzleClue.textContent = getPuzzleClue();
    checkpointStatus.textContent = activeCheckpoint < 0
      ? "CHECKPOINT · NONE"
      : `CHECKPOINT · ${checkpoints[activeCheckpoint].label}`;
    const percent = Math.round(charge / maxCharge * 100);
    chargeBar.style.width = percent + "%";
    chargeBar.style.background = percent < 25 ? colors.orange : "";
    chargeLabel.textContent = percent + "%";
    const drawnCount = platforms.filter(platform => platform.custom && !platform.erased).length;
    drawCount.textContent = `${drawnCount}/${maxDraftPlatforms}`;
    foldCount.textContent = `${foldSections.filter(section => section.folded).length}/${foldSections.length}`;
    document.querySelector("#rotation-state").textContent = rotatingRoom.rotated ? "TURNED" : "UPRIGHT";
    activeLayerLabel.textContent = activeLayer.toUpperCase();
    layerTabs.forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.layer === activeLayer));
    });
    coordX.textContent = String(Math.round(player.x)).padStart(3, "0");
    coordY.textContent = String(Math.round(player.y)).padStart(3, "0");
  }

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(hideToast, 1500);
  }

  function hideToast() { toast.classList.remove("show"); }

  function setDraftMode(enabled, announce) {
    if (enabled) setEraseMode(false, false);
    draftMode = enabled;
    draftStart = null;
    draftCurrent = null;
    canvas.classList.toggle("draft-mode", enabled);
    if (enabled) {
      draftHint.textContent = "DRAFT MODE · DRAG A LINE TO DRAW A PLATFORM";
      draftHint.classList.add("visible");
    } else if (!eraseMode) {
      draftHint.classList.remove("visible");
    }
    if (announce) showToast(enabled ? "REDRAW MODE · DRAG A LINE" : "REDRAW MODE OFF");
  }

  function setEraseMode(enabled, announce) {
    eraseMode = enabled;
    if (enabled) {
      draftMode = false;
      draftStart = null;
      draftCurrent = null;
      canvas.classList.remove("draft-mode");
      draftHint.textContent = selectedLevel === 3
        ? "ERASER MODE · CLICK A MARKED ARCHIVE SEAL"
        : "ERASER MODE · CLICK A PLATFORM ON THIS SHEET";
      draftHint.classList.add("visible");
    } else {
      canvas.classList.remove("erase-mode");
      if (!draftMode) draftHint.classList.remove("visible");
    }
    canvas.classList.toggle("erase-mode", enabled);
    if (announce) showToast(enabled ? "ERASER READY · CLICK A STRUCTURE" : "ERASER MODE OFF");
  }

  function setLayer(layerName, announce) {
    if (!["foreground", "construction", "hidden"].includes(layerName)) return;
    activeLayer = layerName;
    updateHud();
    saveCurrentRun();
    if (announce) showToast("WORLD SHEET · " + layerName.toUpperCase());
  }

  function erasePlatformAt(point) {
    const target = [...platforms].reverse().find(platform =>
      !platform.base && !platform.erased &&
      (platform.layer || "foreground") === activeLayer &&
      point.x >= platform.x - 3 && point.x <= platform.x + platform.w + 3 &&
      point.y >= platform.y - 8 && point.y <= platform.y + platform.h + 8
    );
    if (!target) {
      showToast("NO STRUCTURE ON THIS SHEET");
      return;
    }
    target.erased = true;
    playEraseSound();
    let erasedSeal = null;
    if (target.erasePuzzleId) {
      erasedSeal = erasePuzzles.find(puzzle => puzzle.id === target.erasePuzzleId) || null;
      if (erasedSeal) {
        erasedSeal.solved = true;
        const sealIndex = erasePuzzles.indexOf(erasedSeal);
        recordJournal(selectedLevel, "locations", `seal:${sealIndex}`);
        recordJournal(selectedLevel, "puzzles", `erase:${sealIndex}`);
        recordJournal(selectedLevel, "clues", "erased-lines");
      }
    }
    if (target.puzzleId) {
      const puzzle = redrawPuzzles.find(candidate => candidate.label === target.puzzleId);
      if (puzzle) puzzle.solved = false;
    }
    spawnDraftBurst(point.x, point.y, 12);
    updateHud();
    saveCurrentRun();
    showToast(erasedSeal ? erasedSeal.label + " ERASED · ARCHIVE UNSEALED" : "STRUCTURE ERASED");
  }

  function pointerToWorld(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * W / bounds.width + cameraX,
      y: (event.clientY - bounds.top) * H / bounds.height
    };
  }

  function placeDraftPlatform(startPoint, endPoint) {
    const dx = endPoint.x - startPoint.x;
    const length = Math.abs(dx);
    if (Math.abs(endPoint.y - startPoint.y) > 42) {
      showToast("KEEP THE PLATFORM LINE LEVEL");
      return;
    }
    if (length < 54) {
      showToast("LINE TOO SHORT · DRAW A LITTLE FURTHER");
      return;
    }
    if (length > 260) {
      showToast("LINE TOO LONG · MAX 260");
      return;
    }
    if (platforms.filter(platform => platform.custom && !platform.erased).length >= maxDraftPlatforms) {
      showToast("DRAFT LIMIT REACHED · 6 LINES");
      return;
    }

    const x = Math.min(startPoint.x, endPoint.x);
    const y = Math.round(((startPoint.y + endPoint.y) / 2) / 12) * 12;
    if (x < 0 || x + length > level.width || y < 160 || y > 460) {
      showToast("LINE OUTSIDE THE BUILDABLE FIELD");
      return;
    }
    const platform = { x, y, w: length, h: 12, custom: true, layer: activeLayer };
    platforms.push(platform);
    playPencilSound();
    const puzzle = redrawPuzzles.find(candidate =>
      !candidate.solved && activeLayer === "foreground" &&
      x <= candidate.x + 8 && x + length >= candidate.x + candidate.w - 8 &&
      Math.abs(y - candidate.y) <= 12
    );
    spawnDraftBurst(x + length / 2, y, 14);
    updateHud();
    if (puzzle) {
      puzzle.solved = true;
      platform.puzzleId = puzzle.label;
      const puzzleIndex = redrawPuzzles.indexOf(puzzle);
      recordJournal(selectedLevel, "locations", `span:${puzzleIndex}`);
      recordJournal(selectedLevel, "puzzles", `redraw:${puzzleIndex}`);
      recordJournal(selectedLevel, "clues", "redrawn-line");
      showToast(puzzle.label + " · BRIDGE RESTORED");
    } else {
      showToast("ARCHITECTURE REDRAWN");
    }
    saveCurrentRun();
  }

  function respawnPlayer() {
    const checkpoint = checkpoints[activeCheckpoint];
    player.x = checkpoint ? checkpoint.x - player.w / 2 : spawnPoint.x;
    player.y = spawnPoint.y;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.jumpBuffer = 0;
    player.coyoteTimer = 0;
  }

  function activateCheckpoint() {
    if (!player.grounded || player.y + player.h < 480) return;
    const playerCenter = player.x + player.w / 2;
    const nextIndex = checkpoints.findIndex((checkpoint, index) =>
      index > activeCheckpoint && Math.abs(playerCenter - checkpoint.x) <= 24
    );
    if (nextIndex < 0) return;
    activeCheckpoint = nextIndex;
    checkpoints[nextIndex].activated = true;
    recordJournal(selectedLevel, "locations", `checkpoint:${nextIndex}`);
    recordJournal(selectedLevel, "clues", "checkpoint");
    spawnDraftBurst(checkpoints[nextIndex].x, 454, 16);
    updateHud();
    saveCurrentRun();
    showToast("CHECKPOINT SECURED · " + checkpoints[nextIndex].label);
  }

  function foldNearestSection() {
    const playerX = player.x + player.w / 2;
    const section = foldSections.find(candidate =>
      !candidate.folded && Math.abs(playerX - candidate.anchorX) <= 125
    );
    if (!section) {
      showToast("MOVE CLOSE TO A FOLD SEAM");
      return;
    }

    const worldObjects = [
      ...platforms, ...hazards, ...glyphs, gate, ...checkpoints, ...redrawPuzzles, ...erasePuzzles, erasedBuilding
    ];
    for (const object of worldObjects) {
      if (object.hiddenAreaPlatform) continue;
      if (object.x >= section.cutoffX) object.x += section.shift;
    }
    for (const area of hiddenAreas) {
      if (area.x >= section.cutoffX) {
        area.x += section.shift;
        area.glyphX += section.shift;
        if (area.platform) area.platform.x += section.shift;
      }
    }
    level.width += section.shift;
    floorPlatform.w = level.width;
    section.folded = true;
    playPaperFoldSound();
    const sectionIndex = foldSections.indexOf(section);
    recordJournal(selectedLevel, "locations", `fold:${sectionIndex}`);
    recordJournal(selectedLevel, "puzzles", `fold:${sectionIndex}`);
    recordJournal(selectedLevel, "clues", "folded-path");
    const area = hiddenAreas[section.hiddenArea];
    area.revealed = true;
    recordJournal(selectedLevel, "locations", `archive:${section.hiddenArea}`);
    recordJournal(selectedLevel, "clues", "hidden-archive");
    if (!area.platform) {
      area.platform = {
        x: area.x + 10, y: area.y + area.h - 12, w: area.w - 20, h: 12,
        layer: "hidden", hiddenAreaPlatform: true, hiddenAreaIndex: section.hiddenArea
      };
      platforms.push(area.platform);
    }
    updateCamera(fixedStep * 2);
    spawnDraftBurst(section.anchorX, 360, 28);
    updateHud();
    saveCurrentRun();
    showToast(selectedLevel === 3
      ? "WORLD FOLDED · HIDDEN ARCHIVE REVEALED"
      : "WORLD FOLDED · HIDDEN FOLIO REVEALED");
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, colors.paper);
    sky.addColorStop(1, colors.paperShade);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    drawBlueprintGrid();
    drawStars();
    ctx.save();
    ctx.translate(-cameraX, 0);
    drawBlueprintBackdrop();
    drawUnfinishedCity();
    drawErasedBuilding();
    drawFolderStreets();
    drawRotatingRoom();
    drawRotationMarker();
    drawFoldMarkers();
    drawRedrawPuzzles();
    drawHiddenAreas();
    drawPlatforms();
    drawErasePuzzles();
    drawDraftPreview();
    drawHazards();
    drawCheckpoints();
    drawGate();
    drawGlyphs();
    drawTraces();
    drawParticles();
    drawPlayer();
    ctx.restore();
    drawForegroundMarks();
  }

  function drawBlueprintGrid() {
    ctx.save();
    ctx.lineWidth = 1;
    for (let x = 20; x < W; x += 40) {
      ctx.strokeStyle = x % 200 === 20 ? "rgba(67, 64, 54, .12)" : "rgba(67, 64, 54, .055)";
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 13; y < H; y += 40) {
      ctx.strokeStyle = y % 200 === 13 ? "rgba(67, 64, 54, .12)" : "rgba(67, 64, 54, .055)";
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();
  }

  function drawStars() {
    for (const star of stars) {
      const alpha = reducedMotion ? .3 : .2 + (Math.sin(sceneTime * .9 + star.phase) + 1) * .22;
      ctx.fillStyle = `rgba(120, 138, 112, ${alpha * .65})`;
      ctx.fillRect(star.x, star.y, star.r, star.r);
    }
  }

  function drawBlueprintBackdrop() {
    ctx.save();
    ctx.strokeStyle = "rgba(56, 55, 47, .34)";
    ctx.lineWidth = 1;
    const towerStudies = [0, 950].map(offset => ({
      offset,
      towers: [
        [67, 340, 90, 153], [302, 196, 74, 297], [542, 269, 88, 224],
        [810, 166, 105, 327], [918, 328, 47, 165]
      ]
    }));
    for (const study of towerStudies) {
      for (const [localX, y, w, h] of study.towers) {
        const x = localX + study.offset;
        if (x > level.width) continue;
        ctx.strokeRect(x, y, w, h);
        ctx.strokeStyle = "rgba(56, 55, 47, .16)";
        ctx.strokeRect(x + 1.5, y - .8, w - 1, h + 1);
        ctx.strokeStyle = "rgba(56, 55, 47, .34)";
        ctx.beginPath();
        ctx.moveTo(x, y + 22); ctx.lineTo(x + w, y + 22);
        for (let px = x + 12; px < x + w; px += 20) {
          ctx.moveTo(px, y + 32); ctx.lineTo(px, y + h - 8);
        }
        for (let wy = y + 43; wy < y + h - 24; wy += 28) {
          for (let wx = x + 8; wx + 8 < x + w; wx += 18) {
            ctx.rect(wx, wy, 8, 12);
          }
        }
        ctx.moveTo(x - 5, y + 22); ctx.lineTo(x + w * .35, y + 8); ctx.lineTo(x + w + 4, y + 22);
        ctx.stroke();
        ctx.strokeStyle = "rgba(56, 55, 47, .18)";
        ctx.beginPath(); ctx.moveTo(x - 20, y + h); ctx.lineTo(x + w + 20, y + h); ctx.stroke();
        ctx.strokeStyle = "rgba(56, 55, 47, .34)";
      }
      ctx.fillStyle = "rgba(56, 55, 47, .62)";
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillText("ELEVATION  /  +01.01", study.offset + 26, 30);
      ctx.fillText("CHRONO-FIELD  /  ACTIVE", study.offset + 831, 30);
    }
    ctx.strokeStyle = "rgba(189, 91, 60, .4)";
    ctx.setLineDash([2, 8]);
    ctx.beginPath(); ctx.moveTo(0, 360); ctx.lineTo(level.width, 360); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawUnfinishedCity() {
    if (selectedLevel === 2) return;
    ctx.save();
    ctx.strokeStyle = "rgba(56, 55, 47, .28)";
    ctx.lineWidth = 1;
    const sites = [
      { x: 110, y: 282, w: 128, h: 211 },
      { x: 1035, y: 204, w: 126, h: 289 },
      { x: 1450, y: 130, w: 142, h: 363 }
    ];
    for (const site of sites) {
      const { x, y, w, h } = site;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + 22);
      ctx.lineTo(x + 24, y + 22);
      ctx.lineTo(x + 41, y + 9);
      ctx.lineTo(x + 62, y + 22);
      ctx.lineTo(x + 84, y + 4);
      ctx.lineTo(x + 101, y + 19);
      ctx.moveTo(x + 101, y + 19);
      ctx.lineTo(x + w, y + 19);
      ctx.lineTo(x + w, y + h);
      ctx.moveTo(x, y + 22);
      ctx.lineTo(x + w, y + 22);
      for (let floor = y + 62; floor < y + h; floor += 40) {
        ctx.moveTo(x, floor);
        ctx.lineTo(x + w, floor);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(120, 138, 112, .42)";
      for (let post = x + 12; post < x + w; post += 24) {
        ctx.beginPath();
        ctx.moveTo(post, y + 22);
        ctx.lineTo(post, y + h);
        ctx.moveTo(post, y + 62);
        ctx.lineTo(post + 20, y + 22);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(56, 55, 47, .28)";
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(x + 9, y + h - 9);
      ctx.lineTo(x + w - 9, y + h - 9);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = "rgba(189, 91, 60, .46)";
    ctx.beginPath();
    ctx.moveTo(1178, 205);
    ctx.lineTo(1178, 130);
    ctx.lineTo(1080, 130);
    ctx.moveTo(1110, 130);
    ctx.lineTo(1080, 154);
    ctx.moveTo(1178, 130);
    ctx.lineTo(1198, 145);
    ctx.stroke();
    ctx.fillStyle = "rgba(189, 91, 60, .65)";
    ctx.font = "8px 'DM Mono', monospace";
    ctx.fillText("UNFINISHED / NO. 01", 1082, 120);
    ctx.restore();
  }

  function drawErasedBuilding() {
    if (selectedLevel !== 3) return;
    const { x, y, w, h, label } = erasedBuilding;
    ctx.save();
    ctx.fillStyle = "rgba(120, 138, 112, .035)";
    ctx.strokeStyle = "rgba(56, 55, 47, .38)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + 34);
    ctx.lineTo(x + 34, y + 22);
    ctx.lineTo(x + 62, y + 35);
    ctx.lineTo(x + 94, y + 12);
    ctx.lineTo(x + 120, y + 31);
    ctx.lineTo(x + w, y + 31);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (let floor = y + 73; floor < y + h; floor += 42) {
      ctx.beginPath();
      ctx.moveTo(x + 8, floor);
      ctx.lineTo(x + w - 8, floor);
      ctx.stroke();
      for (let windowX = x + 17; windowX < x + w - 15; windowX += 27) {
        ctx.strokeRect(windowX, floor + 9, 10, 17);
      }
    }
    ctx.fillStyle = colors.paper;
    ctx.fillRect(x + 116, y + 44, 34, h - 54);
    ctx.strokeStyle = "rgba(189, 91, 60, .58)";
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(x + 112, y + 44);
    ctx.lineTo(x + 112, y + h - 8);
    ctx.moveTo(x + 154, y + 44);
    ctx.lineTo(x + 154, y + h - 8);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = colors.orange;
    ctx.font = "8px 'DM Mono', monospace";
    ctx.fillText(label + " / E TO UNSEAL", x + 5, y + 15);
    ctx.restore();
  }

  function drawErasePuzzles() {
    if (!erasePuzzles.length) return;
    ctx.save();
    for (const puzzle of erasePuzzles) {
      ctx.globalAlpha = activeLayer === puzzle.layer ? 1 : .22;
      ctx.strokeStyle = puzzle.solved ? colors.sage : colors.orange;
      ctx.fillStyle = puzzle.solved ? colors.sage : colors.orange;
      ctx.lineWidth = 1;
      if (!puzzle.solved) ctx.setLineDash([3, 4]);
      ctx.strokeRect(puzzle.x, puzzle.y, puzzle.w, 20);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(puzzle.x + 5, puzzle.y + 5);
      ctx.lineTo(puzzle.x + 15, puzzle.y + 15);
      ctx.moveTo(puzzle.x + 15, puzzle.y + 5);
      ctx.lineTo(puzzle.x + 5, puzzle.y + 15);
      ctx.stroke();
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillText(
        puzzle.solved ? puzzle.label + " / OPEN" : puzzle.label + " / E · " + puzzle.layer.toUpperCase(),
        puzzle.x + 21,
        puzzle.y + 14
      );
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawFolderStreets() {
    if (selectedLevel !== 2) return;
    ctx.save();
    for (let i = 0; i < foldSections.length; i++) {
      const section = foldSections[i];
      ctx.strokeStyle = section.folded ? "rgba(189, 91, 60, .76)" : "rgba(120, 138, 112, .68)";
      ctx.fillStyle = section.folded ? colors.orange : colors.sage;
      ctx.lineWidth = 1.2;
      ctx.setLineDash(section.folded ? [] : [4, 5]);
      ctx.beginPath();
      ctx.moveTo(section.anchorX, 105);
      ctx.lineTo(section.anchorX, 493);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(section.anchorX - 36, 493);
      ctx.lineTo(section.anchorX - 14, 412);
      ctx.lineTo(section.anchorX + 18, 365);
      ctx.lineTo(section.anchorX - 14, 318);
      ctx.lineTo(section.anchorX + 18, 271);
      ctx.lineTo(section.anchorX - 10, 224);
      ctx.lineTo(section.anchorX, 180);
      ctx.stroke();
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillText(
        section.folded ? "STREET FOLDED" : `F / FOLD ${String(i + 1).padStart(2, "0")}`,
        section.anchorX + 12,
        150
      );
    }

    ctx.strokeStyle = "rgba(56, 55, 47, .24)";
    ctx.lineWidth = 1;
    for (let x = 70; x < level.width; x += 260) {
      ctx.beginPath();
      ctx.moveTo(x, 486);
      ctx.lineTo(x + 24, 486);
      ctx.moveTo(x + 38, 486);
      ctx.lineTo(x + 52, 486);
      ctx.stroke();
      ctx.fillStyle = "rgba(56, 55, 47, .52)";
      ctx.font = "7px 'DM Mono', monospace";
      ctx.fillText("PAPER AVE.", x, 476);
    }
    ctx.restore();
  }

  function drawRedrawPuzzles() {
    ctx.save();
    for (const puzzle of redrawPuzzles) {
      ctx.globalAlpha = activeLayer === "foreground" ? 1 : .24;
      ctx.strokeStyle = puzzle.solved ? colors.sage : colors.orange;
      ctx.fillStyle = puzzle.solved ? colors.sage : colors.orange;
      ctx.lineWidth = puzzle.solved ? 1.5 : 1;
      if (!puzzle.solved) ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(puzzle.x, puzzle.y + 6);
      ctx.lineTo(puzzle.x + puzzle.w, puzzle.y + 6);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillRect(puzzle.x - 4, puzzle.y, 8, 10);
      ctx.fillRect(puzzle.x + puzzle.w - 4, puzzle.y, 8, 10);
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillText(
        puzzle.solved ? puzzle.label + " / SEALED" : puzzle.label + " / Q TO DRAW",
        puzzle.x,
        puzzle.y - 8
      );
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawCheckpoints() {
    ctx.save();
    for (const checkpoint of checkpoints) {
      const active = checkpoint.activated;
      ctx.strokeStyle = active ? colors.orange : "rgba(56, 55, 47, .55)";
      ctx.fillStyle = active ? colors.orange : colors.sage;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(checkpoint.x, 493);
      ctx.lineTo(checkpoint.x, 427);
      ctx.lineTo(checkpoint.x + 17, 433);
      ctx.lineTo(checkpoint.x, 440);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(checkpoint.x, 493, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillText(active ? checkpoint.label + " / SAVED" : "CHECKPOINT / " + checkpoint.label, checkpoint.x + 8, 419);
    }
    ctx.restore();
  }

  function drawRotatingRoom() {
    const centerX = rotatingRoom.x + rotatingRoom.w / 2;
    const centerY = rotatingRoom.y + rotatingRoom.h / 2;
    ctx.save();
    ctx.globalAlpha = activeLayer === "construction" ? 1 : .22;
    ctx.translate(centerX, centerY);
    ctx.rotate(rotatingRoom.angle);
    ctx.translate(-centerX, -centerY);
    ctx.fillStyle = "rgba(120, 138, 112, .055)";
    ctx.strokeStyle = "rgba(56, 55, 47, .55)";
    ctx.lineWidth = 1.2;
    ctx.fillRect(rotatingRoom.x, rotatingRoom.y, rotatingRoom.w, rotatingRoom.h);
    ctx.strokeRect(rotatingRoom.x, rotatingRoom.y, rotatingRoom.w, rotatingRoom.h);
    ctx.strokeStyle = "rgba(56, 55, 47, .35)";
    ctx.strokeRect(rotatingRoom.x + 7, rotatingRoom.y + 7, rotatingRoom.w - 14, rotatingRoom.h - 14);
    ctx.beginPath();
    ctx.moveTo(rotatingRoom.x + 20, rotatingRoom.y + 42);
    ctx.lineTo(rotatingRoom.x + rotatingRoom.w - 20, rotatingRoom.y + 42);
    ctx.moveTo(rotatingRoom.x + 20, rotatingRoom.y + rotatingRoom.h - 18);
    ctx.lineTo(rotatingRoom.x + rotatingRoom.w - 20, rotatingRoom.y + rotatingRoom.h - 18);
    for (let x = rotatingRoom.x + 25; x < rotatingRoom.x + rotatingRoom.w - 20; x += 35) {
      ctx.rect(x, rotatingRoom.y + 55, 17, 24);
      ctx.moveTo(x + 8, rotatingRoom.y + 80);
      ctx.lineTo(x + 8, rotatingRoom.y + rotatingRoom.h - 25);
    }
    ctx.stroke();
    ctx.strokeStyle = colors.orange;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rotatingRoom.x + 35, rotatingRoom.y + rotatingRoom.h - 18);
    ctx.lineTo(rotatingRoom.x + 35, rotatingRoom.y + rotatingRoom.h - 88);
    ctx.quadraticCurveTo(rotatingRoom.x + 35, rotatingRoom.y + rotatingRoom.h - 100, rotatingRoom.x + 48, rotatingRoom.y + rotatingRoom.h - 100);
    ctx.lineTo(rotatingRoom.x + 78, rotatingRoom.y + rotatingRoom.h - 100);
    ctx.stroke();
    ctx.fillStyle = colors.inkSoft;
    ctx.font = "8px 'DM Mono', monospace";
    ctx.fillText(rotatingRoom.label, rotatingRoom.x + 16, rotatingRoom.y + 28);
    ctx.restore();
  }

  function drawRotationMarker() {
    ctx.save();
    ctx.strokeStyle = rotatingRoom.rotated ? colors.orange : colors.sage;
    ctx.fillStyle = rotatingRoom.rotated ? colors.orange : colors.sage;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(rotatingRoom.hingeX, 458, 12, -.65, Math.PI * 1.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rotatingRoom.hingeX + 8, 448);
    ctx.lineTo(rotatingRoom.hingeX + 13, 449);
    ctx.lineTo(rotatingRoom.hingeX + 10, 454);
    ctx.closePath();
    ctx.fill();
    ctx.font = "8px 'DM Mono', monospace";
    ctx.fillText(rotatingRoom.rotated ? "T / TURN BACK" : "T / ROTATE", rotatingRoom.hingeX + 17, 461);
    ctx.restore();
  }

  function drawFoldMarkers() {
    ctx.save();
    ctx.lineWidth = 1;
    for (const section of foldSections) {
      ctx.strokeStyle = section.folded ? "rgba(189, 91, 60, .72)" : "rgba(120, 138, 112, .62)";
      ctx.fillStyle = section.folded ? colors.orange : colors.sage;
      ctx.setLineDash(section.folded ? [] : [3, 5]);
      ctx.beginPath();
      ctx.moveTo(section.anchorX, 90);
      ctx.lineTo(section.anchorX, 493);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(section.anchorX, 458, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(section.anchorX - 11, 458);
      ctx.lineTo(section.anchorX + 11, 458);
      ctx.moveTo(section.anchorX, 447);
      ctx.lineTo(section.anchorX, 469);
      ctx.stroke();
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillText(section.folded ? "FOLDED" : "F / FOLD", section.anchorX + 13, 461);
    }
    ctx.restore();
  }

  function drawHiddenAreas() {
    if (activeLayer !== "hidden") return;
    for (const area of hiddenAreas) {
      if (!area.revealed) continue;
      ctx.save();
      ctx.strokeStyle = "rgba(120, 138, 112, .78)";
      ctx.fillStyle = "rgba(120, 138, 112, .07)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(area.x, area.y + area.h);
      ctx.lineTo(area.x, area.y + 24);
      ctx.quadraticCurveTo(area.x, area.y, area.x + area.w / 2, area.y);
      ctx.quadraticCurveTo(area.x + area.w, area.y, area.x + area.w, area.y + 24);
      ctx.lineTo(area.x + area.w, area.y + area.h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(56, 55, 47, .28)";
      ctx.beginPath();
      ctx.moveTo(area.x + 10, area.y + area.h - 12);
      ctx.lineTo(area.x + area.w - 10, area.y + area.h - 12);
      for (let x = area.x + 16; x < area.x + area.w - 8; x += 16) {
        ctx.moveTo(x, area.y + 35);
        ctx.lineTo(x, area.y + area.h - 14);
      }
      ctx.stroke();
      ctx.fillStyle = colors.sage;
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillText(selectedLevel === 3 ? "HIDDEN ARCHIVE" : "HIDDEN FOLIO", area.x + 10, area.y + area.h + 12);

      if (!area.collected) {
        const bob = reducedMotion ? 0 : Math.sin(sceneTime * 2.2 + area.glyphX) * 3;
        ctx.shadowColor = colors.orange;
        ctx.shadowBlur = 9;
        ctx.fillStyle = "rgba(189, 91, 60, .18)";
        ctx.beginPath();
        ctx.arc(area.glyphX, area.glyphY + bob, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = colors.orange;
        ctx.beginPath();
        ctx.arc(area.glyphX, area.glyphY + bob, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = colors.orange;
        ctx.font = "15px 'DM Serif Display', Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(area.symbol, area.glyphX, area.glyphY + bob);
        ctx.textAlign = "start";
        ctx.textBaseline = "alphabetic";
      }
      ctx.restore();
    }
  }

  function drawPlatforms() {
    for (const p of platforms) {
      if (p.erased) continue;
      ctx.globalAlpha = p.layer === "shared" || p.layer === activeLayer ? 1 : .2;
      ctx.fillStyle = p.custom ? "#e5d7ba" : p.base ? "#ded6c2" : colors.sageLight;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = p.custom ? colors.orange : p.base ? colors.sage : "#8e9c82";
      ctx.fillRect(p.x, p.y, p.w, 2);
      ctx.strokeStyle = p.custom ? colors.orange : "rgba(56, 55, 47, .72)";
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x + .5, p.y + .5, p.w - 1, p.h - 1);
      if (p.base) {
        ctx.fillStyle = "rgba(56, 55, 47, .07)";
        ctx.fillRect(p.x, p.y + 16, p.w, 34);
        ctx.strokeStyle = "rgba(56, 55, 47, .3)";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + 16); ctx.lineTo(p.x + p.w, p.y + 16);
        ctx.moveTo(p.x, p.y + 49); ctx.lineTo(p.x + p.w, p.y + 49);
        ctx.stroke();
        ctx.strokeStyle = "rgba(189, 91, 60, .46)";
        ctx.setLineDash([17, 24]);
        ctx.beginPath(); ctx.moveTo(p.x + 5, p.y + 33); ctx.lineTo(p.x + p.w - 5, p.y + 33); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(56, 55, 47, .55)";
        ctx.font = "7px 'DM Mono', monospace";
        for (let x = p.x + 34; x < p.x + p.w; x += 300) {
          ctx.fillText("ROAD / UNFINISHED", x, p.y + 46);
        }
      } else if (p.stair || p.custom) {
        ctx.fillStyle = "rgba(56, 55, 47, .14)";
        ctx.fillRect(p.x, p.y + p.h - 3, p.w, 3);
        ctx.strokeStyle = p.custom ? "rgba(189, 91, 60, .5)" : "rgba(56, 55, 47, .32)";
        ctx.beginPath();
        for (let x = p.x + 8; x < p.x + p.w; x += p.custom ? 18 : 12) {
          ctx.moveTo(x, p.y + 4); ctx.lineTo(x, p.y + p.h - 2);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(56, 55, 47, .2)";
      for (let x = p.x + 8; !p.base && !p.stair && !p.custom && x < p.x + p.w; x += 18) {
        ctx.beginPath(); ctx.moveTo(x, p.y + 6); ctx.lineTo(x + 7, p.y + 6); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawDraftPreview() {
    if (!draftMode || !draftStart || !draftCurrent) return;
    ctx.save();
    ctx.strokeStyle = colors.orange;
    ctx.fillStyle = colors.orange;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(draftStart.x, draftStart.y);
    ctx.lineTo(draftCurrent.x, draftCurrent.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(draftStart.x, draftStart.y, 4, 0, Math.PI * 2);
    ctx.arc(draftCurrent.x, draftCurrent.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHazards() {
    for (const h of hazards) {
      ctx.fillStyle = "rgba(189, 91, 60, .1)";
      ctx.fillRect(h.x, h.y, h.w, h.h);
      ctx.strokeStyle = "rgba(160, 72, 47, .85)";
      ctx.lineWidth = 1;
      for (let x = h.x; x < h.x + h.w; x += 13) {
        ctx.beginPath(); ctx.moveTo(x, h.y + h.h); ctx.lineTo(x + 6, h.y + 3); ctx.lineTo(x + 12, h.y + h.h); ctx.stroke();
      }
      ctx.fillStyle = colors.orange;
      ctx.fillRect(h.x, h.y + h.h - 2, h.w, 2);
    }
  }

  function drawGate() {
    const ready = isExitOpen();
    const pulse = reducedMotion ? .5 : (Math.sin(sceneTime * 3) + 1) / 2;
    ctx.save();
    ctx.translate(gate.x, gate.y);
    ctx.strokeStyle = ready ? `rgba(189, 91, 60, ${.65 + pulse * .3})` : "rgba(56, 55, 47, .54)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, gate.h); ctx.lineTo(0, 13); ctx.quadraticCurveTo(0, 0, gate.w / 2, 0);
    ctx.quadraticCurveTo(gate.w, 0, gate.w, 13); ctx.lineTo(gate.w, gate.h);
    ctx.stroke();
    ctx.strokeStyle = ready ? `rgba(189, 91, 60, ${.2 + pulse * .13})` : "rgba(56, 55, 47, .14)";
    ctx.fillStyle = ready ? "rgba(189, 91, 60, .08)" : "rgba(120, 138, 112, .09)";
    ctx.fillRect(4, 14, gate.w - 8, gate.h - 14);
    ctx.beginPath(); ctx.arc(gate.w / 2, 37, 7 + pulse * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gate.w / 2, 14); ctx.lineTo(gate.w / 2, gate.h - 6); ctx.stroke();
    ctx.fillStyle = ready ? colors.orange : colors.inkSoft;
    ctx.font = "8px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(ready ? "OPEN" : "LOCK", gate.w / 2, gate.h + 13);
    ctx.restore();
  }

  function drawGlyphs() {
    for (const glyph of glyphs) {
      if (glyph.collected) continue;
      const bob = reducedMotion ? 0 : Math.sin(sceneTime * 2.4 + glyph.x) * 4;
      const y = glyph.y + bob;
      const glow = .18 + (Math.sin(sceneTime * 3 + glyph.y) + 1) * .08;
      ctx.save();
      ctx.globalAlpha = glyph.layer === activeLayer ? 1 : .22;
      ctx.shadowColor = colors.orange;
      ctx.shadowBlur = 10;
      ctx.fillStyle = `rgba(189, 91, 60, ${glow})`;
      ctx.beginPath(); ctx.arc(glyph.x, y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = colors.orange;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(glyph.x, y, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = colors.ink;
      ctx.font = "15px 'Space Grotesk', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(glyph.symbol, glyph.x, y + .5);
      ctx.restore();
    }
  }

  function drawTraces() {
    for (const trace of traces) {
      ctx.fillStyle = `rgba(189, 91, 60, ${trace.life * 1.3})`;
      ctx.beginPath(); ctx.arc(trace.x, trace.y, 3 * trace.life, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawParticles() {
    for (const particle of particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      if (particle.kind === "draft") {
        ctx.strokeStyle = particle.color;
        ctx.lineWidth = particle.size > 3 ? 1 : .7;
        ctx.beginPath();
        ctx.moveTo(particle.x, particle.y);
        ctx.lineTo(particle.x + particle.size * 1.8, particle.y - particle.size * .55);
        ctx.stroke();
      } else {
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer() {
    const x = player.x + player.w / 2;
    const y = player.y + player.h / 2;
    const moving = Math.abs(player.vx) > 0;
    const step = moving && player.grounded && !reducedMotion ? Math.sin(sceneTime * 13) * 1.5 : 0;
    const bob = moving && player.grounded && !reducedMotion ? Math.abs(Math.sin(sceneTime * 13)) : 0;
    ctx.save();
    ctx.translate(x, y - bob);
    ctx.scale(player.facing, 1);
    if (rewinding) ctx.globalAlpha = .68;

    ctx.fillStyle = "rgba(56, 55, 47, .12)";
    ctx.beginPath();
    ctx.ellipse(0, 22, 14, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 1.2;
    ctx.fillStyle = colors.satchel;
    ctx.beginPath();
    ctx.moveTo(-9, -1); ctx.lineTo(-16, 1); ctx.lineTo(-17, 12);
    ctx.quadraticCurveTo(-13, 16, -7, 12); ctx.lineTo(-6, 2); ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(238, 226, 201, .8)";
    ctx.lineWidth = .8;
    ctx.beginPath(); ctx.moveTo(-15, 5); ctx.lineTo(-8, 5); ctx.stroke();
    ctx.fillStyle = colors.orange;
    ctx.fillRect(-13, 7, 2, 2);

    ctx.fillStyle = "#393a36";
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-7, 9); ctx.lineTo(-1, 10); ctx.lineTo(-2, 20 + step);
    ctx.lineTo(-8, 20 - step); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1, 10); ctx.lineTo(7, 9); ctx.lineTo(8, 20 - step);
    ctx.lineTo(2, 20 + step); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#302f2a";
    ctx.fillRect(-9, 19 - step, 8, 3);
    ctx.fillRect(1, 19 + step, 8, 3);

    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 1.2;
    ctx.fillStyle = colors.coat;
    ctx.beginPath();
    ctx.moveTo(-8, -12); ctx.quadraticCurveTo(-11, -11, -12, -6);
    ctx.lineTo(-14, 6); ctx.lineTo(-11, 9); ctx.lineTo(-10, 15);
    ctx.quadraticCurveTo(0, 18, 10, 15); ctx.lineTo(11, 8);
    ctx.lineTo(14, 5); ctx.lineTo(12, -6); ctx.quadraticCurveTo(11, -11, 8, -12);
    ctx.lineTo(5, -14); ctx.lineTo(-5, -14); ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(56, 55, 47, .45)";
    ctx.lineWidth = .8;
    ctx.beginPath();
    ctx.moveTo(-9, -10); ctx.lineTo(-12.5, 6); ctx.lineTo(-10.5, 15);
    ctx.moveTo(9, -10); ctx.lineTo(12.5, 5); ctx.lineTo(10.5, 14);
    ctx.moveTo(-8, -12); ctx.lineTo(-2, -8); ctx.lineTo(0, -11); ctx.lineTo(3, -8); ctx.lineTo(8, -12);
    ctx.stroke();

    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-7, -9); ctx.lineTo(7, 12); ctx.stroke();
    ctx.fillStyle = colors.coatLight;
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = .8;
    ctx.beginPath(); ctx.moveTo(-6, -12); ctx.lineTo(0, -7); ctx.lineTo(-2, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -12); ctx.lineTo(0, -7); ctx.lineTo(3, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = colors.ink;
    ctx.beginPath(); ctx.arc(1, 1, .8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3, 7, .8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = colors.inkSoft;
    ctx.lineWidth = .8;
    ctx.beginPath(); ctx.moveTo(-8, 5); ctx.quadraticCurveTo(-5, 4, -3, 6); ctx.lineTo(-4, 10); ctx.stroke();
    ctx.strokeStyle = colors.orange;
    ctx.beginPath(); ctx.moveTo(6, 4); ctx.quadraticCurveTo(8, 3, 10, 4); ctx.stroke();

    ctx.fillStyle = "#d9b99a";
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = .9;
    ctx.beginPath(); ctx.ellipse(0, -18, 5.2, 6.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#4a4038";
    ctx.beginPath();
    ctx.moveTo(-5, -19); ctx.quadraticCurveTo(-5, -25, 0, -24);
    ctx.quadraticCurveTo(5, -24, 5, -19); ctx.quadraticCurveTo(0, -21, -5, -19);
    ctx.fill();
    ctx.fillStyle = colors.ink;
    ctx.fillRect(1.7, -18, 1, 1);

    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(10, -3); ctx.lineTo(16, -24); ctx.stroke();
    ctx.strokeStyle = colors.coatLight;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(10, -3); ctx.lineTo(16, -24); ctx.stroke();
    ctx.strokeStyle = colors.orange;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(13.7, -15.8); ctx.lineTo(15, -20.2); ctx.stroke();
    ctx.fillStyle = colors.ink;
    ctx.beginPath(); ctx.moveTo(15, -20); ctx.lineTo(16, -24); ctx.lineTo(17, -20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#d9b99a";
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = .8;
    ctx.beginPath(); ctx.arc(10, -3, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = "rgba(56, 55, 47, .35)";
    ctx.lineWidth = .7;
    ctx.beginPath();
    ctx.moveTo(-12, -5); ctx.lineTo(-13, -3);
    ctx.moveTo(11, -8); ctx.lineTo(12, -6);
    ctx.moveTo(-3, 13); ctx.lineTo(-2, 14);
    ctx.stroke();
    ctx.restore();
  }

  function drawForegroundMarks() {
    ctx.save();
    ctx.strokeStyle = "rgba(56, 55, 47, .5)";
    ctx.lineWidth = 1;
    for (const [x, y, dirX, dirY] of [[17, 17, 1, 1], [983, 17, -1, 1], [17, 543, 1, -1], [983, 543, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(x + dirX * 13, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dirY * 13); ctx.stroke();
    }
    ctx.fillStyle = "rgba(56, 55, 47, .72)";
    ctx.font = "8px 'DM Mono', monospace";
    ctx.fillText("FIG. 01 — TEMPORAL PLATFORM", 25, 532);
    ctx.restore();
  }

  startButton.addEventListener("click", () => startLevel(nextPlayableLevel()));
  continueButton.addEventListener("click", continueGame);
  document.querySelector("#level-one").addEventListener("click", () => startLevel(1));
  document.querySelector("#level-two").addEventListener("click", () => startLevel(2));
  document.querySelector("#level-three").addEventListener("click", () => startLevel(3));
  document.querySelector("#next-level-button").addEventListener("click", () => {
    if (selectedLevel < 3) startLevel(selectedLevel + 1);
  });
  document.querySelector("#replay-level-button").addEventListener("click", () => startLevel(selectedLevel));
  document.querySelector("#sketchbook-button").addEventListener("click", () => showMenu("sketchbook"));
  sketchbookResumeButton.addEventListener("click", () => {
    if (won) return;
    if (elapsed <= 0) launchGame();
    else continueGame();
  });
  sketchbookChapterButtons.forEach(button => {
    button.addEventListener("click", () => {
      sketchbookLevel = Number(button.dataset.sketchLevel);
      renderSketchbook();
    });
  });
  sketchbookTabButtons.forEach(button => {
    button.addEventListener("click", () => {
      sketchbookTab = button.dataset.sketchTab;
      renderSketchbook();
    });
    button.addEventListener("keydown", event => {
      const currentIndex = sketchbookTabButtons.indexOf(button);
      let nextIndex = currentIndex;
      if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % sketchbookTabButtons.length;
      else if (event.key === "ArrowLeft") nextIndex = (currentIndex + sketchbookTabButtons.length - 1) % sketchbookTabButtons.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = sketchbookTabButtons.length - 1;
      else return;
      event.preventDefault();
      sketchbookTab = sketchbookTabButtons[nextIndex].dataset.sketchTab;
      renderSketchbook();
      sketchbookTabButtons[nextIndex].focus();
    });
  });
  document.querySelectorAll("[data-open-screen]").forEach(button => {
    button.addEventListener("click", () => showMenu(button.dataset.openScreen));
  });
  document.querySelectorAll("[data-back-home]").forEach(button => {
    button.addEventListener("click", () => showMenu("home"));
  });
  layerTabs.forEach(button => {
    button.addEventListener("click", () => setLayer(button.dataset.layer, true));
  });
  reducedMotionInput.addEventListener("change", () => {
    reducedMotion = reducedMotionInput.checked;
    savePlayerSettings();
    draw();
  });
  soundEnabledInput.addEventListener("change", () => {
    soundEnabled = soundEnabledInput.checked;
    soundVolumeInput.disabled = !soundEnabled;
    savePlayerSettings();
    if (soundEnabled) {
      startAtmosphericAudio();
    } else if (masterGain && audioContext) {
      masterGain.gain.setTargetAtTime(0, audioContext.currentTime, .08);
    }
  });
  soundVolumeInput.addEventListener("input", () => {
    soundVolume = Number(soundVolumeInput.value);
    soundVolumeValue.textContent = `${Math.round(soundVolume * 100)}%`;
    if (masterGain && audioContext) {
      masterGain.gain.setTargetAtTime(soundEnabled ? soundVolume : 0, audioContext.currentTime, .04);
    }
  });
  soundVolumeInput.addEventListener("change", savePlayerSettings);
  document.querySelector("#menu-button").addEventListener("click", () => showMenu("home"));
  document.querySelector("#restart-button").addEventListener("click", () => {
    startNewGame();
  });

  canvas.addEventListener("pointerdown", event => {
    if (!running) return;
    event.preventDefault();
    const point = pointerToWorld(event);
    if (eraseMode) {
      erasePlatformAt(point);
      return;
    }
    if (draftMode) {
      draftStart = point;
      draftCurrent = draftStart;
      canvas.setPointerCapture(event.pointerId);
    }
  });
  canvas.addEventListener("pointermove", event => {
    if (draftMode || eraseMode) draftCurrent = pointerToWorld(event);
  });
  canvas.addEventListener("pointerup", event => {
    if (!draftStart || !draftMode) return;
    const endPoint = pointerToWorld(event);
    const startPoint = draftStart;
    draftStart = null;
    draftCurrent = null;
    placeDraftPlatform(startPoint, endPoint);
  });
  canvas.addEventListener("pointercancel", () => {
    draftStart = null;
    draftCurrent = null;
  });
  canvas.addEventListener("contextmenu", event => {
    if (draftMode || eraseMode) event.preventDefault();
  });

  window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();
    if (key === "i") {
      if (currentScreen === "sketchbook") {
        if (sketchbookResumeButton.disabled) showMenu("home");
        else if (elapsed <= 0) launchGame();
        else continueGame();
      } else {
        showMenu("sketchbook");
      }
      return;
    }
    if (key === "escape") {
      if (running) showMenu("home");
      else if (currentScreen !== "home") showMenu("home");
      return;
    }
    if (key === "q" && running) {
      setDraftMode(!draftMode, true);
      return;
    }
    if (key === "e" && running) {
      setEraseMode(!eraseMode, true);
      return;
    }
    if (key === "1" || key === "2" || key === "3") {
      if (running) setLayer(["foreground", "construction", "hidden"][Number(key) - 1], true);
      return;
    }
    if (key === "f" && running) {
      foldNearestSection();
      return;
    }
    if (key === "t" && running) {
      rotateArchive();
      return;
    }
    if (running && ["arrowleft", "arrowright", "arrowup", " "].includes(key)) event.preventDefault();
    if (!running) return;
    if (key === "r" && running && !rewinding && charge > 0 && history.length > 1) {
      rewinding = true;
      showToast("TIME REVERSED");
    }
    if (!keys.has(key) && ["arrowup", "w", " "].includes(key)) player.jumpBuffer = .12;
    keys.add(key);
  });

  window.addEventListener("keyup", event => {
    const key = event.key.toLowerCase();
    keys.delete(key);
    if (key === "r") rewinding = false;
  });
  window.addEventListener("blur", () => { keys.clear(); rewinding = false; });
  window.addEventListener("pagehide", saveCurrentRun);

  progression = loadProgression();
  applyPlayerSettings();
  renderLevelCards();
  configureLevel(1);
  reset();
  if (progression.currentRun) restoreSavedRun(progression.currentRun);
  draw();
  showMenu("home");
  if (progressionNeedsMigration || savedRunRestoreFailed) saveProgression();
  if (progressionLoadFailed) showToast("SAVED PROGRESS COULD NOT LOAD · STARTING AT CHAPTER 01");
  else if (savedRunRestoreFailed) showToast("SAVED RUN COULD NOT LOAD · START A FRESH CHAPTER");
})();
