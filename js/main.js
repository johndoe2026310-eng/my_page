/**
 * 25510206030245 · 郑耿胜个人网站交互引擎 (js/main.js)
 * Authentic saicaca/fuwari OKLCH Theme Engine / Instant Search / Sky Particles /
 * Typewriter / Mascot Guide / Category Filter / Lightbox / Copy / Cloud Guestbook
 * Pure offline vanilla JS — works seamlessly via file:// and HTTP.
 */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  var DEFAULT_HUE = 250;
  var STORAGE_HUE = "fuwari-hue";
  var STORAGE_THEME = "fuwari-theme";
  var STORAGE_PARTICLES = "fuwari-particles";

  function safeStorageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeStorageSet(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (e) {
      /* ignore private mode / file:// quota errors */
    }
  }

  function clampHue(val) {
    var n = parseInt(val, 10);
    if (isNaN(n)) return DEFAULT_HUE;
    return Math.max(0, Math.min(360, n));
  }

  /* ------------------------------------------------------------------------
     1. Toast Notification Helper
     ------------------------------------------------------------------------ */
  var toastTimer = null;
  function showToast(msg) {
    var toast = document.querySelector(".toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("show");
    }, 2200);
  }

  /* ------------------------------------------------------------------------
     2. Clipboard Helper
     ------------------------------------------------------------------------ */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch (err) {
        /* ignore */
      }
      document.body.removeChild(ta);
      resolve();
    });
  }

  /* ------------------------------------------------------------------------
     3. Site Search Index (All 11 Pages across 3 Layers)
     ------------------------------------------------------------------------ */
  var SITE_INDEX = [
    {
      path: "index.html",
      title: "首页 · 郑耿胜的云端小站 (25510206030245)",
      cat: "首页",
      keywords: "25510206030245 郑耿胜 首页 home 清远职业技术学院 信息创意设计学院 云计算2班 向云而行 设计思路 Fuwari OKLCH 留言板",
      desc: "站长名片、全站导览卡片、设计思路与创作意图，以及访客免登录留言墙。"
    },
    {
      path: "pages/about.html",
      title: "关于我 · 个人档案与建站思路",
      cat: "校园与个人",
      keywords: "关于我 about 郑耿胜 25510206030245 个人档案 自我介绍 成长时间线 技能条 大学生活",
      desc: "了解 2025 级云计算 2 班郑耿胜的个人资料、技能进度条、成长时间线与站点设计理念。"
    },
    {
      path: "pages/school.html",
      title: "我的学校 · 清远职业技术学院",
      cat: "校园与个人",
      keywords: "学校 school 清远职业技术学院 信息创意设计学院 信息技术与创意设计学院 凤城 校园风光 图书馆",
      desc: "走进清远职业技术学院与信息创意设计学院，浏览晨光职院实景插画与校园概况。"
    },
    {
      path: "pages/major.html",
      title: "我的专业 · 云计算技术应用",
      cat: "云计算笔记",
      keywords: "专业 major 云计算技术应用 云计算2班 虚拟化 容器 Docker Linux 网络 Python MySQL Web前端 就业方向",
      desc: "云计算技术应用专业培养方向、核心技能体系与三级专业学习笔记总入口。"
    },
    {
      path: "pages/gallery.html",
      title: "动漫与光影 · 校园插画与 OKLCH 色彩预览",
      cat: "校园与个人",
      keywords: "画廊 gallery 动漫 光影 晨光职院 星夜晴空 云端导览精灵 OKLCH 主题色 配色 晴空蓝 樱花粉 薄荷青 星云紫 暮光橙",
      desc: "6 组高美学动漫与云端校园插画灯箱赏析，以及实时切换全站色相的 OKLCH 调色板。"
    },
    {
      path: "pages/plan.html",
      title: "成长规划 · 2025–2028 大学路线图",
      cat: "校园与个人",
      keywords: "规划 plan 成长规划 大学路线图 2025 2028 考证 华为HCIA RHCSA Linux 实训 周计划 目标",
      desc: "从大一夯实基础到大三综合实训与考证的三年成长规划与每周学习习惯清单。"
    },
    {
      path: "pages/game.html",
      title: "云端小游戏 · 数据包守护者与知识快问快答",
      cat: "互动与游戏",
      keywords: "游戏 game 云端小游戏 Canvas 数据包守护者 Cloud Packet Catcher Docker Linux 护盾 答题 quiz 互动",
      desc: "原生 HTML5 Canvas 飞行接取小游戏，外加 5 道云计算与现代 Web 趣味快问快答！"
    },
    {
      path: "pages/contact.html",
      title: "联系我 · 微信名片与访客留言墙",
      cat: "互动与游戏",
      keywords: "联系 contact 微信 wechat ill-person 迷失的蝴蝶 QQ邮箱 3437542556@qq.com GitHub 留言墙 交流",
      desc: "展示微信名片、一键复制微信号与 QQ 邮箱，并在免登录访客留言墙留下足迹。"
    },
    {
      path: "pages/study/linux.html",
      title: "Linux 操作系统学习笔记",
      cat: "云计算笔记",
      keywords: "Linux study 笔记 Bash 命令行 chmod systemd systemctl SSH grep 权限 运维 终端",
      desc: "三级学习笔记：Linux 目录结构、文件权限管理、systemd 服务维护与常用运维命令速查。"
    },
    {
      path: "pages/study/network.html",
      title: "计算机网络基础学习笔记",
      cat: "云计算笔记",
      keywords: "网络 network study 笔记 TCP IP OSI模型 子网划分 VLAN DNS HTTP HTTPS SSH 端口 路由",
      desc: "三级学习笔记：TCP/IP 分层模型、常见服务端口号速查表、子网掩码与网络排错命令。"
    },
    {
      path: "pages/study/cloud.html",
      title: "云计算与容器技术学习笔记",
      cat: "云计算笔记",
      keywords: "云计算 cloud study 笔记 IaaS PaaS SaaS 虚拟化 KVM Docker Dockerfile 容器 Kubernetes 云原生",
      desc: "三级学习笔记：IaaS/PaaS/SaaS 服务模型、虚拟机与 Docker 容器对比及常用镜像部署命令。"
    }
  ];

  /* ------------------------------------------------------------------------
     4. Mascot Guide Tips (Strictly Site Guide — Never Author Persona)
     ------------------------------------------------------------------------ */
  var MASCOT_TIPS = [
    "欢迎来到站点 25510206030245！点击顶部调色盘，可以拖动 OKLCH 彩虹滑块实时改变全站配色哦 ✦",
    "Linux 小贴士：用 `systemctl status nginx` 查看服务状态，`journalctl -u nginx -n 30` 快速定位日志！",
    "网络基础速记：SSH 默认端口 22，HTTP 是 80，HTTPS 是 443，MySQL 是 3306，DNS 用 53 端口～",
    "Docker 常用三连：`docker build` 构建镜像，`docker run -d -p` 启动容器，`docker logs -f` 追踪输出！",
    "想去放松一下吗？导航栏里的「云端小游戏」可以驾驶云端滑翔舱接取 Docker 容器与星光护盾 🎮",
    "小提醒：我是站点专属的「云端导览精灵」插画助手，站长郑耿胜的学号是 25510206030245（云计算2班）！",
    "备考建议：每天手敲 15 分钟 Linux 命令与子网计算，比考前死记硬背高效得多 ☁️",
    "在「动漫与光影」页面点击任意插画可开启全屏高清灯箱，还能一键试玩 5 套 OKLCH 精选色相！",
    "云计算三大服务模式口诀：IaaS 租机房主机，PaaS 租运行平台，SaaS 打开浏览器就能直接用！",
    "点击右上角放大镜图标即可离线检索全站 11 个页面，按 Esc 键可以随时收起浮层面板 ✨"
  ];

  var TYPEWRITER_SLOGANS = [
    "向云而行，向上生长 · 用代码与笔记记录热爱的青春",
    "清远职业技术学院 · 信息创意设计学院 · 云计算2班",
    "探索 Linux、网络与云原生容器 · 把课堂沉淀成星光",
    "Fuwari OKLCH 动态色彩 · 点击右上角调色盘自由换色 ✦"
  ];

  /* ------------------------------------------------------------------------
     Main Initialization on DOMContentLoaded
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    var rootEl = document.documentElement;
    var rootPrefix = (rootEl.getAttribute("data-root") || ".").replace(/\/+$/, "");
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ======================================================================
       A. Theme & OKLCH Hue Engine
       ====================================================================== */
    var colorSlider = document.getElementById("colorSlider");
    var hueValue = document.getElementById("hueValue");
    var hueReset = document.getElementById("hue-reset");
    var schemeSwitch = document.getElementById("scheme-switch");
    var hueButtons = document.querySelectorAll("[data-hue]");

    var currentHue = clampHue(safeStorageGet(STORAGE_HUE));
    var currentTheme = safeStorageGet(STORAGE_THEME) === "dark" ? "dark" : "light";

    function emitThemeChange() {
      try {
        window.dispatchEvent(new CustomEvent("fuwari:themechange", {
          detail: { hue: currentHue, dark: currentTheme === "dark" }
        }));
      } catch (e) {
        /* ignore */
      }
    }

    function syncHueControls(hue) {
      if (colorSlider) colorSlider.value = String(hue);
      if (hueValue) hueValue.textContent = String(hue);

      var allHueControls = document.querySelectorAll("[data-hue], .swatch-card");
      allHueControls.forEach(function (el) {
        el.classList.remove("active");
        el.setAttribute("aria-pressed", "false");
      });

      allHueControls.forEach(function (el) {
        var raw = el.getAttribute("data-hue");
        if (raw !== null && raw !== "" && clampHue(raw) === hue) {
          el.classList.add("active");
          el.setAttribute("aria-pressed", "true");
        }
      });
    }

    function applyHue(hue, persist) {
      currentHue = clampHue(hue);
      rootEl.style.setProperty("--hue", String(currentHue));
      syncHueControls(currentHue);

      if (persist) {
        safeStorageSet(STORAGE_HUE, String(currentHue));
      }
      emitThemeChange();
    }

    function applyTheme(mode, persist) {
      currentTheme = mode === "dark" ? "dark" : "light";
      var isDark = currentTheme === "dark";

      if (persist) {
        rootEl.classList.add("theme-switching");
      }

      rootEl.classList.toggle("dark", isDark);

      if (persist) {
        /* Force synchronized single-frame repaint so text & backgrounds flip together */
        void rootEl.offsetHeight;
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () {
            rootEl.classList.remove("theme-switching");
          });
        });
      }

      if (schemeSwitch) {
        schemeSwitch.setAttribute("aria-pressed", String(isDark));
        schemeSwitch.setAttribute("title", isDark ? "切换到浅色模式" : "切换到深色模式");
        schemeSwitch.setAttribute("aria-label", isDark ? "切换到浅色模式" : "切换到深色模式");
      }

      if (persist) {
        safeStorageSet(STORAGE_THEME, currentTheme);
      }
      emitThemeChange();
    }

    applyHue(currentHue, false);
    applyTheme(currentTheme, false);

    if (colorSlider) {
      colorSlider.addEventListener("input", function () {
        applyHue(colorSlider.value, true);
      });
      colorSlider.addEventListener("change", function () {
        applyHue(colorSlider.value, true);
      });
    }

    if (hueReset) {
      hueReset.addEventListener("click", function () {
        applyHue(DEFAULT_HUE, true);
        showToast("已恢复默认主题色（晴空蓝 250）");
      });
    }

    hueButtons.forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        var nextHue = btn.getAttribute("data-hue");
        applyHue(nextHue, true);
        if (e && e.detail > 0 && typeof btn.blur === "function") {
          btn.blur();
        }
        var headingEl = btn.querySelector("h4, .swatch-name");
        var label = btn.getAttribute("data-hue-name") || (headingEl ? headingEl.textContent.trim() : btn.textContent.trim());
        if (btn.closest(".swatches")) {
          showToast("已切换主题色：" + label + " (Hue " + currentHue + ")");
        }
      });
    });

    if (schemeSwitch) {
      schemeSwitch.addEventListener("click", function () {
        var nextMode = currentTheme === "dark" ? "light" : "dark";
        applyTheme(nextMode, true);
        showToast(nextMode === "dark" ? "已切换到星夜深色模式 ☾" : "已切换到晴空浅色模式 ☀");
      });
    }

    /* ======================================================================
       B. Float Panels (Palette / Search / Mobile Nav Menu)
       ====================================================================== */
    var displayBtn = document.getElementById("display-settings-switch");
    var displayPanel = document.getElementById("display-setting");
    var searchBtn = document.getElementById("search-switch");
    var searchPanel = document.getElementById("search-panel");
    var searchInput = document.getElementById("search-input");
    var searchResults = document.getElementById("search-results") || document.querySelector(".search-results");
    var navMenuBtn = document.getElementById("nav-menu-switch");
    var navLinks = document.getElementById("nav-links") || document.querySelector(".nav-links");

    function closeAllPanels(except) {
      if (except !== "display" && displayPanel) {
        displayPanel.classList.add("float-panel-closed");
        if (displayBtn) displayBtn.setAttribute("aria-expanded", "false");
      }
      if (except !== "search" && searchPanel) {
        searchPanel.classList.add("float-panel-closed");
        if (searchBtn) searchBtn.setAttribute("aria-expanded", "false");
      }
      if (except !== "nav" && navLinks) {
        navLinks.classList.remove("open");
        if (navMenuBtn) {
          navMenuBtn.classList.remove("open");
          navMenuBtn.setAttribute("aria-expanded", "false");
        }
      }
    }

    if (displayBtn && displayPanel) {
      displayBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var willOpen = displayPanel.classList.contains("float-panel-closed");
        closeAllPanels("display");
        displayPanel.classList.toggle("float-panel-closed", !willOpen);
        displayBtn.setAttribute("aria-expanded", String(willOpen));
      });
    }

    if (searchBtn && searchPanel) {
      searchBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var willOpen = searchPanel.classList.contains("float-panel-closed");
        closeAllPanels("search");
        searchPanel.classList.toggle("float-panel-closed", !willOpen);
        searchBtn.setAttribute("aria-expanded", String(willOpen));
        if (willOpen) {
          renderSearchResults(searchInput ? searchInput.value : "");
          if (searchInput) {
            setTimeout(function () { searchInput.focus(); }, 40);
          }
        }
      });
    }

    if (navMenuBtn && navLinks) {
      navMenuBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var willOpen = !navLinks.classList.contains("open");
        closeAllPanels("nav");
        navLinks.classList.toggle("open", willOpen);
        navMenuBtn.classList.toggle("open", willOpen);
        navMenuBtn.setAttribute("aria-expanded", String(willOpen));
      });

      navLinks.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", function () {
          closeAllPanels();
        });
      });
    }

    document.addEventListener("click", function (e) {
      var target = e.target;
      if (displayPanel && !displayPanel.classList.contains("float-panel-closed")) {
        if (!displayPanel.contains(target) && (!displayBtn || !displayBtn.contains(target))) {
          displayPanel.classList.add("float-panel-closed");
          if (displayBtn) displayBtn.setAttribute("aria-expanded", "false");
        }
      }
      if (searchPanel && !searchPanel.classList.contains("float-panel-closed")) {
        if (!searchPanel.contains(target) && (!searchBtn || !searchBtn.contains(target))) {
          searchPanel.classList.add("float-panel-closed");
          if (searchBtn) searchBtn.setAttribute("aria-expanded", "false");
        }
      }
      if (navLinks && navLinks.classList.contains("open")) {
        if (!navLinks.contains(target) && (!navMenuBtn || !navMenuBtn.contains(target))) {
          navLinks.classList.remove("open");
          if (navMenuBtn) {
            navMenuBtn.classList.remove("open");
            navMenuBtn.setAttribute("aria-expanded", "false");
          }
        }
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeAllPanels();
      }
    });

    /* ======================================================================
       C. Client-Side Instant Search (All 11 Pages)
       ====================================================================== */
    function resolveSiteUrl(relPath) {
      if (rootPrefix === "." || rootPrefix === "") {
        return relPath;
      }
      return rootPrefix + "/" + relPath;
    }

    function appendHighlighted(container, text, terms) {
      if (!terms.length) {
        container.textContent = text;
        return;
      }
      var escaped = terms.map(function (t) {
        return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      });
      var regex = new RegExp("(" + escaped.join("|") + ")", "gi");
      var parts = text.split(regex);
      parts.forEach(function (part) {
        if (!part) return;
        var isMatch = terms.some(function (t) {
          return part.toLowerCase() === t.toLowerCase();
        });
        if (isMatch) {
          var mark = document.createElement("mark");
          mark.textContent = part;
          container.appendChild(mark);
        } else {
          container.appendChild(document.createTextNode(part));
        }
      });
    }

    function renderSearchResults(rawQuery) {
      if (!searchResults) return;
      searchResults.innerHTML = "";
      var query = String(rawQuery || "").trim();
      var terms = query ? query.toLowerCase().split(/\s+/).filter(Boolean) : [];

      var matches;
      if (!terms.length) {
        var hint = document.createElement("div");
        hint.className = "search-hint";
        hint.textContent = "快速直达 · 支持搜索全站 11 个页面（如 Linux、Docker、游戏、微信）";
        searchResults.appendChild(hint);
        matches = [SITE_INDEX[0], SITE_INDEX[6], SITE_INDEX[3], SITE_INDEX[8], SITE_INDEX[4], SITE_INDEX[7]];
      } else {
        matches = SITE_INDEX.filter(function (item) {
          var haystack = (item.title + " " + item.cat + " " + item.keywords + " " + item.desc).toLowerCase();
          return terms.every(function (t) {
            return haystack.indexOf(t) !== -1;
          });
        });
      }

      if (!matches.length) {
        var empty = document.createElement("div");
        empty.className = "search-empty";
        empty.textContent = "未找到与「" + query + "」相关的页面，试试搜索 Linux、云计算、小游戏或联系我～";
        searchResults.appendChild(empty);
        return;
      }

      matches.forEach(function (item) {
        var link = document.createElement("a");
        link.className = "search-item";
        link.href = resolveSiteUrl(item.path);

        var head = document.createElement("div");
        head.className = "search-item-head";

        var titleEl = document.createElement("span");
        titleEl.className = "search-item-title";
        appendHighlighted(titleEl, item.title, terms);

        var catEl = document.createElement("span");
        catEl.className = "search-item-cat";
        catEl.textContent = item.cat;

        head.appendChild(titleEl);
        head.appendChild(catEl);

        var descEl = document.createElement("p");
        descEl.className = "search-item-desc";
        appendHighlighted(descEl, item.desc, terms);

        link.appendChild(head);
        link.appendChild(descEl);
        searchResults.appendChild(link);
      });
    }

    if (searchInput && searchResults) {
      searchInput.addEventListener("input", function () {
        renderSearchResults(searchInput.value);
      });
      renderSearchResults("");
    }

    /* ======================================================================
       D. Ambient 60fps #sky-canvas (Sakura Petals & Cloud Light Motes)
       ====================================================================== */
    var skyCanvas = document.getElementById("sky-canvas");
    var particlesToggle = document.getElementById("particles-toggle");
    var savedParticles = safeStorageGet(STORAGE_PARTICLES);
    var particlesEnabled = savedParticles !== "off" && !reduceMotion;

    function syncParticlesToggleUI() {
      if (!particlesToggle) return;
      if (particlesToggle.tagName === "INPUT" && particlesToggle.type === "checkbox") {
        particlesToggle.checked = particlesEnabled;
      } else {
        particlesToggle.setAttribute("aria-pressed", String(particlesEnabled));
        particlesToggle.classList.toggle("is-on", particlesEnabled);
        particlesToggle.textContent = particlesEnabled ? "已开启 ✦" : "已关闭";
      }
    }

    syncParticlesToggleUI();

    if (skyCanvas && skyCanvas.getContext) {
      var ctx = skyCanvas.getContext("2d");
      var rafId = null;
      var width = 0;
      var height = 0;
      var dpr = 1;
      var particles = [];
      var bannerVisible = true;

      function resizeCanvas() {
        var rect = skyCanvas.getBoundingClientRect();
        width = Math.max(1, Math.floor(rect.width));
        height = Math.max(1, Math.floor(rect.height));
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        skyCanvas.width = Math.floor(width * dpr);
        skyCanvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function createParticle(randomY) {
        var isPetal = Math.random() < 0.42;
        return {
          kind: isPetal ? "petal" : "mote",
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -14 - Math.random() * 40,
          size: isPetal ? (4.5 + Math.random() * 5.5) : (2 + Math.random() * 4.5),
          vx: (isPetal ? 0.32 : 0.14) + Math.random() * 0.45,
          vy: (isPetal ? 0.45 : -0.18) + (isPetal ? Math.random() * 0.55 : (Math.random() - 0.5) * 0.35),
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.032,
          swayAmp: 0.35 + Math.random() * 0.8,
          swayPhase: Math.random() * Math.PI * 2,
          alpha: 0.28 + Math.random() * 0.45,
          hueShift: (Math.random() - 0.5) * 32
        };
      }

      function initParticles() {
        resizeCanvas();
        var count = Math.max(18, Math.min(44, Math.floor(width / 32)));
        particles = [];
        for (var i = 0; i < count; i++) {
          particles.push(createParticle(true));
        }
      }

      function drawFrame(now) {
        ctx.clearRect(0, 0, width, height);
        if (!particlesEnabled) return;

        var isDark = rootEl.classList.contains("dark");
        var t = (now || 0) * 0.0012;

        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          p.x += p.vx + Math.sin(t + p.swayPhase) * p.swayAmp * 0.45;
          p.y += p.vy;
          p.angle += p.spin;

          if (p.x > width + 24) p.x = -16;
          if (p.x < -24) p.x = width + 16;
          if (p.y > height + 24) {
            p.y = -16;
            p.x = Math.random() * width;
          } else if (p.y < -28) {
            p.y = height + 16;
            p.x = Math.random() * width;
          }

          var h = (currentHue + p.hueShift + 360) % 360;
          ctx.save();
          ctx.translate(p.x, p.y);

          if (p.kind === "petal") {
            ctx.rotate(p.angle);
            var petalHue = isDark ? h : (Math.random() < 0.001 ? 345 : ((h * 0.35 + 340 * 0.65) % 360));
            ctx.fillStyle = isDark
              ? "hsla(" + Math.round(h) + ", 82%, 82%, " + p.alpha.toFixed(2) + ")"
              : "hsla(" + Math.round(petalHue) + ", 85%, 90%, " + p.alpha.toFixed(2) + ")";
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            var pulse = 0.72 + 0.28 * Math.sin(t * 2 + p.swayPhase);
            var a = Math.min(0.85, p.alpha * pulse);
            var grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 2.2);
            grad.addColorStop(0, "hsla(" + Math.round(h) + ", 90%, 94%, " + a.toFixed(2) + ")");
            grad.addColorStop(0.5, "hsla(" + Math.round(h) + ", 80%, 80%, " + (a * 0.45).toFixed(2) + ")");
            grad.addColorStop(1, "hsla(" + Math.round(h) + ", 80%, 80%, 0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }
      }

      function tick(now) {
        if (!particlesEnabled || document.hidden || !bannerVisible) {
          rafId = null;
          return;
        }
        drawFrame(now);
        rafId = window.requestAnimationFrame(tick);
      }

      function startSky() {
        if (!particlesEnabled || reduceMotion) {
          ctx.clearRect(0, 0, width, height);
          return;
        }
        if (rafId === null && !document.hidden && bannerVisible) {
          rafId = window.requestAnimationFrame(tick);
        }
      }

      function stopSky(clear) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (clear) ctx.clearRect(0, 0, width, height);
      }

      initParticles();
      startSky();

      var resizeTimer = null;
      window.addEventListener("resize", function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
          initParticles();
          if (particlesEnabled) startSky();
        }, 120);
      });

      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          stopSky(false);
        } else {
          startSky();
        }
      });

      if ("IntersectionObserver" in window) {
        var bannerObs = new IntersectionObserver(function (entries) {
          bannerVisible = Boolean(entries[0] && entries[0].isIntersecting);
          if (bannerVisible) startSky();
          else stopSky(false);
        }, { threshold: 0.01 });
        bannerObs.observe(skyCanvas);
      }

      if (particlesToggle) {
        var onToggleParticles = function () {
          if (particlesToggle.tagName === "INPUT" && particlesToggle.type === "checkbox") {
            particlesEnabled = particlesToggle.checked;
          } else {
            particlesEnabled = !particlesEnabled;
          }
          safeStorageSet(STORAGE_PARTICLES, particlesEnabled ? "on" : "off");
          syncParticlesToggleUI();
          if (particlesEnabled) {
            if (!particles.length) initParticles();
            startSky();
            showToast("已开启飘樱与云光粒子 ✦");
          } else {
            stopSky(true);
            showToast("已关闭横幅粒子动效");
          }
        };
        particlesToggle.addEventListener(
          particlesToggle.tagName === "INPUT" ? "change" : "click",
          onToggleParticles
        );
      }
    }

    /* ======================================================================
       E. Home Hero Typewriter (#typewriter)
       ====================================================================== */
    var typewriterEl = document.getElementById("typewriter");
    if (typewriterEl) {
      var customList = typewriterEl.getAttribute("data-slogans");
      var slogans = customList
        ? customList.split("|").map(function (s) { return s.trim(); }).filter(Boolean)
        : TYPEWRITER_SLOGANS;

      if (reduceMotion || slogans.length <= 1) {
        typewriterEl.textContent = slogans[0] || TYPEWRITER_SLOGANS[0];
      } else {
        var sIdx = 0;
        var cIdx = 0;
        var deleting = false;
        var stepTypewriter = function () {
          var current = slogans[sIdx];
          if (!deleting) {
            cIdx++;
            typewriterEl.textContent = current.slice(0, cIdx);
            if (cIdx >= current.length) {
              deleting = true;
              setTimeout(stepTypewriter, 2400);
              return;
            }
            setTimeout(stepTypewriter, 72);
          } else {
            cIdx--;
            typewriterEl.textContent = current.slice(0, cIdx);
            if (cIdx <= 0) {
              deleting = false;
              sIdx = (sIdx + 1) % slogans.length;
              setTimeout(stepTypewriter, 380);
              return;
            }
            setTimeout(stepTypewriter, 34);
          }
        };
        typewriterEl.textContent = "";
        setTimeout(stepTypewriter, 320);
      }
    }

    /* ======================================================================
       F. Sidebar Mascot Guide Interaction (#mascot-next, .mascot-img)
       ====================================================================== */
    var mascotBubble = document.getElementById("mascot-bubble");
    var mascotNextBtn = document.getElementById("mascot-next");
    var mascotImg = document.querySelector(".mascot-img");

    if (mascotBubble && (mascotNextBtn || mascotImg)) {
      var tipIndex = 0;
      var cycleMascotTip = function () {
        tipIndex = (tipIndex + 1) % MASCOT_TIPS.length;
        mascotBubble.style.opacity = "0";
        mascotBubble.style.transform = "translateY(4px)";
        setTimeout(function () {
          mascotBubble.textContent = MASCOT_TIPS[tipIndex];
          mascotBubble.style.opacity = "1";
          mascotBubble.style.transform = "none";
        }, 140);

        if (mascotImg && !reduceMotion) {
          mascotImg.classList.remove("is-bouncing");
          void mascotImg.offsetWidth;
          mascotImg.classList.add("is-bouncing");
        }
      };

      if (mascotNextBtn) mascotNextBtn.addEventListener("click", cycleMascotTip);
      if (mascotImg) {
        mascotImg.addEventListener("click", cycleMascotTip);
      }
    }

    /* ======================================================================
       G. Home Category Filter (.filter-tabs & .post-card[data-cat])
       ====================================================================== */
    var filterTabs = document.querySelector(".filter-tabs");
    if (filterTabs) {
      var filterBtns = filterTabs.querySelectorAll(".filter-btn");
      var postCards = document.querySelectorAll(".post-card[data-cat]");

      filterBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var targetCat = (btn.getAttribute("data-filter") || btn.getAttribute("data-cat") || "all").trim();
          filterBtns.forEach(function (b) {
            var active = b === btn;
            b.classList.toggle("active", active);
            b.setAttribute("aria-pressed", String(active));
            if (b.getAttribute("role") === "tab") {
              b.setAttribute("aria-selected", String(active));
            }
          });

          postCards.forEach(function (card) {
            var cardCats = (card.getAttribute("data-cat") || "").split(/[\s,]+/).filter(Boolean);
            var show = targetCat === "all" || targetCat === "全部" || cardCats.indexOf(targetCat) !== -1;
            card.classList.toggle("is-hidden", !show);
            if (show) {
              card.classList.add("visible");
            }
          });
        });
      });
    }

    /* ======================================================================
       H. Scroll Handling: Navbar Shadow + Back to Top + Reveal Observer
       ====================================================================== */
    var navbar = document.getElementById("navbar");
    var toTop = document.querySelector(".to-top");
    var revealEls = document.querySelectorAll(".reveal");

    /* Ensure the first reveal card in #content-wrapper is visible immediately on load */
    var firstContentReveal = document.querySelector("#content-wrapper > .reveal:first-child");
    if (firstContentReveal) {
      firstContentReveal.classList.add("visible");
    }

    var revealInView = function () {};
    if ("IntersectionObserver" in window && !reduceMotion) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0, rootMargin: "220px 0px 220px 0px" });

      revealEls.forEach(function (el) {
        if (!el.classList.contains("visible")) {
          io.observe(el);
        }
      });

      revealInView = function () {
        var vh = window.innerHeight || rootEl.clientHeight;
        revealEls.forEach(function (el) {
          if (el.classList.contains("visible")) return;
          var rect = el.getBoundingClientRect();
          if (rect.top < vh + 220) {
            el.classList.add("visible");
            io.unobserve(el);
          }
        });
      };
      revealInView();
      window.requestAnimationFrame(revealInView);
      window.addEventListener("load", revealInView);
      window.addEventListener("resize", revealInView);
      setTimeout(revealInView, 120);
      setTimeout(revealInView, 400);
    } else {
      revealEls.forEach(function (el) { el.classList.add("visible"); });
    }

    /* Also animate standalone .skills lists even if not wrapped in .reveal */
    var skillLists = document.querySelectorAll(".skills:not(.reveal)");
    if (skillLists.length) {
      if ("IntersectionObserver" in window && !reduceMotion) {
        var skillIo = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("visible");
              skillIo.unobserve(entry.target);
            }
          });
        }, { threshold: 0.1 });
        skillLists.forEach(function (el) { skillIo.observe(el); });
      } else {
        skillLists.forEach(function (el) { el.classList.add("visible"); });
      }
    }

    var onScroll = function () {
      var y = window.scrollY || window.pageYOffset || 0;
      if (navbar) navbar.classList.toggle("scrolled", y > 24);
      if (toTop) toTop.classList.toggle("show", y > 340);
      revealInView();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (toTop) {
      toTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      });
    }

    /* ======================================================================
       I. Copy Buttons ([data-copy] & .ec-copy in Expressive Code blocks)
       ====================================================================== */
    document.querySelectorAll("[data-copy], .ec-copy").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy");
        if (!text && btn.classList.contains("ec-copy")) {
          var block = btn.closest(".expressive-code");
          var codeEl = block ? block.querySelector(".code") : null;
          if (codeEl) {
            text = codeEl.textContent
              .split("\n")
              .map(function (line) { return line.replace(/^\s*[$#]\s+/, ""); })
              .join("\n")
              .trim();
          }
        }
        if (!text) return;

        copyText(text).then(function () {
          if (btn.classList.contains("ec-copy")) {
            var oldText = btn.textContent;
            btn.textContent = "已复制 ✓";
            setTimeout(function () { btn.textContent = oldText; }, 1600);
            showToast("命令已复制到剪贴板 ✓");
          } else {
            showToast("已复制：" + text);
          }
        });
      });
    });

    /* ======================================================================
       J. Lightbox Viewer ([data-lightbox])
       ====================================================================== */
    var lightbox = document.querySelector(".lightbox");
    if (lightbox) {
      var lbImg = lightbox.querySelector("img");
      var lbCap = lightbox.querySelector("figcaption");
      var lbClose = lightbox.querySelector(".lb-close");

      var closeLightbox = function () {
        lightbox.classList.remove("open");
        lightbox.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
      };

      document.querySelectorAll("[data-lightbox]").forEach(function (el) {
        if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
        var openLightbox = function () {
          var src = el.getAttribute("data-lightbox");
          var cap = el.getAttribute("data-caption") || "";
          if (lbImg && src) {
            lbImg.src = src;
            lbImg.alt = cap;
          }
          if (lbCap) lbCap.textContent = cap;
          lightbox.classList.add("open");
          lightbox.setAttribute("aria-hidden", "false");
          document.body.style.overflow = "hidden";
        };
        el.addEventListener("click", openLightbox);
        el.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openLightbox();
          }
        });
      });

      if (lbClose) lbClose.addEventListener("click", closeLightbox);
      lightbox.addEventListener("click", function (e) {
        if (e.target === lightbox) closeLightbox();
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && lightbox.classList.contains("open")) {
          closeLightbox();
        }
      });
    }

    /* ======================================================================
       K. Cloud-First Guestbook Wall (.guest-box) + Offline Local Fallback
       ====================================================================== */
    var guestBoxes = document.querySelectorAll(".guest-box");
    if (guestBoxes.length) {
      var LOCAL_KEY = "zgs-guestbook";

      var formatTime = function (val) {
        var d = typeof val === "number"
          ? new Date(val)
          : new Date(String(val || "").replace(/-/g, "/"));
        if (isNaN(d.getTime())) return String(val || "");
        return d.getFullYear() + "-" +
          String(d.getMonth() + 1).padStart(2, "0") + "-" +
          String(d.getDate()).padStart(2, "0") + " " +
          String(d.getHours()).padStart(2, "0") + ":" +
          String(d.getMinutes()).padStart(2, "0");
      };

      var loadLocal = function () {
        try {
          return JSON.parse(safeStorageGet(LOCAL_KEY)) || [];
        } catch (e) {
          return [];
        }
      };

      var saveLocal = function (list) {
        try {
          safeStorageSet(LOCAL_KEY, JSON.stringify(list.slice(-30)));
        } catch (e) {
          /* ignore */
        }
      };

      var fetchWithTimeout = function (url, opts, ms) {
        if (typeof AbortController === "undefined") return fetch(url, opts);
        var ctrl = new AbortController();
        var timer = setTimeout(function () { ctrl.abort(); }, ms || 3000);
        var nextOpts = Object.assign({}, opts, { signal: ctrl.signal });
        return fetch(url, nextOpts).finally(function () { clearTimeout(timer); });
      };

      guestBoxes.forEach(function (box) {
        var form = box.querySelector(".guest-form");
        var wall = box.querySelector(".notes-wall");
        if (!form || !wall) return;

        var emptyTip = box.querySelector(".empty-tip");
        var countEl = box.querySelector(".comment-count");
        var statusEl = box.querySelector(".comment-status");
        var submitBtn = form.querySelector("button[type=submit]");
        var api = form.getAttribute("data-api") || "https://comments.sjskkwdm.cyou/api/comments";
        var page = form.getAttribute("data-page") || "guestbook";
        var canUseRemote = Boolean(api) && location.protocol !== "file:";
        var mode = "local";

        var setStatus = function (text) {
          if (statusEl) statusEl.textContent = text;
        };

        var renderList = function (items, alreadyDesc) {
          wall.innerHTML = "";
          var ordered = alreadyDesc ? items : items.slice().reverse();
          ordered.forEach(function (item) {
            var card = document.createElement("article");
            card.className = "note-card";

            var p = document.createElement("p");
            p.textContent = item.content || item.msg || "";

            var foot = document.createElement("footer");
            var who = document.createElement("span");
            who.textContent = "— " + (item.nickname || item.name || "匿名同学");
            var when = document.createElement("span");
            when.textContent = item.created_at ? formatTime(item.created_at) : (item.time || "");

            foot.appendChild(who);
            foot.appendChild(when);
            card.appendChild(p);
            card.appendChild(foot);
            wall.appendChild(card);
          });

          if (countEl) countEl.textContent = ordered.length + " 条留言";
          if (emptyTip) emptyTip.style.display = ordered.length ? "none" : "block";
        };

        var loadCloud = function () {
          var url = api + "?page=" + encodeURIComponent(page) + "&limit=50";
          return fetchWithTimeout(url, { method: "GET" }, 3000)
            .then(function (res) {
              if (!res.ok) throw new Error("HTTP " + res.status);
              return res.json();
            })
            .then(function (data) {
              if (!data || !data.ok || !Array.isArray(data.items)) {
                throw new Error("bad payload");
              }
              mode = "cloud";
              setStatus("免登录 · 国内云端同步");
              renderList(data.items, true);
            });
        };

        var fallbackLocal = function (label) {
          mode = "local";
          setStatus(label || "免登录 · 留言墙");
          renderList(loadLocal(), false);
        };

        if (canUseRemote) {
          loadCloud().catch(function () { fallbackLocal("免登录 · 本地留言墙"); });
        } else {
          fallbackLocal("免登录 · 本地预览");
        }

        form.addEventListener("submit", function (e) {
          e.preventDefault();
          var nameInput = form.querySelector("[name=name]");
          var emailInput = form.querySelector("[name=email]");
          var msgInput = form.querySelector("[name=msg]");
          var hpInput = form.querySelector("[name=website]");

          var nickname = (nameInput ? nameInput.value.trim() : "") || "匿名同学";
          var email = emailInput ? emailInput.value.trim() : "";
          var content = msgInput ? msgInput.value.trim() : "";
          var website = hpInput ? hpInput.value.trim() : "";

          if (!content) {
            showToast("先写点什么再发表吧～");
            if (msgInput) msgInput.focus();
            return;
          }

          if (submitBtn) submitBtn.disabled = true;

          var saveAndRenderLocal = function (msg) {
            var list = loadLocal();
            list.push({
              name: nickname.slice(0, 24),
              msg: content.slice(0, 300),
              time: formatTime(Date.now())
            });
            saveLocal(list);
            form.reset();
            renderList(list, false);
            showToast(msg || "留言已贴上墙 ✦");
          };

          if (canUseRemote && mode === "cloud") {
            fetchWithTimeout(api, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                page: page,
                nickname: nickname.slice(0, 24),
                email: email.slice(0, 80),
                content: content.slice(0, 300),
                website: website
              })
            }, 5000)
              .then(function (res) {
                return res.json().catch(function () { return {}; }).then(function (data) {
                  return { status: res.status, ok: res.ok, data: data };
                });
              })
              .then(function (r) {
                if (r.ok && r.data && r.data.ok) {
                  form.reset();
                  showToast("留言发表成功 ✦");
                  return loadCloud().catch(function () {});
                }
                if (r.status === 400 || r.status === 429 || r.status === 413) {
                  showToast((r.data && r.data.error) || "留言未能提交，请稍后再试");
                  return;
                }
                saveAndRenderLocal("留言已贴上墙 ✦");
              })
              .catch(function () {
                saveAndRenderLocal("当前离线，留言已保存在本机 ✦");
              })
              .finally(function () {
                if (submitBtn) submitBtn.disabled = false;
              });
          } else {
            saveAndRenderLocal("留言已贴上墙 ✦");
            if (submitBtn) submitBtn.disabled = false;
          }
        });
      });
    }

    /* ======================================================================
       L. Footer Year
       ====================================================================== */
    var yearEl = document.getElementById("year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  });
})();
