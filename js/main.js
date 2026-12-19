/**
 * 郑耿胜 · 个人网站交互脚本 (js/main.js)
 * 导航 / 滚动动画 / 灯箱 / 复制 / 回到顶部 / 留言墙
 */
document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", function () {
  var nav = document.querySelector(".nav");
  var navLinks = document.querySelector(".nav-links");
  var menuBtn = document.querySelector(".menu-btn");
  var toTop = document.querySelector(".to-top");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. 移动端菜单 */
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", function () {
      var open = !navLinks.classList.contains("open");
      navLinks.classList.toggle("open", open);
      menuBtn.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    navLinks.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        navLinks.classList.remove("open");
        menuBtn.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* 2. 滚动：导航背景 + 回到顶部 + 同步检查可见元素 */
  var revealInView = function () {};
  var onScroll = function () {
    var y = window.scrollY;
    if (nav) nav.classList.toggle("scrolled", y > 20);
    if (toTop) toTop.classList.toggle("show", y > 600);
    revealInView();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* 3. 入场动画 */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.01, rootMargin: "60px 0px 60px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });

    revealInView = function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      revealEls.forEach(function (el) {
        if (el.classList.contains("visible")) return;
        var rect = el.getBoundingClientRect();
        if (rect.top < vh + 60) {
          el.classList.add("visible");
          io.unobserve(el);
        }
      });
    };
    revealInView();
    window.addEventListener("load", revealInView);
    window.addEventListener("resize", revealInView);
    setTimeout(revealInView, 120);
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }

  /* 4. 卡片光斑跟随鼠标 */
  document.querySelectorAll(".card-link").forEach(function (card) {
    card.addEventListener("mousemove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  /* 5. 提示条 */
  var toast = document.querySelector(".toast");
  var toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 2200);
  }

  /* 6. 一键复制 */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (err) { /* ignore */ }
      document.body.removeChild(ta);
      resolve();
    });
  }
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      copyText(text).then(function () { showToast("已复制：" + text); });
    });
  });

  /* 7. 灯箱 */
  var lightbox = document.querySelector(".lightbox");
  if (lightbox) {
    var lbImg = lightbox.querySelector("img");
    var lbCap = lightbox.querySelector("figcaption");
    var lbClose = lightbox.querySelector(".lb-close");
    var close = function () {
      lightbox.classList.remove("open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    };
    document.querySelectorAll("[data-lightbox]").forEach(function (el) {
      el.setAttribute("tabindex", "0");
      var open = function () {
        lbImg.src = el.getAttribute("data-lightbox");
        lbImg.alt = el.getAttribute("data-caption") || "";
        lbCap.textContent = el.getAttribute("data-caption") || "";
        lightbox.classList.add("open");
        lightbox.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
      };
      el.addEventListener("click", open);
      el.addEventListener("keydown", function (e) { if (e.key === "Enter") open(); });
    });
    lbClose.addEventListener("click", close);
    lightbox.addEventListener("click", function (e) { if (e.target === lightbox) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }

  /* 8. 免登录留言板（云端优先，离线自动切换本机预览） */
  var guestBoxes = document.querySelectorAll(".guest-box");
  if (guestBoxes.length) {
    var LOCAL_KEY = "zgs-guestbook";
    var formatTime = function (val) {
      var d = typeof val === "number" ? new Date(val) : new Date(String(val || "").replace(/-/g, "/"));
      if (isNaN(d.getTime())) return String(val || "");
      return d.getFullYear() + "-" +
        String(d.getMonth() + 1).padStart(2, "0") + "-" +
        String(d.getDate()).padStart(2, "0") + " " +
        String(d.getHours()).padStart(2, "0") + ":" +
        String(d.getMinutes()).padStart(2, "0");
    };
    var loadLocal = function () {
      try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || []; } catch (e) { return []; }
    };
    var saveLocal = function (list) {
      try { localStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(-30))); } catch (e) { /* ignore */ }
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
      var api = form.getAttribute("data-api") || "";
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
            if (!data || !data.ok || !Array.isArray(data.items)) throw new Error("bad payload");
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
        loadCloud().catch(function () { fallbackLocal("免登录 · 留言墙"); });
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
          var d = new Date();
          var time = formatTime(d.getTime());
          var list = loadLocal();
          list.push({ name: nickname.slice(0, 24), msg: content.slice(0, 300), time: time });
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

  /* 9. 页脚年份 */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});
