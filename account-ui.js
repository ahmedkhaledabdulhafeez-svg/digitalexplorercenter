(function () {
  if (window.__explorerAccountUIInitialized) return;
  window.__explorerAccountUIInitialized = true;

  function resolveRootPrefix() {
    const pathname = decodeURIComponent(window.location.pathname || "/");
    const cleanPath = pathname.replace(/^\/+|\/+$/g, "");
    if (!cleanPath) return "./";
    const segments = cleanPath.split("/");
    const isFile =
      !pathname.endsWith("/") && /\.[a-zA-Z0-9]+$/.test(segments[segments.length - 1]);
    const folderDepth = isFile ? Math.max(0, segments.length - 1) : segments.length;
    if (folderDepth <= 0) return "./";
    return "../".repeat(folderDepth);
  }

  const rootPrefix = resolveRootPrefix();
  let latestProgressData = {
    completedIds: [],
    completedDetails: {},
    totalActivities: 12,
    percentage: 0
  };
  let activeSectionFilter = "الكل";
  let eventsBound = false;
  let scrollSpyBound = false;

  if (!document.getElementById("explorer-account-ui-style")) {
    const styleEl = document.createElement("style");
    styleEl.id = "explorer-account-ui-style";
    styleEl.textContent = `
      nav .in.has-nav-links {
        max-width: 1240px;
        margin: auto;
        padding: 0 20px;
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        gap: 12px;
        overflow: visible !important;
        position: relative;
      }
      nav .in.has-nav-links .nav-account {
        order: -1 !important;
        margin-inline-end: 0 !important;
      }
      nav .in.has-nav-links .nav-links {
        order: 1 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center;
        gap: 6px;
        min-width: 0;
        flex: 1 1 auto;
        scroll-behavior: smooth;
      }
      .nav-account {
        position: relative;
        z-index: 95;
        flex: 0 0 auto !important;
        flex-shrink: 0 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        visibility: visible !important;
        opacity: 1 !important;
      }
      .account-trigger {
        width: 40px;
        height: 40px;
        min-width: 40px;
        min-height: 40px;
        padding: 0;
        border-radius: 50%;
        border: 2px solid var(--gold, #f0b44c);
        background: radial-gradient(circle at top, #5c3622, #24130b);
        color: var(--gold, #f0b44c);
        display: grid;
        place-items: center;
        font-family: 'Cairo', sans-serif;
        font-size: .95rem;
        font-weight: 800;
        cursor: pointer;
        transition: .25s;
        box-shadow: 0 0 0 2px rgba(200, 130, 90, .35), 0 4px 12px rgba(0, 0, 0, .35);
        overflow: hidden;
        visibility: visible !important;
        opacity: 1 !important;
      }
      .account-trigger:hover {
        transform: scale(1.06);
        border-color: var(--sand, #f3dcb8);
      }
      .account-trigger img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center;
        border-radius: 50%;
        display: block;
      }

      /* إبراز الرابط النشط أثناء التمرير */
      .nav-links a.explorer-spy-active,
      nav a.explorer-spy-active {
        color: var(--gold, #f0b44c) !important;
        background: rgba(240, 180, 76, .16) !important;
        border-radius: 999px;
        box-shadow: inset 0 0 0 1px rgba(240, 180, 76, .45);
        transition: color .2s ease, background-color .2s ease, box-shadow .2s ease;
      }

      .account-menu {
        position: fixed;
        top: 64px;
        right: 14px;
        width: min(330px, calc(100vw - 28px));
        max-height: calc(100vh - 90px);
        overflow-y: auto;
        overflow-x: hidden;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        touch-action: pan-y;
        background: var(--panel, #3a2116);
        border: 1.5px solid var(--copper, #c8825a);
        border-radius: 18px;
        box-shadow: 0 18px 40px rgba(0, 0, 0, .72);
        padding: 14px 12px;
        display: none;
        z-index: 9990;
        font-family: 'Cairo', sans-serif;
        direction: rtl;
        color: var(--text, #f6e8d4);
      }
      .account-menu.open {
        display: block;
        animation: explorerMenuPop .2s ease;
      }
      @keyframes explorerMenuPop {
        from { opacity: 0; transform: translateY(-6px) scale(.98); }
        to { opacity: 1; transform: none; }
      }

      .account-hero-box {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 8px;
        padding-bottom: 10px;
        margin-bottom: 10px;
        border-bottom: 1px dashed var(--line, rgba(224, 160, 110, .22));
      }
      .account-big-avatar {
        width: 88px;
        height: 88px;
        border-radius: 50%;
        border: 2.5px solid var(--gold, #f0b44c);
        background: radial-gradient(circle at top, #5c3622, #24130b);
        color: var(--gold, #f0b44c);
        display: grid;
        place-items: center;
        font-size: 2rem;
        font-weight: 800;
        overflow: hidden;
        box-shadow: 0 6px 20px rgba(0, 0, 0, .45);
      }
      .account-big-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center;
        border-radius: 50%;
        display: block;
      }
      .account-menu-name {
        font-size: .94rem;
        font-weight: 800;
        color: var(--gold, #f0b44c);
        word-break: break-word;
        text-align: center;
      }

      .account-progress-box {
        padding: 10px 12px;
        border-radius: 14px;
        background: rgba(0, 0, 0, .25);
        border: 1px solid rgba(240, 180, 76, .28);
        margin-bottom: 10px;
      }
      .account-progress-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 6px;
      }
      .account-progress-title {
        font-size: .8rem;
        font-weight: 800;
        color: var(--sand, #f3dcb8);
      }
      .account-progress-percent {
        font-size: .88rem;
        font-weight: 800;
        color: var(--gold, #f0b44c);
      }
      .account-progress-bar {
        width: 100%;
        height: 8px;
        border-radius: 999px;
        background: rgba(255, 255, 255, .1);
        overflow: hidden;
        margin-bottom: 6px;
      }
      .account-progress-fill {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: linear-gradient(90deg, var(--copper, #c8825a), var(--gold, #f0b44c));
        transition: width .35s ease;
      }
      .account-progress-meta {
        font-size: .74rem;
        font-weight: 700;
        color: var(--mute, #c9ae94);
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
      }
      .account-details-btn {
        width: 100%;
        padding: 7px 10px;
        border-radius: 10px;
        border: 1px solid rgba(240, 180, 76, .55);
        background: rgba(240, 180, 76, .14);
        color: var(--gold, #f0b44c);
        font-family: 'Cairo', sans-serif;
        font-size: .8rem;
        font-weight: 800;
        cursor: pointer;
        transition: .2s;
      }
      .account-details-btn:hover {
        background: var(--gold, #f0b44c);
        color: #2a150b;
      }

      .progress-modal-ov {
        position: fixed;
        inset: 0;
        z-index: 99995;
        background: rgba(18, 9, 5, .86);
        backdrop-filter: blur(8px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 18px;
        overflow-y: auto;
        font-family: 'Cairo', sans-serif;
        direction: rtl;
        color: var(--text, #f6e8d4);
      }
      .progress-modal-ov.open {
        display: flex;
        animation: explorerMenuPop .22s ease;
      }
      .progress-modal-box {
        position: relative;
        width: min(860px, 100%);
        max-height: 86vh;
        overflow-y: auto;
        background: linear-gradient(160deg, #42251a, #2c180f);
        border: 1.5px solid var(--gold, #f0b44c);
        border-radius: 24px;
        padding: 24px 22px;
        box-shadow: 0 28px 80px rgba(0, 0, 0, .75);
        margin: auto;
      }
      .progress-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding-bottom: 14px;
        margin-bottom: 16px;
        border-bottom: 1px solid rgba(224, 160, 110, .24);
      }
      .progress-modal-head h3 {
        margin: 0;
        font-size: 1.2rem;
        font-weight: 800;
        color: var(--gold, #f0b44c);
      }
      .progress-modal-close {
        width: 36px;
        height: 36px;
        border-radius: 12px;
        border: 1px solid rgba(224, 160, 110, .3);
        background: rgba(0, 0, 0, .28);
        color: var(--sand, #f3dcb8);
        font-size: 1.3rem;
        cursor: pointer;
        display: grid;
        place-items: center;
      }
      .progress-modal-close:hover {
        border-color: var(--gold, #f0b44c);
        color: var(--gold, #f0b44c);
      }
      .progress-summary-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 12px;
        margin-bottom: 16px;
      }
      .progress-stat-card {
        background: rgba(0, 0, 0, .25);
        border: 1px solid rgba(224, 160, 110, .22);
        border-radius: 16px;
        padding: 12px 14px;
        text-align: center;
      }
      .progress-stat-card b {
        display: block;
        font-size: 1.25rem;
        color: var(--gold, #f0b44c);
        font-weight: 800;
      }
      .progress-stat-card span {
        font-size: .78rem;
        color: var(--mute, #c9ae94);
      }
      .progress-filters {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 14px;
      }
      .progress-filter-btn {
        padding: 6px 14px;
        border-radius: 999px;
        border: 1px solid rgba(224, 160, 110, .32);
        background: rgba(0, 0, 0, .22);
        color: var(--sand, #f3dcb8);
        font-family: 'Cairo', sans-serif;
        font-size: .8rem;
        font-weight: 700;
        cursor: pointer;
      }
      .progress-filter-btn.active {
        background: var(--gold, #f0b44c);
        color: #2a150b;
        border-color: var(--gold, #f0b44c);
      }
      .progress-records-list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .progress-record-card {
        background: rgba(0, 0, 0, .25);
        border: 1px solid rgba(224, 160, 110, .24);
        border-radius: 18px;
        padding: 14px 16px;
      }
      .progress-record-top {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 6px;
      }
      .progress-record-title {
        font-size: .98rem;
        font-weight: 800;
        color: var(--sand, #f3dcb8);
      }
      .progress-record-score {
        padding: 3px 12px;
        border-radius: 999px;
        background: rgba(240, 180, 76, .16);
        border: 1px solid rgba(240, 180, 76, .45);
        color: var(--gold, #f0b44c);
        font-size: .82rem;
        font-weight: 800;
      }
      .progress-record-sub {
        font-size: .78rem;
        color: var(--mute, #c9ae94);
        margin-bottom: 8px;
      }
      .progress-answers-box {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding-top: 8px;
        border-top: 1px dashed rgba(224, 160, 110, .2);
      }
      .progress-answer-row {
        font-size: .8rem;
        padding: 6px 10px;
        border-radius: 10px;
        background: rgba(255, 255, 255, .04);
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 6px;
      }
      .ans-ok { color: #6fc2a8; font-weight: 700; }
      .ans-bad { color: #ff8a80; font-weight: 700; }

      .menu-action-item {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 8px 12px;
        border: 1px solid var(--line, rgba(224, 160, 110, .22));
        border-radius: 12px;
        background: rgba(0, 0, 0, .22);
        color: var(--sand, #f3dcb8);
        font-family: 'Cairo', sans-serif;
        font-size: .84rem;
        font-weight: 700;
        cursor: pointer;
        transition: .2s;
        margin-bottom: 10px;
      }
      .menu-action-item:hover {
        background: rgba(240, 180, 76, .16);
        color: var(--gold, #f0b44c);
        border-color: var(--gold, #f0b44c);
      }

      .student-form {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px;
        border-radius: 14px;
        background: rgba(0, 0, 0, .22);
        border: 1px solid var(--line, rgba(224, 160, 110, .22));
      }
      .student-field {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .student-field label {
        font-size: .75rem;
        font-weight: 700;
        color: var(--mute, #c9ae94);
      }
      .student-field input {
        width: 100%;
        padding: 7px 10px;
        border-radius: 10px;
        border: 1px solid var(--line, rgba(224, 160, 110, .22));
        background: rgba(46, 26, 16, .85);
        color: var(--text, #f6e8d4);
        font-family: 'Cairo', sans-serif;
        font-size: .82rem;
        outline: none;
      }
      .student-field input:focus {
        border-color: var(--gold, #f0b44c);
      }
      .student-row-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .save-profile-btn {
        width: 100%;
        padding: 8px 12px;
        border: none;
        border-radius: 12px;
        background: var(--copper, #c8825a);
        color: #2a150b;
        font-family: 'Cairo', sans-serif;
        font-size: .84rem;
        font-weight: 800;
        cursor: pointer;
        transition: .2s;
        margin-top: 2px;
      }
      .save-profile-btn:hover {
        background: var(--gold, #f0b44c);
      }
      .save-profile-btn:disabled {
        opacity: .65;
        cursor: not-allowed;
      }
      .profile-status {
        font-size: .76rem;
        font-weight: 700;
        text-align: center;
        min-height: 16px;
        color: var(--gold, #f0b44c);
      }

      .logout-item {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 9px 12px;
        border: 1px solid rgba(255, 77, 77, .45);
        border-radius: 12px;
        background: rgba(220, 38, 38, .18);
        color: #ff5252;
        font-family: 'Cairo', sans-serif;
        font-size: .86rem;
        font-weight: 800;
        cursor: pointer;
        transition: .2s;
        margin-top: 10px;
        text-align: center;
      }
      .logout-item:hover,
      .logout-item:focus-visible {
        background: rgba(220, 38, 38, .32);
        color: #ff6b6b;
        border-color: #ff5252;
      }

      @media (max-width: 759px) {
        nav .in.has-nav-links {
          justify-content: flex-start !important;
          padding: 0 10px !important;
          gap: 8px;
          overflow: visible !important;
        }
        nav .in.has-nav-links .nav-account {
          order: -1 !important;
          flex: 0 0 auto !important;
          flex-shrink: 0 !important;
          margin-inline-end: 0 !important;
        }
        nav .in.has-nav-links .nav-links {
          order: 1 !important;
          justify-content: flex-start !important;
          gap: 8px;
          overflow-x: auto;
          scrollbar-width: none;
          -webkit-overflow-scrolling: touch;
          flex: 1 1 auto;
          min-width: 0;
          scroll-snap-type: x mandatory;
        }
        nav .in.has-nav-links .nav-links::-webkit-scrollbar {
          display: none;
        }
        nav .in.has-nav-links .nav-links a {
          flex: 0 0 auto;
          scroll-snap-align: center;
        }
        .account-trigger {
          width: 36px;
          height: 36px;
          min-width: 36px;
          min-height: 36px;
          font-size: .88rem;
        }
      }
    `;
    document.head.appendChild(styleEl);
  }

  let savedName = "";
  let savedPhoto = "";
  let savedProfile = null;

  function readCachedProfile() {
    try {
      const uid = window.__explorerUid || "";
      const raw =
        (uid && localStorage.getItem("explorerStudentProfile_" + uid)) ||
        localStorage.getItem("explorerStudentProfile") ||
        sessionStorage.getItem("explorerStudentProfile") ||
        "";
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  }

  try {
    savedName =
      localStorage.getItem("explorerUserName") ||
      sessionStorage.getItem("explorerUserName") ||
      "";
    savedPhoto =
      localStorage.getItem("explorerUserPhoto") ||
      sessionStorage.getItem("explorerUserPhoto") ||
      "";
    savedProfile = readCachedProfile();
  } catch (e) {}

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderIntoCircle(el, photoUrl, fallbackLetter) {
    if (!el) return;
    if (photoUrl) {
      const img = document.createElement("img");
      img.src = photoUrl;
      img.alt = "صورة الحساب";
      img.referrerPolicy = "no-referrer";
      img.onerror = function () {
        el.textContent = fallbackLetter || "👤";
      };
      el.innerHTML = "";
      el.appendChild(img);
    } else if (fallbackLetter) {
      el.textContent = fallbackLetter;
    } else {
      el.textContent = "👤";
    }
  }

  function applyAvatar(photoUrl, fallbackName) {
    const trigger = document.getElementById("accountTrigger");
    const bigAvatar = document.getElementById("accountBigAvatar");
    const uploadPhotoBtn = document.getElementById("uploadPhotoBtn");
    const labelName = fallbackName || savedName;
    const letter = labelName ? labelName.trim().charAt(0).toUpperCase() : "";
    renderIntoCircle(trigger, photoUrl, letter);
    renderIntoCircle(bigAvatar, photoUrl, letter);
    if (uploadPhotoBtn) {
      uploadPhotoBtn.textContent = photoUrl ? "🖼️ تغيير الصورة" : "🖼️ إضافة صورة";
    }
  }

  window.__setExplorerAccountUI = function (newName, newPhoto, profileData) {
    const displayLabel = (profileData && profileData.nameAr) || newName || savedName;
    if (displayLabel) {
      savedName = displayLabel;
      const menuName = document.getElementById("accountMenuName");
      if (menuName) menuName.textContent = displayLabel;
    }
    if (typeof newPhoto === "string" && newPhoto) {
      savedPhoto = newPhoto;
    }
    if (profileData) {
      savedProfile = profileData;
      const nameArInput = document.getElementById("nameArInput");
      const nameEnInput = document.getElementById("nameEnInput");
      const gradeInput = document.getElementById("gradeInput");
      const semesterInput = document.getElementById("semesterInput");
      const sectionInput = document.getElementById("sectionInput");
      if (nameArInput && typeof profileData.nameAr === "string") nameArInput.value = profileData.nameAr;
      if (nameEnInput && typeof profileData.nameEn === "string") nameEnInput.value = profileData.nameEn;
      if (gradeInput && typeof profileData.grade === "string") gradeInput.value = profileData.grade;
      if (semesterInput && typeof profileData.semester === "string") semesterInput.value = profileData.semester;
      if (sectionInput && typeof profileData.section === "string") sectionInput.value = profileData.section;
    }
    applyAvatar(savedPhoto, savedName);
  };

  /* شريط التنقل التفاعلي عند التمرير (Scroll-Spy + تمرير الرابط النشط أفقياً) */
  function setupInteractiveNavScrollSpy() {
    if (scrollSpyBound) return;
    const navLinksContainer =
      document.querySelector(".nav-links") ||
      document.querySelector("header nav .in") ||
      document.querySelector("nav");
    if (!navLinksContainer) return;

    const anchorLinks = Array.from(navLinksContainer.querySelectorAll('a[href^="#"]'));
    if (!anchorLinks.length) return;

    const sectionPairs = anchorLinks
      .map((link) => {
        const hash = link.getAttribute("href");
        if (!hash || hash.length < 2) return null;
        const target = document.querySelector(hash);
        if (!target) return null;
        return { link, target, id: hash.slice(1) };
      })
      .filter(Boolean);

    if (!sectionPairs.length) return;
    scrollSpyBound = true;

    let lastActiveLink = null;
    let isClickScrolling = false;
    let clickScrollTimer = null;

    function scrollLinkIntoHorizontalView(linkEl) {
      if (!linkEl) return;
      const container = linkEl.closest(".nav-links") || linkEl.parentElement;
      if (!container) return;
      if (container.scrollWidth <= container.clientWidth + 2) return;

      const linkRect = linkEl.getBoundingClientRect();
      const contRect = container.getBoundingClientRect();
      const offsetCenter =
        linkRect.left - contRect.left - (contRect.width / 2 - linkRect.width / 2);
      container.scrollTo({
        left: container.scrollLeft + offsetCenter,
        behavior: "smooth"
      });
    }

    function setActiveSpyLink(activeItem) {
      if (!activeItem) return;
      sectionPairs.forEach((item) => {
        const isCurrent = item === activeItem;
        item.link.classList.toggle("explorer-spy-active", isCurrent);
        if (isCurrent) {
          item.link.setAttribute("aria-current", "location");
        } else if (item.link.getAttribute("aria-current") === "location") {
          item.link.removeAttribute("aria-current");
        }
      });
      if (lastActiveLink !== activeItem.link) {
        lastActiveLink = activeItem.link;
        scrollLinkIntoHorizontalView(activeItem.link);
      }
    }

    anchorLinks.forEach((link) => {
      link.addEventListener("click", function (e) {
        const hash = link.getAttribute("href");
        if (!hash || hash.length < 2) return;
        const target = document.querySelector(hash);
        if (!target) return;
        e.preventDefault();

        const matched = sectionPairs.find((p) => p.link === link);
        if (matched) setActiveSpyLink(matched);

        isClickScrolling = true;
        clearTimeout(clickScrollTimer);
        const navHeight =
          (document.querySelector("header nav") || document.querySelector("nav"))?.offsetHeight || 64;
        const topOffset =
          target.getBoundingClientRect().top + window.scrollY - navHeight - 14;
        window.scrollTo({
          top: Math.max(0, topOffset),
          behavior: "smooth"
        });

        clickScrollTimer = setTimeout(() => {
          isClickScrolling = false;
          updateActiveOnScroll();
        }, 700);
      });
    });

    function updateActiveOnScroll() {
      if (isClickScrolling) return;
      const navHeight =
        (document.querySelector("header nav") || document.querySelector("nav"))?.offsetHeight || 64;
      const triggerY = window.scrollY + navHeight + 90;

      let currentItem = sectionPairs[0];
      for (let i = 0; i < sectionPairs.length; i++) {
        const item = sectionPairs[i];
        const rect = item.target.getBoundingClientRect();
        const absTop = rect.top + window.scrollY;
        if (absTop <= triggerY) {
          currentItem = item;
        } else {
          break;
        }
      }

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
        currentItem = sectionPairs[sectionPairs.length - 1];
      }

      if (currentItem) setActiveSpyLink(currentItem);
    }

    let ticking = false;
    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          window.requestAnimationFrame(function () {
            updateActiveOnScroll();
            ticking = false;
          });
          ticking = true;
        }
      },
      { passive: true }
    );

    updateActiveOnScroll();
  }

  function renderProgressModalContent() {
    const summaryGrid = document.getElementById("progressSummaryGrid");
    const recordsList = document.getElementById("progressRecordsList");
    if (!summaryGrid || !recordsList) return;

    const completedIds = Array.isArray(latestProgressData?.completedIds)
      ? latestProgressData.completedIds
      : [];
    const total = Math.max(1, Number(latestProgressData?.totalActivities) || 12);
    const done = Math.min(total, completedIds.length);
    const pct =
      typeof latestProgressData?.percentage === "number"
        ? latestProgressData.percentage
        : Math.round((done / total) * 100);
    const details = latestProgressData?.completedDetails || {};

    const allEntries = completedIds.map((id) => details[id] || { id: id, title: id, section: "عام" });
    const scoredEntries = allEntries.filter(
      (item) => typeof item.score === "number" && !Number.isNaN(item.score)
    );
    const avgScore = scoredEntries.length
      ? Math.round(
          scoredEntries.reduce((acc, item) => {
            const maxS = Number(item.maxScore) > 0 ? Number(item.maxScore) : 10;
            return acc + (Number(item.score) / maxS) * 100;
          }, 0) / scoredEntries.length
        ) + "%"
      : "—";

    summaryGrid.innerHTML = `
      <div class="progress-stat-card"><b>${pct}%</b><span>نسبة الإنجاز الكلية</span></div>
      <div class="progress-stat-card"><b>${done} / ${total}</b><span>الأنشطة المجتازة</span></div>
      <div class="progress-stat-card"><b>${avgScore}</b><span>متوسط النتائج</span></div>
    `;

    const filtered = allEntries.filter((item) => {
      if (activeSectionFilter === "الكل") return true;
      const sec = item.section || "عام";
      if (activeSectionFilter === "أخرى") {
        return sec !== "الجغرافيا" && sec !== "التاريخ";
      }
      return sec.includes(activeSectionFilter);
    });

    if (!filtered.length) {
      recordsList.innerHTML = `<div class="progress-record-card"><div class="progress-record-title">لا توجد أنشطة مسجلة في هذا القسم حتى الآن.</div></div>`;
      return;
    }

    recordsList.innerHTML = filtered
      .slice()
      .reverse()
      .map((item) => {
        const hasScore = typeof item.score === "number" && !Number.isNaN(item.score);
        const scoreLabel = hasScore
          ? `النتيجة: ${item.score}${item.maxScore ? " / " + item.maxScore : ""}`
          : "مكتمل";
        const subMeta = [
          item.section ? `القسم: ${escapeHtml(item.section)}` : "",
          item.lesson ? `الدرس: ${escapeHtml(item.lesson)}` : ""
        ]
          .filter(Boolean)
          .join(" • ");

        const answersHtml =
          Array.isArray(item.answers) && item.answers.length
            ? `<div class="progress-answers-box">${item.answers
                .map((ans) => {
                  const isCorrect = ans.correct === true;
                  return `<div class="progress-answer-row">
                  <span><b>السؤال:</b> ${escapeHtml(ans.question || "")}</span>
                  <span class="${isCorrect ? "ans-ok" : "ans-bad"}">${isCorrect ? "✔" : "✘"} ${escapeHtml(ans.chosen ?? ans.answer ?? "")}</span>
                </div>`;
                })
                .join("")}</div>`
            : "";

        return `
          <div class="progress-record-card">
            <div class="progress-record-top">
              <div class="progress-record-title">${escapeHtml(item.title || item.id)}</div>
              <div class="progress-record-score">${escapeHtml(scoreLabel)}</div>
            </div>
            ${subMeta ? `<div class="progress-record-sub">${subMeta}</div>` : ""}
            ${answersHtml}
          </div>
        `;
      })
      .join("");
  }

  function openProgressModal() {
    renderProgressModalContent();
    const modalEl = document.getElementById("explorerProgressModal");
    if (modalEl) {
      modalEl.classList.add("open");
      document.body.style.overflow = "hidden";
    }
  }

  function closeProgressModal() {
    const modalEl = document.getElementById("explorerProgressModal");
    if (modalEl) {
      modalEl.classList.remove("open");
      document.body.style.overflow = "";
    }
  }

  function renderProgressUI(progressData) {
    latestProgressData = Object.assign({}, latestProgressData, progressData || {});

    const pctEl = document.getElementById("accountProgressPercent");
    const fillEl = document.getElementById("accountProgressFill");
    const countEl = document.getElementById("accountProgressCount");
    const badgeEl = document.getElementById("accountProgressBadge");
    if (!pctEl || !fillEl || !countEl || !badgeEl) return;

    const completedIds = Array.isArray(latestProgressData.completedIds)
      ? latestProgressData.completedIds
      : [];
    const total = Math.max(1, Number(latestProgressData.totalActivities) || 12);
    const done = Math.min(total, completedIds.length);
    const pct =
      typeof latestProgressData.percentage === "number"
        ? Math.max(0, Math.min(100, latestProgressData.percentage))
        : Math.round((done / total) * 100);

    pctEl.textContent = pct + "%";
    fillEl.style.width = pct + "%";
    countEl.textContent = done + " / " + total + " نشاط مكتمل";

    if (pct === 100) badgeEl.textContent = "🏆 أتممت المنصة";
    else if (pct >= 60) badgeEl.textContent = "⭐ متفوق";
    else if (pct >= 25) badgeEl.textContent = "🚀 في تقدم";
    else badgeEl.textContent = "🌱 بداية الرحلة";

    const modalEl = document.getElementById("explorerProgressModal");
    if (modalEl && modalEl.classList.contains("open")) {
      renderProgressModalContent();
    }
  }

  function compressImageToDataUrl(file, maxSize, quality, cb) {
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        let w = img.width;
        let h = img.height;
        if (w > maxSize || h > maxSize) {
          if (w > h) {
            h = Math.round((h * maxSize) / w);
            w = maxSize;
          } else {
            w = Math.round((w * maxSize) / h);
            h = maxSize;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        cb(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function positionMenu() {
    const trigger = document.getElementById("accountTrigger");
    const menu = document.getElementById("accountMenu");
    if (!trigger || !menu) return;
    const rect = trigger.getBoundingClientRect();
    const topPos = Math.max(12, rect.bottom + 8);
    const rightPos = Math.max(12, Math.round(window.innerWidth - rect.right));
    menu.style.top = topPos + "px";
    menu.style.right = rightPos + "px";
    menu.style.left = "auto";
    menu.style.maxHeight = Math.max(240, window.innerHeight - topPos - 16) + "px";
  }

  function bindAccountEvents() {
    if (eventsBound) return;
    const trigger = document.getElementById("accountTrigger");
    const menu = document.getElementById("accountMenu");
    if (!trigger || !menu) return;
    eventsBound = true;

    const uploadPhotoBtn = document.getElementById("uploadPhotoBtn");
    const fileInput = document.getElementById("avatarFileInput");
    const profileForm = document.getElementById("studentProfileForm");

    function setMenuOpen(open) {
      menu.classList.toggle("open", open);
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.classList.remove("menu-lock");
      if (open) {
        positionMenu();
        if (typeof window.getExplorerProgress === "function") {
          renderProgressUI(window.getExplorerProgress());
        }
      }
    }

    trigger.addEventListener("click", function (e) {
      e.stopPropagation();
      setMenuOpen(!menu.classList.contains("open"));
    });
    menu.addEventListener("click", function (e) {
      e.stopPropagation();
    });
    if (profileForm) {
      profileForm.addEventListener("submit", function (e) {
        e.stopPropagation();
      });
    }
    document.addEventListener("click", function (e) {
      if (!menu.contains(e.target) && !trigger.contains(e.target)) {
        setMenuOpen(false);
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (document.getElementById("explorerProgressModal")?.classList.contains("open")) {
          closeProgressModal();
        } else if (menu.classList.contains("open")) {
          setMenuOpen(false);
        }
      }
    });
    window.addEventListener("resize", function () {
      if (menu.classList.contains("open")) positionMenu();
    });
    window.addEventListener(
      "scroll",
      function () {
        if (menu.classList.contains("open")) positionMenu();
      },
      { passive: true }
    );

    if (uploadPhotoBtn && fileInput) {
      uploadPhotoBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        fileInput.click();
      });

      fileInput.addEventListener("change", function () {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        compressImageToDataUrl(file, 240, 0.78, function (dataUrl) {
          if (!dataUrl) return;
          savedPhoto = dataUrl;
          applyAvatar(dataUrl, savedName);
          try {
            localStorage.setItem("explorerUserPhoto", dataUrl);
            sessionStorage.setItem("explorerUserPhoto", dataUrl);
            if (window.__explorerUid) {
              localStorage.setItem("explorerUserPhoto_" + window.__explorerUid, dataUrl);
            }
          } catch (err) {}
          document.dispatchEvent(
            new CustomEvent("explorer:avatar-selected", {
              detail: { file: file, dataUrl: dataUrl }
            })
          );
        });
        fileInput.value = "";
      });
    }

    document.getElementById("openProgressDetailsBtn")?.addEventListener("click", function (e) {
      e.stopPropagation();
      openProgressModal();
    });
    document.getElementById("closeProgressModalBtn")?.addEventListener("click", closeProgressModal);
    document.getElementById("explorerProgressModal")?.addEventListener("click", function (e) {
      if (e.target.id === "explorerProgressModal") closeProgressModal();
    });
    document.getElementById("progressFilters")?.addEventListener("click", function (e) {
      const btn = e.target.closest(".progress-filter-btn");
      if (!btn) return;
      activeSectionFilter = btn.getAttribute("data-sec") || "الكل";
      this.querySelectorAll(".progress-filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderProgressModalContent();
    });
  }

  function findBestMountTarget() {
    const navIn = document.querySelector("header nav .in") || document.querySelector("nav .in");
    if (navIn) return navIn;
    const nav = document.querySelector("header nav") || document.querySelector("nav");
    if (nav) return nav;
    const headerBar = document.querySelector("header .bar") || document.querySelector("header");
    return headerBar || null;
  }

  function ensureAccountDOM() {
    const mountTarget = findBestMountTarget();
    if (!mountTarget) return false;

    const isNavContainer =
      mountTarget.matches && mountTarget.matches("header nav .in, nav .in");

    if (isNavContainer) {
      let linksWrap = mountTarget.querySelector(".nav-links");
      if (!linksWrap) {
        const directLinks = Array.from(mountTarget.children).filter(
          (el) => el.tagName === "A" && !el.classList.contains("nav-account")
        );
        if (directLinks.length > 0) {
          linksWrap = document.createElement("div");
          linksWrap.className = "nav-links";
          mountTarget.insertBefore(linksWrap, directLinks[0]);
          directLinks.forEach((lnk) => linksWrap.appendChild(lnk));
        }
      }
      if (linksWrap && linksWrap.querySelectorAll("a").length > 0) {
        mountTarget.classList.add("has-nav-links");
      }
    }

    if (!document.getElementById("accountTrigger")) {
      const accountWrap = document.createElement("div");
      accountWrap.className = "nav-account";
      accountWrap.innerHTML = `
        <button type="button" class="account-trigger" id="accountTrigger" aria-expanded="false" aria-controls="accountMenu" aria-label="قائمة الحساب">👤</button>
        <input type="file" id="avatarFileInput" accept="image/*" style="display:none">
      `;
      if (isNavContainer && mountTarget.classList.contains("has-nav-links")) {
        mountTarget.insertBefore(accountWrap, mountTarget.firstChild);
      } else {
        mountTarget.appendChild(accountWrap);
      }
    }

    if (document.body && !document.getElementById("accountMenu")) {
      const menuEl = document.createElement("div");
      menuEl.className = "account-menu";
      menuEl.id = "accountMenu";
      menuEl.setAttribute("role", "menu");
      menuEl.innerHTML = `
        <div class="account-hero-box">
          <div class="account-big-avatar" id="accountBigAvatar">👤</div>
          <div class="account-menu-name" id="accountMenuName">الحساب</div>
        </div>

        <div class="account-progress-box" id="accountProgressBox">
          <div class="account-progress-top">
            <span class="account-progress-title">📊 تقدمك في المنصة</span>
            <span class="account-progress-percent" id="accountProgressPercent">0%</span>
          </div>
          <div class="account-progress-bar">
            <div class="account-progress-fill" id="accountProgressFill"></div>
          </div>
          <div class="account-progress-meta">
            <span id="accountProgressCount">0 / 0 نشاط مكتمل</span>
            <span id="accountProgressBadge">بداية الرحلة</span>
          </div>
          <button type="button" class="account-details-btn" id="openProgressDetailsBtn">📋 التفاصيل</button>
        </div>

        <button type="button" class="menu-action-item" id="uploadPhotoBtn" role="menuitem">🖼️ إضافة صورة</button>

        <form class="student-form" id="studentProfileForm">
          <div class="student-field">
            <label for="nameArInput">الاسم بالعربية</label>
            <input type="text" id="nameArInput" placeholder="اكتب اسمك بالعربية">
          </div>
          <div class="student-field">
            <label for="nameEnInput">الاسم بالإنجليزية</label>
            <input type="text" id="nameEnInput" dir="ltr" placeholder="Full Name in English">
          </div>
          <div class="student-field">
            <label for="gradeInput">الفرقة</label>
            <input type="text" id="gradeInput" placeholder="مثال: الفرقة الرابعة">
          </div>
          <div class="student-row-2">
            <div class="student-field">
              <label for="semesterInput">الفصل الدراسي</label>
              <input type="text" id="semesterInput" placeholder="الأول / الثاني">
            </div>
            <div class="student-field">
              <label for="sectionInput">الفصل</label>
              <input type="text" id="sectionInput" placeholder="مثال: فصل 1">
            </div>
          </div>
          <button type="submit" class="save-profile-btn" id="saveProfileBtn">💾 حفظ البيانات</button>
          <div class="profile-status" id="profileStatus"></div>
        </form>

        <button type="button" class="logout-item" id="logoutBtn" role="menuitem">🚪 تسجيل خروج</button>
      `;
      document.body.appendChild(menuEl);
    }

    if (document.body && !document.getElementById("explorerProgressModal")) {
      const modalEl = document.createElement("div");
      modalEl.className = "progress-modal-ov";
      modalEl.id = "explorerProgressModal";
      modalEl.setAttribute("role", "dialog");
      modalEl.setAttribute("aria-modal", "true");
      modalEl.setAttribute("aria-label", "تفاصيل تقدم الأنشطة");
      modalEl.innerHTML = `
        <div class="progress-modal-box" id="explorerProgressModalBox">
          <div class="progress-modal-head">
            <h3>📋 تفاصيل الأنشطة والنتائج</h3>
            <button type="button" class="progress-modal-close" id="closeProgressModalBtn" aria-label="إغلاق">&times;</button>
          </div>
          <div class="progress-summary-grid" id="progressSummaryGrid"></div>
          <div class="progress-filters" id="progressFilters">
            <button type="button" class="progress-filter-btn active" data-sec="الكل">الكل</button>
            <button type="button" class="progress-filter-btn" data-sec="الجغرافيا">الجغرافيا</button>
            <button type="button" class="progress-filter-btn" data-sec="التاريخ">التاريخ</button>
            <button type="button" class="progress-filter-btn" data-sec="أخرى">أخرى</button>
          </div>
          <div class="progress-records-list" id="progressRecordsList"></div>
        </div>
      `;
      document.body.appendChild(modalEl);
    }

    bindAccountEvents();
    setupInteractiveNavScrollSpy();
    window.__setExplorerAccountUI(savedName, savedPhoto, savedProfile);
    if (window.__explorerProgress) {
      renderProgressUI(window.__explorerProgress);
    } else if (typeof window.getExplorerProgress === "function") {
      renderProgressUI(window.getExplorerProgress());
    }
    return true;
  }

  if (!ensureAccountDOM()) {
    document.addEventListener("DOMContentLoaded", ensureAccountDOM);
    const observer = new MutationObserver(() => {
      if (ensureAccountDOM()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  document.addEventListener("explorer:progress-updated", function (ev) {
    renderProgressUI(ev.detail || {});
  });

  import(`${rootPrefix}firebase-config.js`)
    .then(async (cfg) => {
      const { auth, db } = cfg;
      const [{ onAuthStateChanged, signOut }, { doc, getDoc, setDoc }] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
      ]);

      const LOGIN_PAGE = `${rootPrefix}index.html`;
      let currentUser = null;

      function persistProfileCache(uid, profileObj) {
        const serialized = JSON.stringify(profileObj);
        try {
          localStorage.setItem("explorerStudentProfile_" + uid, serialized);
          localStorage.setItem("explorerStudentProfile", serialized);
          sessionStorage.setItem("explorerStudentProfile", serialized);
          if (profileObj.nameAr) {
            localStorage.setItem("explorerUserName", profileObj.nameAr);
            sessionStorage.setItem("explorerUserName", profileObj.nameAr);
          }
        } catch (e) {}
      }

      async function loadUserProfileFromFirestore(user) {
        ensureAccountDOM();
        const uid = user.uid;
        window.__explorerUid = uid;
        const fallbackName = user.displayName || user.email || "";

        let cachedPhoto = "";
        let cachedProfile = null;
        try {
          cachedPhoto =
            localStorage.getItem("explorerUserPhoto_" + uid) ||
            localStorage.getItem("explorerUserPhoto") ||
            sessionStorage.getItem("explorerUserPhoto") ||
            "";
          const rawProfile =
            localStorage.getItem("explorerStudentProfile_" + uid) ||
            localStorage.getItem("explorerStudentProfile") ||
            sessionStorage.getItem("explorerStudentProfile");
          if (rawProfile) cachedProfile = JSON.parse(rawProfile);
        } catch (e) {}

        let resolvedPhoto = cachedPhoto || user.photoURL || "";
        let resolvedProfile = {
          nameAr: cachedProfile?.nameAr ?? user.displayName ?? "",
          nameEn: cachedProfile?.nameEn ?? "",
          grade: cachedProfile?.grade ?? "",
          semester: cachedProfile?.semester ?? "",
          section: cachedProfile?.section ?? ""
        };

        window.__setExplorerAccountUI(
          resolvedProfile.nameAr || fallbackName,
          resolvedPhoto,
          resolvedProfile
        );

        try {
          const snap = await getDoc(doc(db, "users", uid));
          if (snap.exists()) {
            const data = snap.data() || {};
            if (data.photoData || data.photoURL || data.photo) {
              resolvedPhoto = data.photoData || data.photoURL || data.photo;
              try {
                localStorage.setItem("explorerUserPhoto_" + uid, resolvedPhoto);
                localStorage.setItem("explorerUserPhoto", resolvedPhoto);
                sessionStorage.setItem("explorerUserPhoto", resolvedPhoto);
              } catch (e) {}
            }
            resolvedProfile = {
              nameAr: data.nameAr ?? data.name ?? data.displayName ?? resolvedProfile.nameAr ?? "",
              nameEn: data.nameEn ?? resolvedProfile.nameEn ?? "",
              grade: data.grade ?? resolvedProfile.grade ?? "",
              semester: data.semester ?? resolvedProfile.semester ?? "",
              section: data.section ?? resolvedProfile.section ?? ""
            };
            persistProfileCache(uid, resolvedProfile);

            if (data.progress) {
              renderProgressUI(data.progress);
            }

            window.__setExplorerAccountUI(
              resolvedProfile.nameAr || fallbackName,
              resolvedPhoto,
              resolvedProfile
            );
          }
        } catch (err) {
          const statusEl = document.getElementById("profileStatus");
          if (statusEl) statusEl.textContent = "⚠️ تعذر قراءة البيانات من السحابة";
        }
      }

      onAuthStateChanged(auth, (user) => {
        if (!user) return;
        currentUser = user;
        const name = user.displayName || user.email || "";
        if (name) {
          try {
            localStorage.setItem("explorerUserName", name);
            sessionStorage.setItem("explorerUserName", name);
          } catch (e) {}
        }
        loadUserProfileFromFirestore(user);
      });

      document.addEventListener("explorer:avatar-selected", async (e) => {
        const dataUrl = e.detail && e.detail.dataUrl ? e.detail.dataUrl : "";
        if (!dataUrl || !currentUser) return;
        const statusEl = document.getElementById("profileStatus");
        try {
          localStorage.setItem("explorerUserPhoto_" + currentUser.uid, dataUrl);
          await setDoc(
            doc(db, "users", currentUser.uid),
            { photoData: dataUrl, updatedAt: Date.now() },
            { merge: true }
          );
          if (statusEl) {
            statusEl.textContent = "✅ تم حفظ الصورة";
            setTimeout(() => { statusEl.textContent = ""; }, 2500);
          }
        } catch (err) {
          if (statusEl) statusEl.textContent = "⚠️ تعذر حفظ الصورة";
        }
      });

      document.addEventListener("submit", async (e) => {
        if (!e.target || e.target.id !== "studentProfileForm") return;
        e.preventDefault();
        e.stopPropagation();
        const statusEl = document.getElementById("profileStatus");
        const saveBtn = document.getElementById("saveProfileBtn");
        if (!currentUser) {
          if (statusEl) statusEl.textContent = "⚠️ جارٍ التحقق من الحساب...";
          return;
        }

        const payload = {
          nameAr: (document.getElementById("nameArInput")?.value || "").trim(),
          nameEn: (document.getElementById("nameEnInput")?.value || "").trim(),
          grade: (document.getElementById("gradeInput")?.value || "").trim(),
          semester: (document.getElementById("semesterInput")?.value || "").trim(),
          section: (document.getElementById("sectionInput")?.value || "").trim(),
          updatedAt: Date.now()
        };

        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.textContent = "جاري الحفظ...";
        }
        if (statusEl) statusEl.textContent = "";

        try {
          await setDoc(doc(db, "users", currentUser.uid), payload, { merge: true });
          persistProfileCache(currentUser.uid, payload);

          window.__setExplorerAccountUI(
            payload.nameAr || currentUser.displayName || currentUser.email || "",
            "",
            payload
          );
          if (statusEl) {
            statusEl.textContent = "✅ تم حفظ البيانات بنجاح";
            setTimeout(() => { statusEl.textContent = ""; }, 3000);
          }
        } catch (err) {
          if (statusEl) statusEl.textContent = "⚠️ حدث خطأ أثناء الحفظ";
        } finally {
          if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = "💾 حفظ البيانات";
          }
        }
      });

      document.addEventListener("click", async function (e) {
        const logoutBtn = e.target.closest("#logoutBtn");
        if (!logoutBtn) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        try {
          await signOut(auth);
        } catch (err) {}
        try {
          sessionStorage.removeItem("explorerSessionVerified");
          sessionStorage.removeItem("explorerUserName");
          sessionStorage.removeItem("explorerUserPhoto");
          sessionStorage.removeItem("explorerStudentProfile");
          localStorage.removeItem("explorerUserName");
          localStorage.removeItem("explorerUserPhoto");
          localStorage.removeItem("explorerStudentProfile");
        } catch (err) {}
        window.location.replace(LOGIN_PAGE);
      });
    })
    .catch(() => {
      const statusEl = document.getElementById("profileStatus");
      if (statusEl) statusEl.textContent = "⚠️ تعذر ربط Firebase بالصفحة";
    });
})();
