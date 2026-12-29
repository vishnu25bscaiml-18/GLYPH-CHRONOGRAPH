(() => {
  "use strict";

  const canvas = document.querySelector("#game");
  const ctx = canvas.getContext("2d");
  const startButton = document.querySelector("#start-button");
  const message = document.querySelector("#game-message");
  const statusLabel = document.querySelector("#status-label");
  const status = document.querySelector(".system-status");
  const timeReadout = document.querySelector("#time-readout");
  const glyphCount = document.querySelector("#glyph-count");
  const chargeBar = document.querySelector("#charge-bar");
  const chargeLabel = document.querySelector("#charge-label");
  const toast = document.querySelector("#toast");
  const coordX = document.querySelector("#coord-x");
  const coordY = document.querySelector("#coord-y");
  const glyphSlots = [...document.querySelectorAll(".glyph-slot")];

  const W = 1000;
  const H = 560;
  const fixedStep = 1 / 60;
  const maxFrameDelta = 0.1;
  const gravity = 1450;
  const platforms = [
    { x: 0, y: 493, w: 1000, h: 67, base: true },
    { x: 135, y: 415, w: 155, h: 15 },
    { x: 355, y: 339, w: 165, h: 15 },
    { x: 624, y: 263, w: 157, h: 15 },
    { x: 830, y: 399, w: 105, h: 15 }
  ];
  const hazards = [
    { x: 322, y: 477, w: 66, h: 16 },
    { x: 548, y: 477, w: 72, h: 16 },
    { x: 785, y: 477, w: 62, h: 16 }
  ];
  const glyphs = [
    { x: 220, y: 380, symbol: "◇", collected: false },
    { x: 438, y: 304, symbol: "⌁", collected: false },
    { x: 695, y: 228, symbol: "✳", collected: false }
  ];
  const gate = { x: 875, y: 330, w: 46, h: 69 };
  const keys = new Set();
  const history = [];
  const historySeconds = 3.2;
  const maxCharge = 3.2;
  const player = { x: 48, y: 453, w: 24, h: 36, vx: 0, vy: 0, grounded: false, facing: 1 };
  const stars = Array.from({ length: 76 }, (_, i) => ({
    x: (i * 173 + 31) % W,
    y: (i * 97 + 23) % 475,
    r: i % 9 === 0 ? 1.5 : .7,
    phase: i * .71
  }));
  const traces = [];
  let running = false;
  let won = false;
  let lastTime = 0;
  let accumulator = 0;
  let elapsed = 0;
  let charge = maxCharge;
  let rewinding = false;
  let toastTimer = 0;
  let sceneTime = 0;

  function reset() {
    player.x = 48;
    player.y = 453;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.facing = 1;
    glyphs.forEach(glyph => { glyph.collected = false; });
    history.length = 0;
    traces.length = 0;
    elapsed = 0;
    charge = maxCharge;
    won = false;
    running = false;
    rewinding = false;
    accumulator = 0;
    keys.clear();
    updateHud();
    statusLabel.textContent = "SYSTEM DORMANT";
    status.classList.remove("active");
    message.classList.remove("hidden");
    startButton.textContent = "BEGIN SEQUENCE";
    startButton.innerHTML = 'BEGIN SEQUENCE <span>↗</span>';
    hideToast();
  }

  function start() {
    if (won) reset();
    running = true;
    lastTime = performance.now();
    accumulator = 0;
    statusLabel.textContent = "CHRONOGRAPH ONLINE";
    status.classList.add("active");
    message.classList.add("hidden");
    requestAnimationFrame(loop);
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
    return { x: player.x, y: player.y, vx: player.vx, vy: player.vy, grounded: player.grounded, facing: player.facing };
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
      return;
    }

    charge = Math.min(maxCharge, charge + dt * .34);
    const left = keys.has("arrowleft") || keys.has("a");
    const right = keys.has("arrowright") || keys.has("d");
    const jump = keys.has("arrowup") || keys.has("w") || keys.has(" ");
    const speed = 248;
    player.vx = (right ? 1 : 0) - (left ? 1 : 0);
    player.vx *= speed;
    if (player.vx !== 0) player.facing = Math.sign(player.vx);
    if (jump && player.grounded) {
      player.vy = -570;
      player.grounded = false;
    }
    player.vy += gravity * dt;
    const previousBottom = player.y + player.h;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.x = Math.max(9, Math.min(W - player.w - 9, player.x));
    player.grounded = false;

    for (const platform of platforms) {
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
        player.x = 48;
        player.y = 453;
        player.vx = 0;
        player.vy = 0;
        showToast("SIGNAL LOST · RECONSTRUCTING");
        break;
      }
    }

    for (const glyph of glyphs) {
      if (!glyph.collected && Math.hypot(player.x + player.w / 2 - glyph.x, player.y + player.h / 2 - glyph.y) < 31) {
        glyph.collected = true;
        showToast("GLYPH RECOVERED · " + glyph.symbol);
      }
    }
    if (glyphs.every(glyph => glyph.collected) &&
      rectsOverlap(player.x, player.y, player.w, player.h, gate.x, gate.y, gate.w, gate.h)) {
      win();
    }

    if (player.y > H + 50) {
      player.x = 48;
      player.y = 453;
      player.vx = 0;
      player.vy = 0;
    }

    if (!rewinding) {
      history.push(snapshot());
      const maxFrames = Math.ceil(historySeconds * 60);
      if (history.length > maxFrames) history.shift();
    }
    for (let i = traces.length - 1; i >= 0; i--) {
      traces[i].life -= dt;
      if (traces[i].life <= 0) traces.splice(i, 1);
    }
  }

  function win() {
    won = true;
    running = false;
    statusLabel.textContent = "SEQUENCE COMPLETE";
    showToast("BLUEPRINT RESTORED");
    message.querySelector(".message-kicker").textContent = "ALL SYSTEMS RECONNECTED";
    message.querySelector("h2").innerHTML = "The lines<br><em>remember.</em>";
    message.querySelector("p").textContent = "Every glyph is back in place. The unfinished world can finally hold its shape.";
    startButton.innerHTML = 'RUN IT AGAIN <span>↻</span>';
    message.classList.remove("hidden");
  }

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function updateHud() {
    const seconds = Math.floor(elapsed);
    timeReadout.textContent = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
    const found = glyphs.filter(glyph => glyph.collected).length;
    glyphCount.textContent = found;
    glyphSlots.forEach((slot, index) => slot.classList.toggle("collected", glyphs[index].collected));
    const percent = Math.round(charge / maxCharge * 100);
    chargeBar.style.width = percent + "%";
    chargeBar.style.background = percent < 25 ? "#f08c76" : "";
    chargeLabel.textContent = percent + "%";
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

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#0b2029");
    sky.addColorStop(1, "#0a1921");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    drawBlueprintGrid();
    drawStars();
    drawBlueprintBackdrop();
    drawPlatforms();
    drawHazards();
    drawGate();
    drawGlyphs();
    drawTraces();
    drawPlayer();
    drawForegroundMarks();
  }

  function drawBlueprintGrid() {
    ctx.save();
    ctx.lineWidth = 1;
    for (let x = 20; x < W; x += 40) {
      ctx.strokeStyle = x % 200 === 20 ? "rgba(110, 201, 198, .105)" : "rgba(110, 201, 198, .045)";
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 13; y < H; y += 40) {
      ctx.strokeStyle = y % 200 === 13 ? "rgba(110, 201, 198, .105)" : "rgba(110, 201, 198, .045)";
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();
  }

  function drawStars() {
    for (const star of stars) {
      const alpha = .2 + (Math.sin(sceneTime * .9 + star.phase) + 1) * .22;
      ctx.fillStyle = `rgba(150, 232, 213, ${alpha})`;
      ctx.fillRect(star.x, star.y, star.r, star.r);
    }
  }

  function drawBlueprintBackdrop() {
    ctx.save();
    ctx.strokeStyle = "rgba(104, 221, 207, .13)";
    ctx.lineWidth = 1;
    const towers = [
      [67, 340, 90, 153], [302, 196, 74, 297], [542, 269, 88, 224],
      [810, 166, 105, 327], [918, 328, 47, 165]
    ];
    for (const [x, y, w, h] of towers) {
      ctx.strokeRect(x, y, w, h);
      ctx.beginPath();
      ctx.moveTo(x, y + 22); ctx.lineTo(x + w, y + 22);
      for (let px = x + 12; px < x + w; px += 20) {
        ctx.moveTo(px, y + 32); ctx.lineTo(px, y + h - 8);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(104, 221, 207, .07)";
      ctx.beginPath(); ctx.moveTo(x - 20, y + h); ctx.lineTo(x + w + 20, y + h); ctx.stroke();
      ctx.strokeStyle = "rgba(104, 221, 207, .13)";
    }
    ctx.strokeStyle = "rgba(104, 221, 207, .2)";
    ctx.setLineDash([2, 8]);
    ctx.beginPath(); ctx.moveTo(0, 360); ctx.lineTo(1000, 360); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(130, 194, 187, .5)";
    ctx.font = "8px 'DM Mono', monospace";
    ctx.fillText("ELEVATION  /  -07.04", 26, 30);
    ctx.fillText("CHRONO-FIELD  /  ACTIVE", 831, 30);
    ctx.restore();
  }

  function drawPlatforms() {
    for (const p of platforms) {
      ctx.fillStyle = p.base ? "#102a32" : "#16373d";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = p.base ? "#4ab9ac" : "#66e4d1";
      ctx.fillRect(p.x, p.y, p.w, 2);
      ctx.strokeStyle = "rgba(122, 224, 206, .24)";
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x + .5, p.y + .5, p.w - 1, p.h - 1);
      ctx.strokeStyle = "rgba(140, 223, 207, .08)";
      for (let x = p.x + 8; x < p.x + p.w; x += 18) {
        ctx.beginPath(); ctx.moveTo(x, p.y + 6); ctx.lineTo(x + 7, p.y + 6); ctx.stroke();
      }
    }
  }

  function drawHazards() {
    for (const h of hazards) {
      ctx.fillStyle = "rgba(239, 117, 105, .13)";
      ctx.fillRect(h.x, h.y, h.w, h.h);
      ctx.strokeStyle = "rgba(243, 137, 120, .73)";
      ctx.lineWidth = 1;
      for (let x = h.x; x < h.x + h.w; x += 13) {
        ctx.beginPath(); ctx.moveTo(x, h.y + h.h); ctx.lineTo(x + 6, h.y + 3); ctx.lineTo(x + 12, h.y + h.h); ctx.stroke();
      }
      ctx.fillStyle = "#f08c76";
      ctx.fillRect(h.x, h.y + h.h - 2, h.w, 2);
    }
  }

  function drawGate() {
    const ready = glyphs.every(glyph => glyph.collected);
    const pulse = (Math.sin(sceneTime * 3) + 1) / 2;
    ctx.save();
    ctx.translate(gate.x, gate.y);
    ctx.strokeStyle = ready ? `rgba(211, 242, 122, ${.55 + pulse * .4})` : "rgba(104, 221, 207, .4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, gate.h); ctx.lineTo(0, 13); ctx.quadraticCurveTo(0, 0, gate.w / 2, 0);
    ctx.quadraticCurveTo(gate.w, 0, gate.w, 13); ctx.lineTo(gate.w, gate.h);
    ctx.stroke();
    ctx.strokeStyle = ready ? `rgba(211, 242, 122, ${.13 + pulse * .1})` : "rgba(104, 221, 207, .06)";
    ctx.fillStyle = ready ? "rgba(211, 242, 122, .09)" : "rgba(104, 221, 207, .035)";
    ctx.fillRect(4, 14, gate.w - 8, gate.h - 14);
    ctx.beginPath(); ctx.arc(gate.w / 2, 37, 7 + pulse * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gate.w / 2, 14); ctx.lineTo(gate.w / 2, gate.h - 6); ctx.stroke();
    ctx.fillStyle = ready ? "#d3f27a" : "#658f8c";
    ctx.font = "8px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(ready ? "OPEN" : "LOCK", gate.w / 2, gate.h + 13);
    ctx.restore();
  }

  function drawGlyphs() {
    for (const glyph of glyphs) {
      if (glyph.collected) continue;
      const bob = Math.sin(sceneTime * 2.4 + glyph.x) * 4;
      const y = glyph.y + bob;
      const glow = .18 + (Math.sin(sceneTime * 3 + glyph.y) + 1) * .08;
      ctx.save();
      ctx.shadowColor = "#d3f27a";
      ctx.shadowBlur = 18;
      ctx.fillStyle = `rgba(211, 242, 122, ${glow})`;
      ctx.beginPath(); ctx.arc(glyph.x, y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#d3f27a";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(glyph.x, y, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#e9f8b5";
      ctx.font = "15px 'Space Grotesk', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(glyph.symbol, glyph.x, y + .5);
      ctx.restore();
    }
  }

  function drawTraces() {
    for (const trace of traces) {
      ctx.fillStyle = `rgba(102, 228, 209, ${trace.life * 1.5})`;
      ctx.beginPath(); ctx.arc(trace.x, trace.y, 3 * trace.life, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawPlayer() {
    const x = player.x + player.w / 2;
    const y = player.y + player.h / 2;
    const moving = Math.abs(player.vx) > 0;
    const step = moving && player.grounded ? Math.sin(sceneTime * 13) * 2 : 0;
    ctx.save();
    ctx.translate(x, y);
    if (rewinding) ctx.globalAlpha = .68;
    ctx.shadowColor = rewinding ? "#66e4d1" : "#a8f3dc";
    ctx.shadowBlur = 17;
    ctx.fillStyle = "#d6f4df";
    ctx.fillRect(-8, -12, 16, 24);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#14363a";
    ctx.fillRect(-4, -7, 8, 5);
    ctx.fillStyle = "#66e4d1";
    ctx.fillRect(player.facing * 1, -6, 3, 3);
    ctx.fillStyle = "#b0e6d5";
    ctx.fillRect(-7, 11, 5, 7 + step);
    ctx.fillRect(2, 11, 5, 7 - step);
    ctx.strokeStyle = "rgba(170, 241, 220, .8)";
    ctx.lineWidth = 1;
    ctx.strokeRect(-11, -16, 22, 35);
    ctx.restore();
  }

  function drawForegroundMarks() {
    ctx.save();
    ctx.strokeStyle = "rgba(145, 210, 199, .35)";
    ctx.lineWidth = 1;
    for (const [x, y, dirX, dirY] of [[17, 17, 1, 1], [983, 17, -1, 1], [17, 543, 1, -1], [983, 543, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(x + dirX * 13, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dirY * 13); ctx.stroke();
    }
    ctx.fillStyle = "rgba(139, 195, 190, .55)";
    ctx.font = "8px 'DM Mono', monospace";
    ctx.fillText("FIG. 07 — TEMPORAL PLATFORM", 25, 532);
    ctx.restore();
  }

  startButton.addEventListener("click", start);
  document.querySelector("#restart-button").addEventListener("click", () => {
    reset();
    start();
  });

  window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", "arrowup", " "].includes(key)) event.preventDefault();
    if (key === "r" && running && !rewinding && charge > 0 && history.length > 1) {
      rewinding = true;
      showToast("TIME REVERSED");
    }
    keys.add(key);
    if (!running && key === "enter") start();
  });

  window.addEventListener("keyup", event => {
    const key = event.key.toLowerCase();
    keys.delete(key);
    if (key === "r") rewinding = false;
  });
  window.addEventListener("blur", () => { keys.clear(); rewinding = false; });

  reset();
  draw();
})();
