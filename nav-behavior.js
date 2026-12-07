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

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
