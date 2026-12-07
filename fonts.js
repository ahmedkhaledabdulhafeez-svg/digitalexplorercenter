(function () {
  // 1. حقن خطوط Google Fonts فوراً في أعلى head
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

    document.head.prepend(fontLink);
    document.head.prepend(pre2);
    document.head.prepend(pre1);
  }

  // 2. تطبيق قواعد الخطوط مرة واحدة فقط بدون تغيير أحجام العناصر حتى لا يحدث قفز أو وميض
  if (!document.querySelector('style[data-explorer-font-rules]')) {
    const style = document.createElement('style');
    style.setAttribute('data-explorer-font-rules', 'true');
    style.textContent = `
      html, body {
        background-color: #2e1a10;
      }

      /* النصوص والفقرات والأزرار والمدخلات والعناوين الفرعية بخط تجوال */
      body, p, span, a, button, input, textarea, select, label, li, td, th, small,
      .lead, .role-badge, .tag, .menu a, footer, .modal-privacy, .auth-err, .divider {
        font-family: 'Tajawal', sans-serif !important;
      }

      /* العناوين الرئيسية وعناوين الأقسام وعناوين البطاقات وأسماء الفريق بخط كايرو */
      h1, h2, h3, h4,
      .hero-title, .section-title, .brand b,
      header b, header .brand, header .brand *,
      .activity-header h1, .activity-header h2, .activity-title, .page-title, .top-title,
      .fc h3, .card h3, .lesson-card h3, .unit-title, .person b, .box h3,
      #auth-preloader .loader-title,
      svg text, svg tspan {
        font-family: 'Cairo', sans-serif !important;
      }

      /* استثناء اسم الجامعة وعناوين تقسيم الإشراف والإعداد لتبقى بـ Reem Kufi */
      .uni h3, .sub h3 {
        font-family: 'Reem Kufi', sans-serif !important;
        font-weight: 700 !important;
      }
    `;
    document.head.prepend(style);
  }
})();
