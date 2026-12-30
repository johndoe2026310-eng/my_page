/**
 * 25510206030245 · 郑耿胜的云端小站
 * 「云端漫游：数据包守护者 (Cloud Packet Catcher)」+ 云计算 & Web 前端趣味快问快答
 * 纯原生 HTML5 Canvas + Vanilla JS，100% 离线可用，零外部依赖
 */
(function () {
  "use strict";

  var BEST_KEY = "zgs-cloudgame-best";

  /* =========================================================
     第一部分：HTML5 Canvas 云端漫游小游戏
     ========================================================= */
  function initCloudGame() {
    var canvas = document.getElementById("cloudGameCanvas");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");

    var LOGICAL_W = 760;
    var LOGICAL_H = 440;

    /* HUD 元素 */
    var scoreEl = document.getElementById("hud-score");
    var bestEl = document.getElementById("hud-best");
    var comboEl = document.getElementById("hud-combo");
    var livesEl = document.getElementById("hud-lives");
    var shieldEl = document.getElementById("hud-shield");
    var rankEl = document.getElementById("hud-rank");

    /* 控制按钮 */
    var startBtn = document.getElementById("game-start-btn");
    var pauseBtn = document.getElementById("game-pause-btn");
    var restartBtn = document.getElementById("game-restart-btn");
    var sfxBtn = document.getElementById("game-sfx-btn");
    var diffBtns = document.querySelectorAll("[data-diff]");

    /* 难度配置 */
    var DIFFS = {
      easy: {
        label: "休闲漫游",
        spawnBase: 1.02,
        spawnMin: 0.48,
        speedScale: 0.82,
        bugChance: 0.18,
        scoreMult: 1.0
      },
      normal: {
        label: "标准实训",
        spawnBase: 0.82,
        spawnMin: 0.36,
        speedScale: 1.0,
        bugChance: 0.25,
        scoreMult: 1.0
      },
      storm: {
        label: "高并发风暴",
        spawnBase: 0.62,
        spawnMin: 0.26,
        speedScale: 1.26,
        bugChance: 0.33,
        scoreMult: 1.2
      }
    };

    /* 掉落物定义 */
    var ITEM_DEFS = {
      cloud: {
        name: "云节点",
        icon: "☁️",
        tag: "NODE",
        points: 10,
        radius: 21,
        speedMin: 118,
        speedMax: 165,
        colorLight: "#3b82f6",
        colorDark: "#60a5fa",
        bgLight: "rgba(239, 246, 255, 0.96)",
        bgDark: "rgba(30, 58, 138, 0.92)"
      },
      linux: {
        name: "Linux 内核",
        icon: "🐧",
        tag: "LINUX",
        points: 15,
        radius: 22,
        speedMin: 138,
        speedMax: 188,
        colorLight: "#f59e0b",
        colorDark: "#fbbf24",
        bgLight: "rgba(255, 251, 235, 0.96)",
        bgDark: "rgba(120, 53, 15, 0.92)"
      },
      docker: {
        name: "Docker 容器",
        icon: "🐳",
        tag: "MAGNET",
        points: 25,
        radius: 24,
        speedMin: 152,
        speedMax: 205,
        colorLight: "#06b6d4",
        colorDark: "#22d3ee",
        bgLight: "rgba(236, 254, 255, 0.96)",
        bgDark: "rgba(22, 78, 99, 0.94)"
      },
      shield: {
        name: "星光护盾",
        icon: "✨",
        tag: "SHIELD",
        points: 0,
        radius: 22,
        speedMin: 128,
        speedMax: 174,
        colorLight: "#8b5cf6",
        colorDark: "#c084fc",
        bgLight: "rgba(245, 243, 255, 0.96)",
        bgDark: "rgba(76, 29, 149, 0.92)"
      },
      bug: {
        name: "404 Bug / DDoS",
        icon: "🐛",
        tag: "404",
        points: 0,
        radius: 23,
        speedMin: 145,
        speedMax: 215,
        colorLight: "#ef4444",
        colorDark: "#fb7185",
        bgLight: "rgba(254, 242, 242, 0.97)",
        bgDark: "rgba(136, 19, 55, 0.94)"
      }
    };

    /* 读取最高分 */
    function loadBest() {
      try {
        var v = parseInt(localStorage.getItem(BEST_KEY) || "0", 10);
        return isNaN(v) || v < 0 ? 0 : v;
      } catch (e) {
        return 0;
      }
    }

    function saveBest(val) {
      try {
        localStorage.setItem(BEST_KEY, String(val));
      } catch (e) { /* ignore */ }
    }

    function getRank(score) {
      if (score >= 800) return "云端架构师";
      if (score >= 400) return "容器达人";
      if (score >= 150) return "Linux 熟手";
      return "大一萌新";
    }

    /* 轻量 Web Audio 合成音效（完全离线，默认开启但可一键静音） */
    var sfxEnabled = true;
    var audioCtx = null;

    function playTone(freq, duration, type, gainVal, slideTo) {
      if (!sfxEnabled) return;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") {
          audioCtx.resume().catch(function () {});
        }
        var now = audioCtx.currentTime;
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = type || "sine";
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) {
          osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
        }
        gain.gain.setValueAtTime(gainVal || 0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch (e) { /* ignore audio failure */ }
    }

    function playCatchSound(kind) {
      if (kind === "docker") {
        playTone(587.3, 0.14, "triangle", 0.07, 880);
        setTimeout(function () { playTone(880, 0.18, "sine", 0.06, 1174.6); }, 70);
      } else if (kind === "shield") {
        playTone(523.2, 0.16, "sine", 0.065, 1046.5);
      } else if (kind === "linux") {
        playTone(523.2, 0.11, "triangle", 0.055, 659.2);
      } else {
        playTone(440, 0.1, "sine", 0.05, 587.3);
      }
    }

    function playHitSound(absorbed) {
      if (absorbed) {
        playTone(660, 0.18, "triangle", 0.06, 330);
      } else {
        playTone(210, 0.24, "sawtooth", 0.055, 90);
      }
    }

    /* 游戏核心状态 */
    var state = {
      mode: "idle", // idle | playing | paused | gameover
      diff: "normal",
      score: 0,
      best: loadBest(),
      isNewRecord: false,
      streak: 0,
      maxStreak: 0,
      caughtCount: 0,
      combo: 1,
      lives: 3,
      maxLives: 3,
      shield: 0,
      maxShield: 2,
      magnetTimer: 0,
      invulnTimer: 0,
      shakeTimer: 0,
      elapsed: 0,
      spawnTimer: 0.4,
      animTime: 0
    };

    var player = {
      x: LOGICAL_W / 2,
      y: LOGICAL_H - 52,
      targetX: LOGICAL_W / 2,
      vx: 0,
      width: 84,
      height: 30,
      tilt: 0,
      usingPointer: false
    };

    var keys = { left: false, right: false };
    var items = [];
    var particles = [];
    var popups = [];
    var trailPoints = [];

    /* 视差云朵 & 星空粒子 */
    var clouds = [];
    var stars = [];
    var shootingStar = null;

    function initScenery() {
      clouds = [];
      for (var i = 0; i < 9; i++) {
        clouds.push({
          x: (i / 9) * (LOGICAL_W + 220) - 110,
          y: 42 + (i % 4) * 58 + Math.random() * 24,
          scale: 0.62 + Math.random() * 0.68,
          speed: 8 + Math.random() * 14,
          alpha: 0.35 + Math.random() * 0.35
        });
      }
      stars = [];
      for (var j = 0; j < 46; j++) {
        stars.push({
          x: Math.random() * LOGICAL_W,
          y: Math.random() * (LOGICAL_H * 0.72),
          r: 0.8 + Math.random() * 1.7,
          phase: Math.random() * Math.PI * 2,
          speed: 1.2 + Math.random() * 2.4
        });
      }
    }

    initScenery();

    /* 高清高 DPI 画布适配 */
    function resizeCanvas() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(LOGICAL_W * dpr);
      canvas.height = Math.round(LOGICAL_H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    /* 读取当前主题色相 & 深浅色模式 */
    function getThemeInfo() {
      var root = document.documentElement;
      var isDark = root.classList.contains("dark");
      var rawHue = getComputedStyle(root).getPropertyValue("--hue").trim();
      var hue = parseFloat(rawHue);
      if (isNaN(hue)) hue = 250;
      return { isDark: isDark, hue: hue };
    }

    /* 同步 HUD DOM */
    function syncHud() {
      if (scoreEl) scoreEl.textContent = String(state.score);
      if (bestEl) bestEl.textContent = String(state.best);
      if (comboEl) {
        comboEl.textContent = "x" + state.combo + (state.magnetTimer > 0 ? " ⚡" : "");
      }
      if (livesEl) {
        var hearts = "";
        for (var i = 0; i < state.maxLives; i++) {
          hearts += i < state.lives ? "♥" : "♡";
        }
        livesEl.textContent = hearts;
      }
      if (shieldEl) {
        shieldEl.textContent = state.shield > 0 ? "🛡️ ×" + state.shield : "无";
      }
      if (rankEl) {
        rankEl.textContent = getRank(state.score);
      }
      if (startBtn) {
        if (state.mode === "playing") {
          startBtn.textContent = "游戏进行中...";
          startBtn.disabled = true;
        } else if (state.mode === "paused") {
          startBtn.textContent = "继续游戏";
          startBtn.disabled = false;
        } else if (state.mode === "gameover") {
          startBtn.textContent = "再来一局 ✦";
          startBtn.disabled = false;
        } else {
          startBtn.textContent = "开始漫游 ▶";
          startBtn.disabled = false;
        }
      }
      if (pauseBtn) {
        pauseBtn.disabled = state.mode === "idle" || state.mode === "gameover";
        pauseBtn.textContent = state.mode === "paused" ? "恢复 (Space)" : "暂停 (Space)";
      }
    }

    /* 重置一局新游戏 */
    function startGame() {
      state.mode = "playing";
      state.score = 0;
      state.isNewRecord = false;
      state.streak = 0;
      state.maxStreak = 0;
      state.caughtCount = 0;
      state.combo = 1;
      state.lives = state.maxLives;
      state.shield = 0;
      state.magnetTimer = 0;
      state.invulnTimer = 0;
      state.shakeTimer = 0;
      state.elapsed = 0;
      state.spawnTimer = 0.25;

      player.x = LOGICAL_W / 2;
      player.targetX = LOGICAL_W / 2;
      player.vx = 0;
      player.tilt = 0;
      player.usingPointer = false;

      items = [];
      particles = [];
      popups = [];
      trailPoints = [];

      playTone(440, 0.12, "triangle", 0.05, 660);
      syncHud();
    }

    function togglePause() {
      if (state.mode === "playing") {
        state.mode = "paused";
        syncHud();
      } else if (state.mode === "paused") {
        state.mode = "playing";
        syncHud();
      } else if (state.mode === "idle" || state.mode === "gameover") {
        startGame();
      }
    }

    function setDifficulty(diffKey) {
      if (!DIFFS[diffKey]) return;
      state.diff = diffKey;
      diffBtns.forEach(function (btn) {
        var active = btn.getAttribute("data-diff") === diffKey;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      if (state.mode === "playing" || state.mode === "paused") {
        spawnPopup(player.x, player.y - 36, "已切换：" + DIFFS[diffKey].label, "#38bdf8");
      }
    }

    /* 粒子与漂浮文字 */
    function spawnBurst(x, y, color, count) {
      for (var i = 0; i < (count || 14); i++) {
        var angle = (Math.PI * 2 * i) / (count || 14) + (Math.random() - 0.5) * 0.45;
        var spd = 55 + Math.random() * 145;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 20,
          r: 2.2 + Math.random() * 3.4,
          color: color,
          life: 0.42 + Math.random() * 0.32,
          maxLife: 0.74,
          star: i % 3 === 0
        });
      }
    }

    function spawnPopup(x, y, text, color) {
      popups.push({
        x: Math.max(66, Math.min(LOGICAL_W - 66, x)),
        y: y,
        text: text,
        color: color || "#ffffff",
        life: 0.95,
        maxLife: 0.95
      });
    }

    /* 生成掉落物品 */
    function spawnItem() {
      var cfg = DIFFS[state.diff];
      var r = Math.random();
      var bugProb = Math.min(0.42, cfg.bugChance + state.elapsed * 0.0012);
      var kind;
      if (r < bugProb) {
        kind = "bug";
      } else {
        var goodR = Math.random();
        if (goodR < 0.09) {
          kind = "shield";
        } else if (goodR < 0.24) {
          kind = "docker";
        } else if (goodR < 0.56) {
          kind = "linux";
        } else {
          kind = "cloud";
        }
      }

      var def = ITEM_DEFS[kind];
      var speedRamp = 1 + Math.min(0.68, state.elapsed * 0.0075);
      var vy = (def.speedMin + Math.random() * (def.speedMax - def.speedMin)) * cfg.speedScale * speedRamp;

      items.push({
        kind: kind,
        x: 42 + Math.random() * (LOGICAL_W - 84),
        y: -def.radius - 10,
        vx: (Math.random() - 0.5) * (kind === "bug" ? 34 : 18),
        vy: vy,
        radius: def.radius,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: kind === "bug" ? 18 : 10,
        rot: 0
      });
    }

    /* 更新游戏物理与逻辑 */
    function update(dt) {
      state.animTime += dt;

      /* 背景云朵始终温柔漂浮 */
      for (var c = 0; c < clouds.length; c++) {
        var cl = clouds[c];
        cl.x += cl.speed * dt;
        if (cl.x - 130 * cl.scale > LOGICAL_W) {
          cl.x = -130 * cl.scale;
          cl.y = 36 + Math.random() * 210;
        }
      }

      /* 偶尔出现流星（深色模式格外浪漫） */
      if (!shootingStar && Math.random() < dt * 0.14) {
        shootingStar = {
          x: 120 + Math.random() * (LOGICAL_W - 160),
          y: 20 + Math.random() * 90,
          vx: -260 - Math.random() * 140,
          vy: 95 + Math.random() * 65,
          life: 0.7
        };
      }
      if (shootingStar) {
        shootingStar.x += shootingStar.vx * dt;
        shootingStar.y += shootingStar.vy * dt;
        shootingStar.life -= dt;
        if (shootingStar.life <= 0) shootingStar = null;
      }

      /* 更新粒子 & 漂浮文字 */
      for (var p = particles.length - 1; p >= 0; p--) {
        var pt = particles[p];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 210 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(p, 1);
      }

      for (var f = popups.length - 1; f >= 0; f--) {
        var pop = popups[f];
        pop.y -= 44 * dt;
        pop.life -= dt;
        if (pop.life <= 0) popups.splice(f, 1);
      }

      if (state.mode !== "playing") return;

      state.elapsed += dt;
      if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - dt);
      if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
      if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);

      /* 飞船控制：键盘优先接管，指针平滑追踪 */
      var moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      var prevX = player.x;
      if (moveDir !== 0) {
        player.usingPointer = false;
        player.vx = moveDir * 490;
        player.x += player.vx * dt;
        player.targetX = player.x;
      } else if (player.usingPointer) {
        var dx = player.targetX - player.x;
        player.x += dx * Math.min(1, dt * 18);
      } else {
        player.vx *= Math.pow(0.05, dt);
        player.x += player.vx * dt;
      }

      var halfW = player.width / 2 + 8;
      if (player.x < halfW) player.x = halfW;
      if (player.x > LOGICAL_W - halfW) player.x = LOGICAL_W - halfW;

      var instVx = (player.x - prevX) / Math.max(dt, 0.001);
      var targetTilt = Math.max(-0.22, Math.min(0.22, instVx * 0.00045));
      player.tilt += (targetTilt - player.tilt) * Math.min(1, dt * 12);

      /* 尾焰轨迹 */
      trailPoints.push({ x: player.x, y: player.y + 11, life: 0.28 });
      for (var t = trailPoints.length - 1; t >= 0; t--) {
        trailPoints[t].y += 28 * dt;
        trailPoints[t].life -= dt;
        if (trailPoints[t].life <= 0) trailPoints.splice(t, 1);
      }

      /* 定时生成物品 */
      var cfg = DIFFS[state.diff];
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnItem();
        var interval = Math.max(cfg.spawnMin, cfg.spawnBase - state.elapsed * 0.0085);
        state.spawnTimer = interval * (0.82 + Math.random() * 0.36);
      }

      /* 更新所有掉落物 & 碰撞检测 */
      var hudDirty = false;
      for (var i = items.length - 1; i >= 0; i--) {
        var it = items[i];
        it.wobblePhase += dt * 2.8;
        it.x += (it.vx + Math.sin(it.wobblePhase) * it.wobbleAmp) * dt;
        it.y += it.vy * dt;

        if (it.x < it.radius + 10) {
          it.x = it.radius + 10;
          it.vx = Math.abs(it.vx);
        } else if (it.x > LOGICAL_W - it.radius - 10) {
          it.x = LOGICAL_W - it.radius - 10;
          it.vx = -Math.abs(it.vx);
        }

        /* Docker 磁吸光环：吸引附近的正向数据包 */
        if (state.magnetTimer > 0 && it.kind !== "bug") {
          var mdx = player.x - it.x;
          var mdy = player.y - it.y;
          var mdist = Math.hypot(mdx, mdy);
          if (mdist < 210 && mdist > 1) {
            var pull = (1 - mdist / 210) * 340;
            it.x += (mdx / mdist) * pull * dt;
            it.y += (mdy / mdist) * pull * 0.55 * dt;
          }
        }

        /* 与 Cloud Pod 碰撞判定 */
        var hitDx = it.x - player.x;
        var hitDy = it.y - player.y;
        var rx = player.width * 0.52 + it.radius * 0.72;
        var ry = player.height * 0.65 + it.radius * 0.72;
        var collided = (hitDx * hitDx) / (rx * rx) + (hitDy * hitDy) / (ry * ry) <= 1;

        if (collided) {
          handleCatch(it);
          items.splice(i, 1);
          hudDirty = true;
          continue;
        }

        /* 掉出底部 */
        if (it.y - it.radius > LOGICAL_H + 16) {
          if (it.kind !== "bug" && it.kind !== "shield" && state.streak > 0) {
            state.streak = 0;
            state.combo = state.magnetTimer > 0 ? 2 : 1;
            hudDirty = true;
          }
          items.splice(i, 1);
        }
      }

      if (hudDirty || state.magnetTimer > 0) {
        syncHud();
      }
    }

    function computeCombo() {
      var base = 1 + Math.min(4, Math.floor(state.streak / 4));
      if (state.magnetTimer > 0) base = Math.min(5, base + 1);
      return base;
    }

    function handleCatch(it) {
      var def = ITEM_DEFS[it.kind];
      var cfg = DIFFS[state.diff];

      if (it.kind === "bug") {
        if (state.invulnTimer > 0) return;
        if (state.shield > 0) {
          state.shield -= 1;
          state.invulnTimer = 0.65;
          playHitSound(true);
          spawnBurst(it.x, it.y, "#a78bfa", 18);
          spawnPopup(player.x, player.y - 34, "SHIELD BLOCKED!", "#c084fc");
        } else {
          state.lives -= 1;
          state.streak = 0;
          state.combo = 1;
          state.invulnTimer = 0.9;
          state.shakeTimer = 0.28;
          playHitSound(false);
          spawnBurst(it.x, it.y, "#fb7185", 22);
          spawnPopup(player.x, player.y - 34, "-1 HP · 404 BUG!", "#fb7185");
          if (state.lives <= 0) {
            state.lives = 0;
            state.mode = "gameover";
            if (state.score > state.best) {
              state.best = state.score;
              state.isNewRecord = true;
              saveBest(state.best);
            }
          }
        }
        return;
      }

      /* 正向物品 */
      state.caughtCount += 1;
      state.streak += 1;
      if (state.streak > state.maxStreak) state.maxStreak = state.streak;

      if (it.kind === "shield") {
        playCatchSound("shield");
        if (state.shield < state.maxShield) {
          state.shield += 1;
          spawnBurst(it.x, it.y, "#c084fc", 18);
          spawnPopup(it.x, it.y - 16, "SHIELD +1 ✨", "#a855f7");
        } else {
          var bonus = Math.round(30 * cfg.scoreMult);
          state.score += bonus;
          spawnBurst(it.x, it.y, "#fbbf24", 18);
          spawnPopup(it.x, it.y - 16, "MAX SHIELD +" + bonus, "#fbbf24");
        }
      } else {
        if (it.kind === "docker") {
          state.magnetTimer = 5.0;
        }
        state.combo = computeCombo();
        var pts = Math.round(def.points * state.combo * cfg.scoreMult);
        state.score += pts;
        playCatchSound(it.kind);
        spawnBurst(it.x, it.y, def.colorDark, it.kind === "docker" ? 22 : 14);
        var label = "+" + pts;
        if (it.kind === "docker") label += " MAGNET!";
        else if (state.combo >= 3) label += " x" + state.combo;
        spawnPopup(it.x, it.y - 14, label, def.colorLight);
      }

      if (state.score > state.best) {
        state.best = state.score;
        state.isNewRecord = true;
        saveBest(state.best);
      }
    }

    /* =========================================================
       Canvas 渲染（日式晴空/星夜动漫渐变 + 视差云 + Cloud Pod）
       ========================================================= */
    function drawRoundedRect(x, y, w, h, r) {
      var rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }

    function drawCloud(x, y, scale, alpha, isDark) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = isDark
        ? "rgba(148, 163, 214, " + (alpha * 0.24) + ")"
        : "rgba(255, 255, 255, " + (alpha * 0.92) + ")";
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.arc(24, -10, 32, 0, Math.PI * 2);
      ctx.arc(54, -4, 25, 0, Math.PI * 2);
      ctx.arc(74, 6, 18, 0, Math.PI * 2);
      ctx.arc(-22, 8, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawBackground(theme) {
      var skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      if (theme.isDark) {
        skyGrad.addColorStop(0, "hsl(" + ((theme.hue + 10) % 360) + ", 42%, 11%)");
        skyGrad.addColorStop(0.55, "hsl(" + theme.hue + ", 38%, 17%)");
        skyGrad.addColorStop(1, "hsl(" + ((theme.hue + 28) % 360) + ", 44%, 25%)");
      } else {
        skyGrad.addColorStop(0, "hsl(" + ((theme.hue + 350) % 360) + ", 72%, 68%)");
        skyGrad.addColorStop(0.55, "hsl(" + ((theme.hue + 340) % 360) + ", 82%, 82%)");
        skyGrad.addColorStop(1, "hsl(" + ((theme.hue + 320) % 360) + ", 90%, 93%)");
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      /* 太阳/月亮光晕 */
      var orbGrad = ctx.createRadialGradient(LOGICAL_W - 110, 74, 8, LOGICAL_W - 110, 74, 120);
      if (theme.isDark) {
        orbGrad.addColorStop(0, "rgba(254, 249, 195, 0.92)");
        orbGrad.addColorStop(0.22, "rgba(224, 231, 255, 0.35)");
        orbGrad.addColorStop(1, "rgba(224, 231, 255, 0)");
      } else {
        orbGrad.addColorStop(0, "rgba(255, 255, 255, 0.92)");
        orbGrad.addColorStop(0.32, "rgba(255, 247, 214, 0.45)");
        orbGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      }
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(LOGICAL_W - 110, 74, 120, 0, Math.PI * 2);
      ctx.fill();

      /* 闪烁星光 */
      for (var s = 0; s < stars.length; s++) {
        var st = stars[s];
        var tw = 0.35 + 0.65 * Math.abs(Math.sin(state.animTime * st.speed + st.phase));
        ctx.fillStyle = theme.isDark
          ? "rgba(255, 255, 255, " + (tw * 0.85) + ")"
          : "rgba(255, 255, 255, " + (tw * 0.45) + ")";
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      /* 流星 */
      if (shootingStar) {
        ctx.save();
        ctx.strokeStyle = theme.isDark
          ? "rgba(255, 255, 255, " + Math.min(1, shootingStar.life * 1.4) + ")"
          : "rgba(255, 255, 255, " + Math.min(0.6, shootingStar.life) + ")";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(shootingStar.x, shootingStar.y);
        ctx.lineTo(shootingStar.x - shootingStar.vx * 0.14, shootingStar.y - shootingStar.vy * 0.14);
        ctx.stroke();
        ctx.restore();
      }

      /* 视差漂浮云海 */
      for (var c = 0; c < clouds.length; c++) {
        var cl = clouds[c];
        drawCloud(cl.x, cl.y, cl.scale, cl.alpha, theme.isDark);
      }

      /* 底部柔光云海地平线 */
      var floorGrad = ctx.createLinearGradient(0, LOGICAL_H - 72, 0, LOGICAL_H);
      if (theme.isDark) {
        floorGrad.addColorStop(0, "rgba(15, 23, 42, 0)");
        floorGrad.addColorStop(1, "rgba(15, 23, 42, 0.58)");
      } else {
        floorGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
        floorGrad.addColorStop(1, "rgba(255, 255, 255, 0.72)");
      }
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, LOGICAL_H - 72, LOGICAL_W, 72);
    }

    function drawPlayer(theme) {
      var bob = Math.sin(state.animTime * 4.5) * 3.2;
      var px = player.x;
      var py = player.y + bob;

      /* 尾焰光带 */
      for (var t = 0; t < trailPoints.length; t++) {
        var tp = trailPoints[t];
        var ratio = tp.life / 0.28;
        ctx.fillStyle = state.magnetTimer > 0
          ? "rgba(34, 211, 238, " + (ratio * 0.45) + ")"
          : "hsla(" + theme.hue + ", 85%, 70%, " + (ratio * 0.38) + ")";
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 12 * ratio, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(player.tilt);

      /* 无敌闪烁效果 */
      if (state.invulnTimer > 0 && Math.floor(state.invulnTimer * 16) % 2 === 0) {
        ctx.globalAlpha = 0.48;
      }

      /* Docker 磁吸光环 */
      if (state.magnetTimer > 0) {
        var pulse = 1 + Math.sin(state.animTime * 10) * 0.06;
        ctx.save();
        ctx.scale(pulse, pulse);
        ctx.strokeStyle = "rgba(34, 211, 238, 0.75)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.ellipse(0, 0, 56, 28, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        /* 磁吸剩余时长迷你进度条 */
        var barW = 54;
        ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
        drawRoundedRect(-barW / 2, 24, barW, 5, 3);
        ctx.fill();
        ctx.fillStyle = "#22d3ee";
        drawRoundedRect(-barW / 2, 24, barW * (state.magnetTimer / 5), 5, 3);
        ctx.fill();
      }

      /* 星光护盾泡泡 */
      if (state.shield > 0) {
        var shGrad = ctx.createRadialGradient(0, -4, 14, 0, 0, 54);
        shGrad.addColorStop(0, "rgba(167, 139, 250, 0.06)");
        shGrad.addColorStop(0.75, "rgba(167, 139, 250, 0.22)");
        shGrad.addColorStop(1, "rgba(196, 181, 253, 0.72)");
        ctx.fillStyle = shGrad;
        ctx.beginPath();
        ctx.ellipse(0, -1, 52, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(196, 181, 253, 0.85)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      /* 底部双云翼喷射柔光 */
      ctx.fillStyle = "rgba(56, 189, 248, 0.65)";
      ctx.beginPath();
      ctx.ellipse(-20, 14, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(20, 14, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      /* Sky Cloud Pod 主机身（流线云端飞艇） */
      var bodyGrad = ctx.createLinearGradient(0, -14, 0, 15);
      bodyGrad.addColorStop(0, "#ffffff");
      bodyGrad.addColorStop(1, theme.isDark ? "#cbd5e1" : "#dbeafe");
      ctx.fillStyle = bodyGrad;
      ctx.shadowColor = "rgba(30, 64, 175, 0.28)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;
      drawRoundedRect(-42, -10, 84, 24, 12);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      /* 主体主题色腰线 */
      ctx.fillStyle = "hsl(" + theme.hue + ", 78%, 58%)";
      drawRoundedRect(-36, 3, 72, 5.5, 3);
      ctx.fill();

      /* 透明水晶驾驶舱顶盖 */
      var canopyGrad = ctx.createLinearGradient(0, -24, 0, -4);
      canopyGrad.addColorStop(0, "hsla(" + ((theme.hue + 340) % 360) + ", 92%, 78%, 0.95)");
      canopyGrad.addColorStop(1, "hsla(" + theme.hue + ", 85%, 56%, 0.92)");
      ctx.fillStyle = canopyGrad;
      ctx.beginPath();
      ctx.arc(0, -8, 19, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      /* 水晶高光 */
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.beginPath();
      ctx.ellipse(-6, -15, 6, 2.5, -0.35, 0, Math.PI * 2);
      ctx.fill();

      /* 可爱云朵侧翼徽标 */
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-40, 2, 9, 0, Math.PI * 2);
      ctx.arc(40, 2, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function drawItem(it, theme) {
      var def = ITEM_DEFS[it.kind];
      var borderCol = theme.isDark ? def.colorDark : def.colorLight;
      var fillCol = theme.isDark ? def.bgDark : def.bgLight;

      ctx.save();
      ctx.translate(it.x, it.y);

      /* 危险物品的脉冲警告光环 */
      if (it.kind === "bug") {
        var dangerPulse = 1 + Math.sin(state.animTime * 11 + it.wobblePhase) * 0.14;
        ctx.strokeStyle = "rgba(239, 68, 68, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, it.radius * dangerPulse + 4, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        /* 柔和外发光 */
        ctx.fillStyle = borderCol;
        ctx.globalAlpha = 0.2;
        ctx.beginPath();
        ctx.arc(0, 0, it.radius + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      /* 徽章圆盘 */
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.arc(0, 0, it.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = borderCol;
      ctx.stroke();

      /* 图标 */
      ctx.font = "19px 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(def.icon, 0, -2);

      /* 底部精巧小标签 */
      ctx.font = "700 8.5px 'JetBrains Mono', Consolas, monospace";
      ctx.fillStyle = borderCol;
      ctx.fillText(def.tag, 0, 14);

      ctx.restore();
    }

    function drawParticles() {
      for (var i = 0; i < particles.length; i++) {
        var pt = particles[i];
        var alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * alpha + 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (var j = 0; j < popups.length; j++) {
        var pop = popups[j];
        var pAlpha = Math.max(0, pop.life / pop.maxLife);
        ctx.save();
        ctx.globalAlpha = pAlpha;
        ctx.font = "800 15px 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.strokeStyle = "rgba(15, 23, 42, 0.72)";
        ctx.lineWidth = 3.5;
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }
    }

    function drawOverlay(theme) {
      if (state.mode === "playing") return;

      ctx.save();
      ctx.fillStyle = theme.isDark ? "rgba(15, 23, 42, 0.68)" : "rgba(241, 245, 249, 0.72)";
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      var cardW = 480;
      var cardH = state.mode === "gameover" ? 268 : 244;
      var cx = (LOGICAL_W - cardW) / 2;
      var cy = (LOGICAL_H - cardH) / 2;

      ctx.fillStyle = theme.isDark ? "rgba(30, 35, 56, 0.94)" : "rgba(255, 255, 255, 0.95)";
      ctx.shadowColor = "rgba(15, 23, 42, 0.22)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 12;
      drawRoundedRect(cx, cy, cardW, cardH, 20);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      ctx.strokeStyle = "hsla(" + theme.hue + ", 75%, 60%, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      var textMain = theme.isDark ? "#f8fafc" : "#0f172a";
      var textSub = theme.isDark ? "#cbd5e1" : "#475569";
      var accent = "hsl(" + theme.hue + ", 78%, " + (theme.isDark ? "72%" : "48%") + ")";

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (state.mode === "idle") {
        ctx.font = "800 24px 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif";
        ctx.fillStyle = textMain;
        ctx.fillText("云端漫游：数据包守护者", LOGICAL_W / 2, cy + 48);

        ctx.font = "500 13.5px 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif";
        ctx.fillStyle = textSub;
        ctx.fillText("接住 ☁️云节点(+10)  🐧Linux(+15)  🐳Docker(+25 磁吸)  ✨护盾", LOGICAL_W / 2, cy + 92);
        ctx.fillText("躲避 🐛404 Bug / DDoS 风暴，连续接包叠加最高 x5 连击！", LOGICAL_W / 2, cy + 120);
        ctx.fillText("支持 鼠标移动 / 触屏拖拽 / 键盘 ← → 或 A D，Space 暂停", LOGICAL_W / 2, cy + 148);

        ctx.fillStyle = accent;
        drawRoundedRect(LOGICAL_W / 2 - 96, cy + 178, 192, 42, 999);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 15px 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif";
        ctx.fillText("点击画面或按 Space 开始", LOGICAL_W / 2, cy + 199);
      } else if (state.mode === "paused") {
        ctx.font = "800 26px 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif";
        ctx.fillStyle = textMain;
        ctx.fillText("云端巡航已暂停", LOGICAL_W / 2, cy + 68);

        ctx.font = "500 14.5px 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif";
        ctx.fillStyle = textSub;
        ctx.fillText("当前得分：" + state.score + " 分 · 称号：" + getRank(state.score), LOGICAL_W / 2, cy + 114);

        ctx.fillStyle = accent;
        drawRoundedRect(LOGICAL_W / 2 - 86, cy + 156, 172, 42, 999);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 15px 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif";
        ctx.fillText("点击画面或按 Space 继续", LOGICAL_W / 2, cy + 177);
      } else if (state.mode === "gameover") {
        ctx.font = "800 25px 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif";
        ctx.fillStyle = textMain;
        ctx.fillText(state.isNewRecord ? "新纪录达成！云端守护结算" : "本次云端巡航结束", LOGICAL_W / 2, cy + 44);

        ctx.font = "800 40px 'JetBrains Mono', Consolas, monospace";
        ctx.fillStyle = accent;
        ctx.fillText(String(state.score) + " PTS", LOGICAL_W / 2, cy + 98);

        ctx.font = "600 14px 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif";
        ctx.fillStyle = textSub;
        ctx.fillText(
          "获得称号：「" + getRank(state.score) + "」  ·  历史最高：" + state.best + " 分",
          LOGICAL_W / 2,
          cy + 144
        );
        ctx.fillText(
          "成功捕获 " + state.caughtCount + " 个数据包  ·  最高连击 " + state.maxStreak + " 次",
          LOGICAL_W / 2,
          cy + 172
        );

        ctx.fillStyle = accent;
        drawRoundedRect(LOGICAL_W / 2 - 92, cy + 202, 184, 42, 999);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 15px 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif";
        ctx.fillText("点击画面再来一局 ✦", LOGICAL_W / 2, cy + 223);
      }

      ctx.restore();
    }

    function render() {
      var theme = getThemeInfo();
      ctx.save();

      if (state.shakeTimer > 0) {
        var mag = (state.shakeTimer / 0.28) * 7;
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      drawBackground(theme);

      for (var i = 0; i < items.length; i++) {
        drawItem(items[i], theme);
      }

      drawPlayer(theme);
      drawParticles();
      ctx.restore();

      drawOverlay(theme);
    }

    /* 60fps 主循环 */
    var lastTs = 0;
    function loop(ts) {
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      update(dt);
      render();
      window.requestAnimationFrame(loop);
    }
    window.requestAnimationFrame(loop);

    /* =========================================================
       事件绑定：鼠标、触控、键盘、按钮、标签页可见性
       ========================================================= */
    function mapClientXToLogical(clientX) {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width) return LOGICAL_W / 2;
      return ((clientX - rect.left) / rect.width) * LOGICAL_W;
    }

    canvas.addEventListener("mousemove", function (e) {
      if (state.mode !== "playing") return;
      player.usingPointer = true;
      player.targetX = mapClientXToLogical(e.clientX);
    });

    canvas.addEventListener("click", function () {
      if (state.mode === "idle" || state.mode === "gameover") {
        startGame();
      } else if (state.mode === "paused") {
        togglePause();
      }
    });

    canvas.addEventListener("touchstart", function (e) {
      if (state.mode === "idle" || state.mode === "gameover") {
        startGame();
      } else if (state.mode === "paused") {
        togglePause();
      }
      if (e.touches && e.touches.length) {
        player.usingPointer = true;
        player.targetX = mapClientXToLogical(e.touches[0].clientX);
      }
    }, { passive: true });

    canvas.addEventListener("touchmove", function (e) {
      if (state.mode === "playing" && e.touches && e.touches.length) {
        e.preventDefault();
        player.usingPointer = true;
        player.targetX = mapClientXToLogical(e.touches[0].clientX);
      }
    }, { passive: false });

    function isTypingTarget(el) {
      if (!el) return false;
      var tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
    }

    function isInteractiveTarget(el) {
      if (!el) return false;
      if (isTypingTarget(el)) return true;
      var tag = el.tagName;
      if (tag === "BUTTON" || tag === "A") return true;
      if (typeof el.closest === "function" && el.closest("button, a, [role='button']")) {
        return true;
      }
      return false;
    }

    document.addEventListener("keydown", function (e) {
      if (isTypingTarget(e.target)) return;
      var k = e.key;
      if (k === "ArrowLeft" || k === "a" || k === "A") {
        keys.left = true;
        if (state.mode === "playing") e.preventDefault();
      } else if (k === "ArrowRight" || k === "d" || k === "D") {
        keys.right = true;
        if (state.mode === "playing") e.preventDefault();
      } else if (k === " " || k === "Spacebar") {
        if (!isInteractiveTarget(e.target)) {
          e.preventDefault();
          togglePause();
        }
      }
    });

    document.addEventListener("keyup", function (e) {
      var k = e.key;
      if (k === "ArrowLeft" || k === "a" || k === "A") keys.left = false;
      if (k === "ArrowRight" || k === "d" || k === "D") keys.right = false;
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden && state.mode === "playing") {
        state.mode = "paused";
        syncHud();
      }
    });

    if (startBtn) {
      startBtn.addEventListener("click", function () {
        if (state.mode === "paused") {
          togglePause();
        } else {
          startGame();
        }
      });
    }

    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        togglePause();
      });
    }

    if (restartBtn) {
      restartBtn.addEventListener("click", function () {
        startGame();
      });
    }

    if (sfxBtn) {
      sfxBtn.addEventListener("click", function () {
        sfxEnabled = !sfxEnabled;
        sfxBtn.textContent = sfxEnabled ? "音效：开 🔊" : "音效：关 🔇";
        sfxBtn.setAttribute("aria-pressed", String(sfxEnabled));
      });
    }

    diffBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        setDifficulty(btn.getAttribute("data-diff"));
      });
    });

    syncHud();
  }

  /* =========================================================
     第二部分：云计算 & Web 前端 5 题趣味快问快答
     ========================================================= */
  function initCloudQuiz() {
    var quizBox = document.getElementById("cloud-quiz");
    if (!quizBox) return;

    var QUESTIONS = [
      {
        tag: "Linux 基础",
        q: "1. 在 Linux 终端中，执行「chmod 755 run.sh」后，文件拥有者、同组用户和其他用户分别获得什么权限？",
        options: [
          "A. 拥有者可读可写可执行（rwx），同组与其他用户可读可执行（r-x）",
          "B. 所有用户均获得完全读写执行权限（rwxrwxrwx）",
          "C. 只有拥有者可读可写（rw-），其他用户没有任何权限",
          "D. 将文件所属用户修改为 UID 755"
        ],
        answer: 0,
        explain: "解析：Linux 权限数值中 r=4、w=2、x=1。7 = 4+2+1（rwx），5 = 4+1（r-x），因此 755 是网站脚本与目录最常用的标准权限。"
      },
      {
        tag: "TCP/IP 网络",
        q: "2. 下面哪一组「常见网络服务与默认端口」的对应关系完全正确？",
        options: [
          "A. SSH: 80 · HTTP: 22 · HTTPS: 3306 · MySQL: 443",
          "B. SSH: 22 · DNS: 53 · HTTPS: 443 · MySQL: 3306",
          "C. SSH: 21 · DNS: 80 · HTTP: 443 · MySQL: 8080",
          "D. SSH: 23 · DNS: 53 · HTTP: 8080 · MySQL: 3306"
        ],
        answer: 1,
        explain: "解析：22 是远程登录 SSH，53 是域名解析 DNS，80/443 分别是 HTTP/HTTPS 网页端口，3306 是 MySQL 数据库默认端口。"
      },
      {
        tag: "Docker 容器",
        q: "3. 相比传统虚拟机（VM），Docker 容器之所以能实现秒级启动、体积仅 MB 级，最核心的原因是什么？",
        options: [
          "A. 容器直接跳过了操作系统，把代码烧录进 CPU 缓存",
          "B. 容器只允许运行静态 HTML 文件，不支持后端程序",
          "C. 容器共享宿主机操作系统内核，无需为每个实例虚拟完整硬件与 OS",
          "D. 容器自带硬件加速卡，因此不需要网络协议栈"
        ],
        answer: 2,
        explain: "解析：虚拟机需要模拟完整硬件并各自启动 Guest OS；而 Docker 利用 Linux Namespace/Cgroups 隔离进程并共享宿主机内核，轻量又高效。"
      },
      {
        tag: "HTML5 & OKLCH",
        q: "4. 本站采用与 Fuwari 一致的 CSS oklch(L C H) 色彩空间来驱动右上角主题色滑块，它相比传统 HSL 的最大优势是？",
        options: [
          "A. 只能显示黑白灰三种单色",
          "B. 具有更均匀的视觉感知亮度，拖动任意色相 H 都能保持文字与卡片的舒适对比度",
          "C. 必须依赖后端数据库才能渲染颜色",
          "D. 只能在深色模式下使用，浅色模式无效"
        ],
        answer: 1,
        explain: "解析：传统 HSL 在不同色相（例如黄色与蓝色）下肉眼亮度差异巨大；OKLCH 基于人眼感知设计，固定 L/C 仅调 H 就能生成和谐的全站主题色！"
      },
      {
        tag: "云计算模式",
        q: "5. 将纯静态网站代码推送到 GitHub Pages 后，无需自己维护物理机和底层操作系统即可直接托管运行，这最接近哪种云服务模式？",
        options: [
          "A. IaaS（基础设施即服务）",
          "B. PaaS（平台即服务）",
          "C. BIOS（基本输入输出系统）",
          "D. LAN（局域网接入）"
        ],
        answer: 1,
        explain: "解析：IaaS 提供云服务器等基础设施；PaaS 提供托管运行平台，开发者只需关注代码与内容本身；SaaS 则是直接开箱即用的成品软件。"
      }
    ];

    var listEl = document.getElementById("quiz-list");
    var scoreEl = document.getElementById("quiz-score");
    var summaryEl = document.getElementById("quiz-summary");
    var resetBtn = document.getElementById("quiz-reset-btn");
    if (!listEl) return;

    var answered = 0;
    var correct = 0;

    function updateQuizScore() {
      if (scoreEl) {
        scoreEl.textContent = "进度 " + answered + " / " + QUESTIONS.length + " · 答对 " + correct + " 题";
      }
      if (summaryEl) {
        if (answered === QUESTIONS.length) {
          var badge = correct === 5
            ? "🏆 满分通关！你已经是合格的云端小能手啦！"
            : (correct >= 3
              ? "✨ 表现很棒！答对 " + correct + " / 5 题，继续保持这份技术热情！"
              : "💡 已完成本轮自测（答对 " + correct + " / 5 题），不妨逛逛「我的专业」学习笔记再来挑战！");
          summaryEl.textContent = badge;
          summaryEl.hidden = false;
        } else {
          summaryEl.hidden = true;
          summaryEl.textContent = "";
        }
      }
    }

    function renderQuiz() {
      answered = 0;
      correct = 0;
      listEl.innerHTML = "";

      QUESTIONS.forEach(function (item, qIndex) {
        var card = document.createElement("article");
        card.className = "mini-card";
        card.style.display = "flex";
        card.style.flexDirection = "column";
        card.style.gap = "0.7rem";
        card.setAttribute("data-q", String(qIndex));

        var qBox = document.createElement("div");
        qBox.className = "quiz-q";

        var tag = document.createElement("span");
        tag.className = "badge-count";
        tag.style.marginRight = "0.5rem";
        tag.textContent = item.tag;

        var titleText = document.createElement("span");
        titleText.textContent = item.q;

        qBox.appendChild(tag);
        qBox.appendChild(titleText);
        card.appendChild(qBox);

        var optsWrap = document.createElement("div");
        optsWrap.className = "quiz-opts";

        var explainBox = document.createElement("p");
        explainBox.className = "quiz-explain";
        explainBox.hidden = true;

        var locked = false;

        item.options.forEach(function (optText, optIndex) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "quiz-opt";
          btn.textContent = optText;

          btn.addEventListener("click", function () {
            if (locked) return;
            locked = true;
            answered += 1;

            var allBtns = optsWrap.querySelectorAll(".quiz-opt");
            allBtns.forEach(function (b, idx) {
              b.disabled = true;
              b.classList.add("is-locked");
              if (idx === item.answer) {
                b.classList.add("is-correct");
              }
            });

            if (optIndex === item.answer) {
              correct += 1;
              explainBox.classList.add("is-correct");
              explainBox.textContent = "✓ 回答正确！" + item.explain;
            } else {
              btn.classList.add("is-wrong");
              explainBox.classList.add("is-wrong");
              explainBox.textContent = "✗ 差一点点～ " + item.explain;
            }

            explainBox.hidden = false;
            updateQuizScore();
          });

          optsWrap.appendChild(btn);
        });

        card.appendChild(optsWrap);
        card.appendChild(explainBox);
        listEl.appendChild(card);
      });

      updateQuizScore();
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        renderQuiz();
      });
    }

    renderQuiz();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initCloudGame();
    initCloudQuiz();
  });
})();
