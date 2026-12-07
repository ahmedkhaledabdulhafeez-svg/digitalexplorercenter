/* nav-behavior.js — يطبّق نفس سلوك هيدر/شريط الصفحة الرئيسية على باقي الصفحات */
(function () {
  if (window.__navBehaviorInit) return;
  window.__navBehaviorInit = true;

  // استثناء الصفحة الرئيسية (هي الوحيدة اللي فيها .hero#top)
  if (document.querySelector(".hero#top")) return;

  const css = `
    html, body { overflow-x: clip; }
    header {
      position: sticky !important;
      top: 0 !important;
      z-index: 50 !important;
      background: rgba(46,26,16,.88) !important;
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border-bottom: 1px solid rgba(224,160,110,.22);
    }
    header nav { position: static !important; background: var(--bg2, #42251a); }
    .nav-links { scroll-behavior: smooth; }
    @media (max-width: 759px) {
      .nav-links {
        overflow-x: auto !important;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
        scroll-snap-type: x mandatory;
        flex: 1 1 auto !important;
        min-width: 0;
      }
      .nav-links::-webkit-scrollbar { display: none; }
      .nav-links a {
        flex: 0 0 auto !important;
        width: auto !important;
        min-width: 0;
        max-width: calc((100% - 16px) / 3);
        scroll-snap-align: center;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        transition: max-width .35s ease, background .25s, color .25s;
      }
      /* التبويب النشط ياخد مساحته كاملة على قد النص */
      .nav-links a.on, .nav-links a.active, .nav-links a[aria-current] {
        max-width: 85vw;
        text-overflow: clip;
      }
    }
  `;
  const st = document.createElement("style");
  st.id = "nav-behavior-style";
  st.textContent = css;
  document.head.appendChild(st);

  function setup() {
    const header = document.querySelector("header");
    const nav = document.querySelector("nav");
    if (!header || !nav) return false;

    // لو الـ nav برّه الهيدر، ندخله جواه عشان يثبت معاه
    if (!header.contains(nav)) header.appendChild(nav);

    const links = nav.querySelector(".nav-links");
    if (!links) return false; // account-ui.js بيعمله، هنحاول تاني

    const ACTIVE = "a.on, a.active, a[aria-current]";

    function centerActive() {
      if (window.innerWidth > 759) return;
      const a = links.querySelector(ACTIVE);
      if (!a) return;
      const left = a.offsetLeft - links.clientWidth / 2 + a.offsetWidth / 2;
      links.scrollTo({ left: left, behavior: "smooth" });
    }

    new MutationObserver(centerActive).observe(links, {
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "aria-current"]
    });
    links.addEventListener("click", function () { setTimeout(centerActive, 50); });
    // إعادة التوسيط بعد انتهاء حركة توسّع التبويب
    links.addEventListener("transitionend", function (e) {
      if (e.propertyName === "max-width") centerActive();
    });
    window.addEventListener("resize", centerActive);
    setTimeout(centerActive, 150);
    return true;
  }

  function boot() {
    if (setup()) return;
    const mo = new MutationObserver(function () { if (setup()) mo.disconnect(); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 8000);
  }


  /* =====================================================================
     صفحات الأنشطة (الخريطة) — تعديلات الموبايل فقط، الكمبيوتر بدون أي تغيير
     ===================================================================== */
  function initActivityMobile() {
    const frame = document.querySelector(".explorer-frame");
    const wrap = document.getElementById("mapWrapper");
    const svg = document.getElementById("realWorldSvg");
    const tray = document.getElementById("tray-container");
    if (!frame || !wrap || !svg || !tray || window.__activityMobileInit) return;
    window.__activityMobileInit = true;

    const MQ = "(max-width:768px), (pointer:coarse) and (max-width:1024px)";

    const css = `
      .fs-open-btn, #fs-toolbar { display: none; }

      @media ${MQ} {
        /* ---------- 1) النيف بار: خط مستقيم زي الكمبيوتر ---------- */
        header nav .in {
          display: grid !important;
          grid-template-columns: auto minmax(0,1fr) auto !important;
          align-items: center !important;
          gap: 8px !important;
          padding: 6px 10px !important;
          min-height: 52px !important;
          flex-wrap: nowrap !important;
        }
        header nav .in .nav-account { order: 0 !important; margin: 0 !important; }
        header nav .in .nav-left {
          position: static !important; transform: none !important;
          order: 0 !important; width: auto !important; justify-self: center;
        }
        header nav .in .nav-right {
          justify-self: start; gap: 6px !important; flex-wrap: nowrap !important;
        }
        header nav .nav-badge { padding: 4px 14px !important; font-size: .8rem !important; }
        header nav .nav-reset-btn { padding: 4px 10px !important; font-size: .74rem !important; }
        header nav #score-readout {
          display: flex; flex-direction: column; line-height: 1.35;
          font-size: .66rem !important;
        }
        header nav #score-readout > span:nth-child(2) { display: none; }

        /* ---------- 2) القائمة أصغر وأرتب ---------- */
        #continents-tray { gap: 8px !important; }
        #continents-tray button { padding: 6px 12px; font-size: .8rem; }

        /* ---------- 3) زر ملء الشاشة ---------- */
        .fs-open-btn {
          display: flex; align-items: center; justify-content: center; gap: 8px;
          width: 100%; padding: 10px 14px; border: 0; border-radius: 16px;
          background: var(--copper, #c8825a); color: #2a150b;
          font-family: inherit; font-size: .9rem; font-weight: 800; cursor: pointer;
        }
        .fs-open-btn:active { background: var(--gold, #f0b44c); }
      }

      /* ---------- وضع ملء الشاشة (يعتمد على الكلاس مش على media) ---------- */
      body.mfs { overflow: hidden !important; }
      body.mfs .fs-open-btn { display: none !important; }
      body.mfs .explorer-frame {
        position: fixed !important; inset: 0; z-index: 2147483000;
        margin: 0 !important; border-radius: 0 !important; padding: 8px !important;
        display: grid; gap: 8px;
        grid-template-columns: minmax(150px, 25%) minmax(0, 1fr);
        grid-template-rows: auto minmax(0, 1fr) auto;
        background: #2e1a10; box-shadow: none; overflow: hidden;
      }
      body.mfs .explorer-frame::before, body.mfs .explorer-frame::after { display: none; }
      body.mfs .explorer-frame > * { margin: 0 !important; }
      body.mfs #fs-toolbar {
        display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
        grid-column: 1 / -1; grid-row: 1;
        padding: 4px 6px; color: var(--sand, #f3dcb8); font-weight: 700; font-size: .8rem;
      }
      #fs-toolbar button {
        border: 1px solid var(--copper, #c8825a); background: rgba(0,0,0,.25);
        color: var(--sand, #f3dcb8); border-radius: 12px; padding: 4px 12px;
        font-family: inherit; font-weight: 800; font-size: .85rem; cursor: pointer;
      }
      #fs-toolbar button.fs-close { background: var(--copper, #c8825a); color: #2a150b; }
      #fs-toolbar .fs-score { color: var(--gold, #f0b44c); font-variant-numeric: tabular-nums; }
      #fs-toolbar .fs-zoom { display: flex; gap: 6px; margin-inline-start: auto; }
      #fs-toolbar .fs-hint { display: none; width: 100%; font-size: .72rem; color: var(--mute, #c9ae94); }
      @media (orientation: portrait) { body.mfs #fs-toolbar .fs-hint { display: block; } }

      body.mfs #tray-container {
        grid-column: 1; grid-row: 2 / span 2; overflow-y: auto; min-height: 0; padding: 8px !important;
      }
      body.mfs #continents-tray {
        flex-direction: column !important; flex-wrap: nowrap !important;
        align-items: stretch !important; gap: 8px !important;
      }
      body.mfs #continents-tray button {
        width: 100%; justify-content: space-between; white-space: normal;
        font-size: .82rem; padding: 8px 10px; text-align: right;
      }
      body.mfs #mapWrapper {
        grid-column: 2; grid-row: 2; display: flex; min-height: 0;
        overflow: auto !important; direction: ltr; border-radius: 12px;
        -webkit-overflow-scrolling: touch;
      }
      body.mfs #realWorldSvg { flex: none; margin: auto; max-height: none !important; }
      body.mfs #feedback-banner {
        grid-column: 2; grid-row: 3; min-height: 34px !important;
        padding: 6px 10px !important; font-size: .74rem !important;
      }
      body.mfs .explorer-frame:has(#tray-container.hidden) { grid-template-columns: minmax(0, 1fr); }
      body.mfs .explorer-frame:has(#tray-container.hidden) #mapWrapper,
      body.mfs .explorer-frame:has(#tray-container.hidden) #feedback-banner { grid-column: 1 / -1; }
      body.mfs #completion-banner {
        position: fixed; left: 10px; right: 10px; bottom: 10px; z-index: 2147483300;
      }
      body.mfs #drag-ghost { z-index: 2147483600 !important; }
    `;
    const st = document.createElement("style");
    st.id = "activity-mobile-style";
    st.textContent = css;
    document.head.appendChild(st);

    // ---- شريط الأدوات داخل وضع ملء الشاشة ----
    const bar = document.createElement("div");
    bar.id = "fs-toolbar";
    bar.innerHTML =
      '<button type="button" class="fs-close" id="fsClose">✕ إغلاق</button>' +
      '<span class="fs-score" id="fsScore"></span>' +
      '<div class="fs-zoom"><button type="button" id="fsZoomOut" aria-label="تصغير">−</button>' +
      '<button type="button" id="fsZoomIn" aria-label="تكبير">+</button></div>' +
      '<span class="fs-hint">🔄 دوّر الموبايل بالعرض للحصول على خريطة أكبر</span>';
    frame.insertBefore(bar, frame.firstChild);

    // ---- زر الدخول ----
    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "fs-open-btn";
    openBtn.id = "fsOpen";
    openBtn.innerHTML = "<span>⛶</span><span>افتح الخريطة بملء الشاشة</span>";
    frame.insertBefore(openBtn, wrap);

    // ---- مزامنة النتيجة ----
    const readout = document.getElementById("score-readout");
    const fsScore = document.getElementById("fsScore");
    function syncScore() {
      if (readout && fsScore) fsScore.textContent = readout.textContent.replace(/\s+/g, " ").trim();
    }
    if (readout) {
      new MutationObserver(syncScore).observe(readout, { subtree: true, childList: true, characterData: true });
    }
    syncScore();

    // ---- الحجم والتكبير ----
    const RATIO = 520 / 1000; // viewBox 1000x520
    let zoom = 1, fsOn = false, viaApi = false;

    function fit(keepCenter) {
      if (!fsOn) return;
      const cw = wrap.clientWidth, ch = wrap.clientHeight;
      if (!cw || !ch) return;
      let cx = 0.5, cy = 0.5;
      if (keepCenter && svg.clientWidth && svg.clientHeight) {
        cx = (wrap.scrollLeft + cw / 2) / svg.clientWidth;
        cy = (wrap.scrollTop + ch / 2) / svg.clientHeight;
      }
      const base = Math.min(ch, cw * RATIO);
      const h = base * zoom;
      svg.style.height = h + "px";
      svg.style.width = h / RATIO + "px";
      if (keepCenter) {
        wrap.scrollLeft = cx * svg.clientWidth - cw / 2;
        wrap.scrollTop = cy * svg.clientHeight - ch / 2;
      }
    }
    function setZoom(z) {
      zoom = Math.max(1, Math.min(3.5, z));
      fit(true);
    }

    function enter() {
      if (fsOn) return;
      fsOn = true;
      zoom = 1;
      document.body.classList.add("mfs");
      try {
        const el = document.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) {
          const r = req.call(el);
          viaApi = true;
          if (r && r.then) {
            r.then(function () {
              if (screen.orientation && screen.orientation.lock) {
                screen.orientation.lock("landscape").catch(function () {});
              }
            }).catch(function () { viaApi = false; });
          }
        }
      } catch (e) { viaApi = false; }
      requestAnimationFrame(function () { fit(false); });
      setTimeout(function () { fit(false); }, 350);
    }

    function exit() {
      if (!fsOn) return;
      fsOn = false;
      document.body.classList.remove("mfs");
      svg.style.height = "";
      svg.style.width = "";
      try {
        if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
        if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
      } catch (e) {}
      viaApi = false;
    }

    openBtn.addEventListener("click", enter);
    document.getElementById("fsClose").addEventListener("click", exit);
    document.getElementById("fsZoomIn").addEventListener("click", function () { setZoom(zoom * 1.4); });
    document.getElementById("fsZoomOut").addEventListener("click", function () { setZoom(zoom / 1.4); });
    document.addEventListener("fullscreenchange", function () {
      if (fsOn && viaApi && !document.fullscreenElement) exit();
    });
    window.addEventListener("resize", function () { fit(true); });
    window.addEventListener("orientationchange", function () { setTimeout(function () { fit(false); }, 300); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") exit(); });

    // أثناء ملء الشاشة: تجاهل الإفلات فوق أي مكان خارج الخريطة
    function patchHitTest() {
      const orig = window.clientToSvgPoint;
      if (typeof orig !== "function" || orig.__patched) return;
      const patched = function (x, y) {
        if (document.body.classList.contains("mfs")) {
          const r = wrap.getBoundingClientRect();
          if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
        }
        return orig(x, y);
      };
      patched.__patched = true;
      window.clientToSvgPoint = patched;
    }
    if (document.readyState === "complete") patchHitTest();
    else window.addEventListener("load", patchHitTest);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  function bootActivity() {
    initActivityMobile();
    if (!window.__activityMobileInit) {
      const mo = new MutationObserver(function () { initActivityMobile(); if (window.__activityMobileInit) mo.disconnect(); });
      mo.observe(document.documentElement, { childList: true, subtree: true });
      setTimeout(function () { mo.disconnect(); }, 8000);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootActivity);
  else bootActivity();
})();
