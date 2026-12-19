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

  /* 8. 留言墙（保存在本机浏览器） */
  var form = document.querySelector(".guest-form");
  var wall = document.querySelector(".notes-wall");
  if (form && wall) {
    var KEY = "zgs-guestbook";
    var emptyTip = document.querySelector(".empty-tip");
    var load = function () {
      try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
    };
    var render = function () {
      var list = load();
      wall.innerHTML = "";
      list.slice().reverse().forEach(function (item) {
        var card = document.createElement("article");
        card.className = "note-card";
        var p = document.createElement("p");
        p.textContent = item.msg;
        var foot = document.createElement("footer");
        var who = document.createElement("span");
        who.textContent = "— " + item.name;
        var when = document.createElement("span");
        when.textContent = item.time;
        foot.appendChild(who);
        foot.appendChild(when);
        card.appendChild(p);
        card.appendChild(foot);
        wall.appendChild(card);
      });
      if (emptyTip) emptyTip.style.display = list.length ? "none" : "block";
    };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.querySelector("[name=name]").value.trim() || "匿名同学";
      var msg = form.querySelector("[name=msg]").value.trim();
      if (!msg) { showToast("先写点什么再贴上去吧～"); return; }
      var d = new Date();
      var time = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      var list = load();
      list.push({ name: name.slice(0, 20), msg: msg.slice(0, 200), time: time });
      localStorage.setItem(KEY, JSON.stringify(list.slice(-30)));
      form.reset();
      render();
      showToast("留言已贴上墙 ✦");
    });
    render();
  }

  /* 9. 页脚年份 */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});
