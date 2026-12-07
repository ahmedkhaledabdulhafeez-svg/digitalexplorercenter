(function () {
  if (window.__explorerActivityHookInitialized) return;
  window.__explorerActivityHookInitialized = true;

  function detectSection() {
    const path = decodeURIComponent(window.location.pathname || "");
    if (path.includes("الجغرافيا") || path.includes("geo") || path.includes("الخرائط")) {
      return "الجغرافيا";
    }
    if (path.includes("التاريخ") || path.includes("history") || path.includes("الشخصيات-التاريخية")) {
      return "التاريخ";
    }

    const tagsText = Array.from(document.querySelectorAll(".hero .tag"))
      .map((el) => (el.textContent || "").trim())
      .join(" ");
    if (tagsText.includes("جغرافيا")) return "الجغرافيا";
    if (tagsText.includes("تاريخ")) return "التاريخ";
    return "الدراسات الاجتماعية";
  }

  function detectLessonTitle() {
    const h2 = document.querySelector(".hero h2");
    if (h2 && h2.textContent.trim()) return h2.textContent.trim();
    const h1 = document.querySelector("main h1");
    if (h1 && h1.textContent.trim()) return h1.textContent.trim();
    return (document.title || "درس تعليمي").split("|")[0].trim();
  }

  function buildPageSlug() {
    const rawPath = decodeURIComponent(window.location.pathname || "lesson");
    const filePart = rawPath.split("/").pop() || "lesson";
    const cleaned = filePart
      .replace(/\.html?$/i, "")
      .replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return cleaned || "lesson";
  }

  function pushCompletion(activityId, payload) {
    const fn = window.completeExplorerActivity || window.markActivityCompleted;
    if (typeof fn === "function") {
      return fn(activityId, payload);
    }
    return null;
  }

  /* 1) نشاط الترتيب (#act1 / #chk1) */
  function bindSortActivity(slug, section, lesson) {
    const btn = document.getElementById("chk1");
    const container = document.getElementById("act1");
    if (!btn || !container) return;

    btn.addEventListener("click", function () {
      const rows = Array.from(container.querySelectorAll(".ord"));
      if (!rows.length) return;

      let ok = 0;
      let empty = 0;
      const answers = rows.map((row, idx) => {
        const select = row.querySelector("select");
        const label = (row.querySelector("span")?.textContent || `عنصر ${idx + 1}`).trim();
        const chosen = select ? select.value : "";
        const rightAns = row.dataset.ans || "";
        if (!chosen) empty++;
        const isCorrect = Boolean(chosen && rightAns && chosen === rightAns);
        if (isCorrect) ok++;
        return {
          question: `ترتيب: ${label}`,
          chosen: chosen || "لم يُختر",
          correct: isCorrect
        };
      });

      if (empty > 0) return;

      const titleEl = container.querySelector("h3");
      pushCompletion(`${slug}-act1-sort`, {
        title: (titleEl?.textContent || "نشاط الترتيب").trim(),
        section,
        lesson,
        score: ok,
        maxScore: rows.length,
        answers
      });
    });
  }

  /* 2) نشاط التوصيل (#act2 / #chk2) */
  function bindMatchActivity(slug, section, lesson) {
    const btn = document.getElementById("chk2");
    const container = document.getElementById("act2");
    if (!btn || !container) return;

    btn.addEventListener("click", function () {
      const rows = Array.from(container.querySelectorAll(".ord"));
      if (!rows.length) return;

      let ok = 0;
      let empty = 0;
      const answers = rows.map((row, idx) => {
        const select = row.querySelector("select");
        const label = (row.querySelector("span")?.textContent || `عنصر ${idx + 1}`).trim();
        const chosenOpt = select && select.selectedIndex > 0 ? select.options[select.selectedIndex].text.trim() : "";
        const chosenVal = select ? select.value : "";
        const rightAns = row.dataset.ans || "";
        if (!chosenVal) empty++;
        const isCorrect = Boolean(chosenVal && rightAns && chosenVal === rightAns);
        if (isCorrect) ok++;
        return {
          question: `توصيل: ${label}`,
          chosen: chosenOpt || chosenVal || "لم يُختر",
          correct: isCorrect
        };
      });

      if (empty > 0) return;

      const titleEl = container.querySelector("h3");
      pushCompletion(`${slug}-act2-match`, {
        title: (titleEl?.textContent || "نشاط التوصيل").trim(),
        section,
        lesson,
        score: ok,
        maxScore: rows.length,
        answers
      });
    });
  }

  /* 3) اختبار الدرس المكون من 10 أسئلة (#lessonExam / #submitExam) */
  function bindLessonExam(slug, section, lesson) {
    const btn = document.getElementById("submitExam");
    const container = document.getElementById("lessonExam");
    if (!btn || !container) return;

    btn.addEventListener("click", function () {
      const cards = Array.from(container.querySelectorAll(".exam-q"));
      if (!cards.length) return;

      let score = 0;
      let missing = 0;
      const answers = cards.map((card, idx) => {
        const qText = (card.querySelector("p")?.textContent || `سؤال ${idx + 1}`).trim();
        const checked = card.querySelector('input[type="radio"]:checked');
        const rightAns = card.dataset.ans || "";
        if (!checked) missing++;
        const isCorrect = Boolean(checked && rightAns && checked.value === rightAns);
        if (isCorrect) score++;
        return {
          question: qText,
          chosen: checked ? checked.value : "لم يُجب",
          correct: isCorrect
        };
      });

      if (missing > 0) return;

      pushCompletion(`${slug}-exam`, {
        title: `اختبار ${lesson}`,
        section,
        lesson,
        score,
        maxScore: cards.length,
        answers
      });
    });
  }

  /* 4) تحدي الخريطة التفاعلي (#completion-banner و #realWorldSvg) */
  function bindMapChallenge(slug, section) {
    const banner = document.getElementById("completion-banner");
    const svgMap = document.getElementById("realWorldSvg");
    if (!banner || !svgMap) return;

    let recordedThisRound = false;

    function tryRecordMapCompletion() {
      const isHidden = banner.classList.contains("hidden");
      if (isHidden) {
        recordedThisRound = false;
        return;
      }
      if (recordedThisRound) return;

      const placedText = document.getElementById("placed-count")?.textContent || "7";
      const mistakesText = document.getElementById("mistakes-count")?.textContent || "0";
      const totalItems = Math.max(1, Number(placedText) || 7);
      const mistakesNum = Math.max(0, Number(mistakesText) || 0);
      const netScore = Math.max(0, totalItems - mistakesNum);

      const slots = Array.from(document.querySelectorAll("[data-continent-slot]"));
      const answers = slots.map((slot, idx) => {
        const label = (slot.querySelector("text")?.textContent || `موقع ${idx + 1}`)
          .replace(/^✓\s*/, "")
          .trim();
        return {
          question: `تحديد موقع على الخريطة: ${label}`,
          chosen: label,
          correct: true
        };
      });

      recordedThisRound = true;
      const pageHeading = (document.querySelector("main h1")?.textContent || "تحدي الخريطة").trim();

      pushCompletion(`${slug}-map`, {
        title: pageHeading,
        section,
        lesson: pageHeading,
        score: netScore,
        maxScore: totalItems,
        answers
      });
    }

    const observer = new MutationObserver(tryRecordMapCompletion);
    observer.observe(banner, { attributes: true, attributeFilter: ["class"] });
    setInterval(tryRecordMapCompletion, 1200);
  }

  /* 5) اختبار "اختبر فهمك" (3 أسئلة) في صفحات الشخصيات التاريخية 3D (#quizContainer) */
  function bindCharacterQuiz(slug) {
    const quizContainer = document.getElementById("quizContainer");
    if (!quizContainer) return;

    const charHeading = (document.querySelector("#stage-section h2")?.textContent || detectLessonTitle()).trim();
    const collected = new Map();
    let submittedOnce = false;

    function syncCharacterQuiz() {
      const boxes = Array.from(quizContainer.querySelectorAll(".qbox"));
      if (!boxes.length) return;

      boxes.forEach((box, idx) => {
        const disabledBtns = box.querySelectorAll("button.opt:disabled");
        if (!disabledBtns.length) return;

        const qRaw = (box.querySelector(".qt")?.textContent || `سؤال ${idx + 1}`).trim();
        const qClean = qRaw.replace(/^س\s*\d+\s*:\s*/, "").trim();

        const rightBtn = box.querySelector("button.opt.right");
        const wrongBtn = box.querySelector("button.opt.wrong");

        const chosenText = wrongBtn
          ? (wrongBtn.textContent || "").replace(/[✗✓]/g, "").trim()
          : rightBtn
            ? (rightBtn.textContent || "").replace(/[✓✗]/g, "").trim()
            : "تمت الإجابة";

        const isCorrect = Boolean(rightBtn && !wrongBtn);

        collected.set(idx, {
          question: qClean,
          chosen: chosenText,
          correct: isCorrect
        });
      });

      if (collected.size === boxes.length && !submittedOnce) {
        submittedOnce = true;
        const list = Array.from({ length: boxes.length }, (_, i) => collected.get(i)).filter(Boolean);
        const score = list.filter((item) => item.correct).length;

        pushCompletion(`char-${slug}-check`, {
          title: `اختبر فهمك: ${charHeading}`,
          section: "التاريخ",
          lesson: `محاكاة شخصية ${charHeading}`,
          score,
          maxScore: boxes.length,
          answers: list
        });
      }
    }

    quizContainer.addEventListener("click", function () {
      setTimeout(syncCharacterQuiz, 50);
    });
  }

  window.recordCharacterCheck = function (charSlug, characterName, answers) {
    const safeSlug = String(charSlug || "character").trim();
    const safeName = String(characterName || "شخصية تاريخية").trim();
    const list = Array.isArray(answers) ? answers : [];
    const score = list.filter((a) => a && a.correct === true).length;

    return pushCompletion(`char-${safeSlug}-check`, {
      title: `اختبر فهمك: ${safeName}`,
      section: "التاريخ",
      lesson: `محاكاة شخصية ${safeName}`,
      score,
      maxScore: list.length || 3,
      answers: list
    });
  };

  function initHook() {
    const slug = buildPageSlug();
    const section = detectSection();
    const lesson = detectLessonTitle();

    bindSortActivity(slug, section, lesson);
    bindMatchActivity(slug, section, lesson);
    bindLessonExam(slug, section, lesson);
    bindMapChallenge(slug, section);
    bindCharacterQuiz(slug);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initHook);
  } else {
    initHook();
  }
})();
