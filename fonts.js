(function () {
  // 1. حقن خطوط Google Fonts فوراً وبأولوية عالية
  if (!document.querySelector('link[data-explorer-fonts]')) {
    const pre1 = document.createElement('link');
    pre1.rel = 'preconnect';
    pre1.href = 'https://fonts.googleapis.com';

    const pre2 = document.createElement('link');
    pre2.rel = 'preconnect';
    pre2.href = 'https://fonts.gstatic.com';
    pre2.crossOrigin = 'anonymous';

    const fontLink = document.createElement('link');
    fontLink.rel = 'stylesheet';
    fontLink.setAttribute('data-explorer-fonts', 'true');
    fontLink.href =
      'https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800&family=Reem+Kufi:wght@500;700&family=Tajawal:wght@400;500;700;800&display=swap';

    document.head.appendChild(pre1);
    document.head.appendChild(pre2);
    document.head.appendChild(fontLink);
  }

  // 2. إخفاء مؤقت لحظي جداً لمنع ومضة الخط القديم قبل جاهزية خط Cairo
  const preventFlashStyle = document.createElement('style');
  preventFlashStyle.setAttribute('data-explorer-flash-guard', 'true');
  preventFlashStyle.textContent = `
    html.fonts-loading body {
      opacity: 0 !important;
    }
    html.fonts-ready body {
      opacity: 1 !important;
      transition: opacity 0.12s ease !important;
    }
  `;
  document.head.appendChild(preventFlashStyle);
  document.documentElement.classList.add('fonts-loading');

  function revealFonts() {
    document.documentElement.classList.remove('fonts-loading');
    document.documentElement.classList.add('fonts-ready');
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(revealFonts);
  }
  // حد أقصى 250ms لضمان عدم تأخر ظهور الصفحة أبداً حتى لو الشبكة بطيئة
  setTimeout(revealFonts, 250);

  // 3. قواعد الخطوط الشاملة (بما في ذلك هيدر وعناوين صفحات الأنشطة والـ SVG)
  const style = document.createElement('style');
  style.setAttribute('data-explorer-font-rules', 'true');
  style.textContent = `
    /* الخط الأساسي للنصوص والفقرات والأزرار والمدخلات والعناوين الفرعية */
    body, p, span, a, button, input, textarea, select, label, li, td, th, small,
    .lead, .role-badge, .tag, .menu a, footer, .modal-privacy, .auth-err, .divider {
      font-family: 'Tajawal', sans-serif !important;
    }

    /* العناوين الرئيسية وعناوين الأقسام وعناوين البطاقات وأسماء الفريق وعناوين الهيدر والأنشطة */
    h1, h2, h3, h4,
    .hero-title, .section-title, .brand b,
    header b, header .brand, header .brand *,
    .activity-header h1, .activity-header h2, .activity-title, .page-title, .top-title,
    .fc h3, .card h3, .lesson-card h3, .unit-title, .person b, .box h3,
    #auth-preloader .loader-title,
    svg text, svg tspan {
      font-family: 'Cairo', sans-serif !important;
      font-weight: 800 !important;
    }

    /* حجم وخط موحد لعنوان الهيرو وسطوره مع الإبقاء على لونه/تدرجه الأصلي */
    .hero h1, .hero-title {
      font-family: 'Cairo', sans-serif !important;
      font-size: clamp(1.85rem, 4.3vw, 3.4rem) !important;
      font-weight: 800 !important;
      line-height: 1.32 !important;
    }

    .hero h1 *, .hero-title * {
      font-family: 'Cairo', sans-serif !important;
      font-size: 1em !important;
      font-weight: 800 !important;
      line-height: inherit !important;
    }

    /* استثناء اسم الجامعة وعناوين تقسيم الإشراف والإعداد لتبقى بـ Reem Kufi */
    .uni h3, .sub h3 {
      font-family: 'Reem Kufi', sans-serif !important;
      font-weight: 700 !important;
    }
  `;
  document.head.appendChild(style);
})();
