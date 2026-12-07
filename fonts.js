(function () {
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

  const style = document.createElement('style');
  style.setAttribute('data-explorer-font-rules', 'true');
  style.textContent = `
    /* الخط الأساسي للنصوص والفقرات والأزرار والمدخلات والعناوين الفرعية */
    body, p, span, a, button, input, textarea, select, label, li, td, th, small,
    .lead, .role-badge, .tag, .menu a, footer, .modal-privacy, .auth-err, .divider {
      font-family: 'Tajawal', sans-serif !important;
    }

    /* العناوين الرئيسية وعناوين الأقسام وعناوين البطاقات وأسماء الفريق */
    h1, h2, h3, h4,
    .hero-title, .section-title, .brand b,
    .fc h3, .card h3, .lesson-card h3, .unit-title, .person b, .box h3,
    #auth-preloader .loader-title {
      font-family: 'Cairo', sans-serif !important;
      font-weight: 800 !important;
    }

    /* حجم ولون موحد وواضح لعنوان الهيرو وسطوره بالكامل */
    .hero h1, .hero-title {
      font-family: 'Cairo', sans-serif !important;
      font-size: clamp(1.85rem, 4.3vw, 3.4rem) !important;
      font-weight: 800 !important;
      line-height: 1.32 !important;
      background: none !important;
      -webkit-background-clip: border-box !important;
      background-clip: border-box !important;
      -webkit-text-fill-color: #f6e8d4 !important;
      color: #f6e8d4 !important;
    }

    .hero h1 *, .hero-title * {
      font-family: 'Cairo', sans-serif !important;
      font-size: 1em !important;
      font-weight: 800 !important;
      line-height: inherit !important;
      background: none !important;
      -webkit-background-clip: border-box !important;
      background-clip: border-box !important;
      -webkit-text-fill-color: #f6e8d4 !important;
      color: #f6e8d4 !important;
    }

    /* استثناء اسم الجامعة وعناوين تقسيم الإشراف والإعداد لتبقى بـ Reem Kufi */
    .uni h3, .sub h3 {
      font-family: 'Reem Kufi', sans-serif !important;
      font-weight: 700 !important;
    }
  `;
  document.head.appendChild(style);
})();
