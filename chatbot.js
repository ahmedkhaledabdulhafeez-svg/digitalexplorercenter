(function () {
  function initExplorerChatbot() {
    if (document.getElementById('de-bot-btn')) return;

    const PROXY_URL = 'https://script.google.com/macros/s/AKfycbwZ-TAHhn5P8V3daK2A12Pic30SCZnVJ6jpdr4XGCUSAIF7k8PigBmjVoVRxrExeig/exec';

    const systemInstruction = `
أنت "المستكشف الذكي"، المساعد التعليمي الافتراضي لمنصة "مركز المستكشف الرقمي" المخصصة لمادة الدراسات الاجتماعية للصف الثالث الإعدادي في مصر (إعداد طلاب الفرقة الرابعة بقسم تكنولوجيا التعليم - جامعة أسوان).
- أسلوبك ودود، مشجع، مبسط، ومناسب لطلاب المرحلة الإعدادية.
- أجب بدقة واختصار ووضوح عن أسئلة الجغرافيا والتاريخ.
- لا تخرج عن نطاق التعليم والدراسات الاجتماعية بأسلوب مهذب.
`;

    let chatHistory = [];
    const replyCache = {};
    const characterCache = new Map();

    const presetAnswers = {
      'اشرح لي باختصار موقع ومساحة قارات العالم': `🌍 **قارات العالم من حيث المساحة (من الأكبر للأصغر):**
1. **آسيا:** أكبر القارات (44.2 مليون كم²).
2. **أفريقيا:** ثاني القارات (30.3 مليون كم²).
3. **أمريكا الشمالية:** (24.2 مليون كم²).
4. **أمريكا الجنوبية:** (17.8 مليون كم²).
5. **القطبية الجنوبية (أنتاركتيكا):** (12.3 مليون كم²) وهي قارة متجمدة غير مأهولة بالسكان.
6. **أوروبا:** (10.5 مليون كم²).
7. **أستراليا (الأوقيانوسية):** أصغر القارات (7.8 مليون كم²).`,

      'كيف تولى محمد علي حكم مصر عام 1805م؟': `🏺 **تولية محمد علي حكم مصر (13 مايو 1805م):**
- استغل محمد علي ثورة الشعب المصري ضد الوالي العثماني **خورشيد باشا** بسبب فرض الضرائب الباهظة.
- اجتمع زعماء الشعب والعلماء بقيادة **عمر مكرم** في **دار المحكمة** يوم 13 مايو 1805م وقرروا عزل خورشيد باشا وتعيين محمد علي والياً بشروطهم.
- أصدر السلطان العثماني فرماناً بتعيينه في يوليو 1805م.`
    };

    const style = document.createElement('style');
    style.textContent = `
      #de-bot-btn {
        position: fixed; bottom: 26px; right: 26px; z-index: 99999;
        width: 68px; height: 68px; border-radius: 50%; border: 2px solid #f0b44c;
        background: linear-gradient(135deg, #c8825a, #42251a); color: #fff;
        cursor: pointer; box-shadow: 0 12px 32px rgba(0,0,0,.6), 0 0 24px rgba(240,180,76,.45);
        display: grid; place-items: center; transition: transform .3s, box-shadow .3s;
      }
      #de-bot-btn:hover { transform: scale(1.08) translateY(-3px); }
      #de-bot-btn svg { width: 36px; height: 36px; }

      #de-toast {
        position: fixed; bottom: 106px; right: 26px; z-index: 99998;
        max-width: 290px; background: linear-gradient(145deg, #42251a, #2e1a10);
        border: 1.5px solid #f0b44c; color: #f6e8d4; padding: 12px 16px;
        border-radius: 18px 18px 4px 18px; font-family: 'Cairo', local, sans-serif;
        font-size: .88rem; line-height: 1.55; direction: rtl; cursor: pointer;
        box-shadow: 0 16px 40px rgba(0,0,0,.65);
        opacity: 0; transform: translateY(14px) scale(.95); pointer-events: none;
        transition: opacity .35s ease, transform .35s ease;
      }
      #de-toast.show { opacity: 1; transform: translateY(0) scale(1); pointer-events: auto; }
      #de-toast-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
      #de-toast-head b { color: #f0b44c; font-size: .82rem; font-weight: 800; }
      #de-toast-x { background: none; border: none; color: #c9ae94; font-size: 1rem; cursor: pointer; padding: 0 4px; }

      #de-bot-box {
        position: fixed; bottom: 108px; right: 26px; z-index: 99999;
        width: 420px; max-width: calc(100vw - 36px); height: 540px; max-height: 78vh;
        background: #2e1a10; border: 1.5px solid #c8825a; border-radius: 26px;
        box-shadow: 0 28px 70px rgba(0,0,0,.75); display: none; flex-direction: column;
        overflow: hidden; font-family: 'Cairo', local, sans-serif; direction: rtl; color: #f6e8d4;
      }
      #de-bot-box.open { display: flex; }
      .de-head {
        background: linear-gradient(90deg, #42251a, #5c3322); padding: 14px 18px;
        border-bottom: 1px solid rgba(224,160,110,.25); display: flex; align-items: center; justify-content: space-between;
      }
      .de-head-info { display: flex; align-items: center; gap: 10px; }
      .de-head-icon {
        width: 36px; height: 36px; border-radius: 12px; background: rgba(240,180,76,.15);
        border: 1px solid #f0b44c; display: grid; place-items: center; padding: 4px;
      }
      .de-head b { font-weight: 800; color: #f0b44c; font-size: 1.1rem; display: block; }
      .de-head small { color: #c9ae94; font-size: .78rem; }
      .de-close { background: none; border: none; color: #f3dcb8; font-size: 1.3rem; cursor: pointer; padding: 4px 8px; }
      .de-msgs { flex: 1; padding: 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
      .de-msg { max-width: 86%; padding: 10px 14px; border-radius: 16px; font-size: .92rem; line-height: 1.6; word-wrap: break-word; }
      .de-msg.bot { background: #3a2116; border: 1px solid rgba(224,160,110,.22); align-self: flex-start; }
      .de-msg.usr { background: #c8825a; color: #2a150b; font-weight: 700; align-self: flex-end; }
      .de-typing { font-style: italic; color: #f0b44c; font-size: .85rem; }
      .de-chips { padding: 8px 12px; display: flex; gap: 8px; overflow-x: auto; border-top: 1px solid rgba(224,160,110,.15); scrollbar-width: none; }
      .de-chips::-webkit-scrollbar { display: none; }
      .de-chips button {
        flex-shrink: 0; background: rgba(200,130,90,.15); border: 1px solid #c8825a; color: #f3dcb8;
        padding: 5px 12px; border-radius: 99px; font-size: .8rem; cursor: pointer;
      }
      .de-chips button:hover { background: #c8825a; color: #2a150b; }
      .de-form { display: flex; gap: 8px; padding: 10px 12px; background: #24130b; border-top: 1px solid rgba(224,160,110,.22); }
      .de-form input {
        flex: 1; background: #3a2116; border: 1px solid rgba(224,160,110,.3); border-radius: 12px;
        padding: 9px 12px; color: #f6e8d4; font-size: .9rem; outline: none;
      }
      .de-form button {
        background: #f0b44c; color: #2a150b; border: none; border-radius: 12px; padding: 0 18px;
        font-weight: 700; font-size: .9rem; cursor: pointer;
      }
    `;
    document.head.appendChild(style);

    const robotSvg = `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="32" y1="6" x2="32" y2="15" stroke="#f0b44c" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="32" cy="6" r="4" fill="#fffbe6"/>
        <rect x="12" y="15" width="40" height="32" rx="12" fill="#2e1a10" stroke="#f0b44c" stroke-width="3"/>
        <circle cx="25" cy="30" r="3.5" fill="#f0b44c"/>
        <circle cx="39" cy="30" r="3.5" fill="#f0b44c"/>
        <path d="M26 42 Q32 45 38 42" stroke="#f3dcb8" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    `;

    const wrap = document.createElement('div');
    wrap.id = 'de-chatbot-root';
    wrap.innerHTML = `
      <div id="de-toast" role="status" aria-live="polite">
        <div id="de-toast-head">
          <b>🤖 المستكشف الذكي</b>
          <button type="button" id="de-toast-x" aria-label="إغلاق الإشعار">✕</button>
        </div>
        <div id="de-toast-txt"></div>
      </div>
      <button type="button" id="de-bot-btn" aria-label="المساعد الذكي" title="اسأل المستكشف الذكي">${robotSvg}</button>
      <div id="de-bot-box" role="dialog" aria-label="المساعد التعليمي">
        <div class="de-head">
          <div class="de-head-info">
            <div class="de-head-icon">${robotSvg}</div>
            <div><b>المستكشف الذكي</b><small>مدعوم بالذكاء الاصطناعي ✨</small></div>
          </div>
          <button type="button" class="de-close" id="de-bot-x" aria-label="إغلاق">✕</button>
        </div>
        <div class="de-msgs" id="de-msgs">
          <div class="de-msg bot">أهلاً بك يا بطل في <b>مركز المستكشف الرقمي</b>! 👋<br>اسألني أي سؤال في منهج الدراسات الاجتماعية للصف الثالث الإعدادي.</div>
        </div>
        <div class="de-chips" id="de-chips">
          <button type="button" data-q="اشرح لي باختصار موقع ومساحة قارات العالم">🌍 قارات العالم</button>
          <button type="button" data-q="كيف تولى محمد علي حكم مصر عام 1805م؟">🏺 تولية محمد علي</button>
        </div>
        <form class="de-form" id="de-form">
          <input type="text" id="de-in" placeholder="اسأل في الجغرافيا أو التاريخ..." autocomplete="off">
          <button type="submit" id="de-send">إرسال</button>
        </form>
      </div>
    `;
    document.body.appendChild(wrap);

    const btn = document.getElementById('de-bot-btn');
    const box = document.getElementById('de-bot-box');
    const msgs = document.getElementById('de-msgs');
    const input = document.getElementById('de-in');
    const sendBtn = document.getElementById('de-send');
    const toast = document.getElementById('de-toast');
    const toastTxt = document.getElementById('de-toast-txt');
    let toastTimer = null;

    function showToast(text, duration = 6000) {
      if (box.classList.contains('open')) return;
      toastTxt.textContent = text.replace(/\*\*/g, '').replace(/\n+/g, ' ');
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
    }

    function hideToast() {
      clearTimeout(toastTimer);
      toast.classList.remove('show');
    }

    setTimeout(() => {
      if (!box.classList.contains('open')) {
        showToast('أهلاً بك يا بطل! 👋 اضغط هنا واسألني في الجغرافيا أو التاريخ.', 6000);
      }
    }, 2500);

    toast.onclick = (e) => {
      if (e.target.id === 'de-toast-x') {
        e.stopPropagation();
        hideToast();
        return;
      }
      hideToast();
      box.classList.add('open');
    };

    btn.onclick = () => {
      hideToast();
      box.classList.toggle('open');
    };
    document.getElementById('de-bot-x').onclick = () => box.classList.remove('open');

    function formatMarkdown(text) {
      return text
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/\*\*(.*?)\*\*/g, '<b style="color:#f0b44c;">$1</b>')
        .replace(/\n/g, '<br>');
    }

    function addMsg(html, type) {
      const d = document.createElement('div');
      d.className = 'de-msg ' + type;
      d.innerHTML = html;
      msgs.appendChild(d);
      msgs.scrollTop = msgs.scrollHeight;
      return d;
    }

    async function callProxy(payload, timeoutMs = 20000) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(PROXY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          signal: controller.signal,
          body: JSON.stringify(payload)
        });
        clearTimeout(timer);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return await res.json();
      } catch (err) {
        clearTimeout(timer);
        throw err;
      }
    }

    async function askBot(userText) {
      const instantReply = presetAnswers[userText] || replyCache[userText];
      if (instantReply) {
        const typingEl = addMsg('<span class="de-typing">المستكشف الذكي يكتب الإجابة... ⏳</span>', 'bot');
        setTimeout(() => {
          chatHistory.push({ role: 'user', content: userText });
          chatHistory.push({ role: 'assistant', content: instantReply });
          if (chatHistory.length > 8) chatHistory = chatHistory.slice(-8);
          typingEl.innerHTML = formatMarkdown(instantReply);
          msgs.scrollTop = msgs.scrollHeight;
          showToast(instantReply, 6000);
        }, 350);
        return;
      }

      chatHistory.push({ role: 'user', content: userText });
      const typingEl = addMsg('<span class="de-typing">المستكشف الذكي يكتب الإجابة... ⏳</span>', 'bot');
      sendBtn.disabled = true;

      try {
        const data = await callProxy({
          mode: 'chat',
          systemPrompt: systemInstruction,
          history: chatHistory.slice(-7, -1),
          message: userText
        }, 20000);

        if (!data || !data.ok || !data.reply) {
          throw new Error((data && data.error) || 'تعذر الحصول على إجابة');
        }

        const replyText = String(data.reply).trim();
        replyCache[userText] = replyText;
        chatHistory.push({ role: 'assistant', content: replyText });
        if (chatHistory.length > 8) chatHistory = chatHistory.slice(-8);
        typingEl.innerHTML = formatMarkdown(replyText);
        showToast(replyText, 6500);
      } catch (err) {
        chatHistory.pop();
        const errMsg = '⚠️ الخادم مزدحم حالياً، حاول مرة أخرى بعد قليل أو اختر من الأسئلة السريعة.';
        typingEl.innerHTML = errMsg;
        showToast(errMsg, 5000);
      } finally {
        sendBtn.disabled = false;
        msgs.scrollTop = msgs.scrollHeight;
      }
    }

    window.askHistoricalCharacter = async function askHistoricalCharacter(options = {}) {
      const characterName = String(options.characterName || 'شخصية تاريخية').trim();
      const personaPrompt = String(options.personaPrompt || '').trim();
      const question = String(options.question || '').trim();
      const voiceName = String(options.voiceName || 'Puck').trim();

      if (!question) throw new Error('يرجى كتابة سؤال أولاً');

      const cacheKey = `${characterName}::${voiceName}::${question}`;
      if (characterCache.has(cacheKey)) return characterCache.get(cacheKey);

      const data = await callProxy({
        mode: 'character',
        characterName,
        personaPrompt,
        question,
        voiceName
      }, 60000);

      if (!data || !data.ok || !data.reply) {
        throw new Error((data && data.error) || 'تعذر توليد إجابة الشخصية');
      }

      const result = {
        reply: String(data.reply).trim(),
        audio: data.audio || null,
        mimeType: data.mimeType || 'audio/wav'
      };
      characterCache.set(cacheKey, result);
      return result;
    };

    function handleAsk(text) {
      if (!text.trim() || sendBtn.disabled) return;
      addMsg(text.replace(/</g, '&lt;'), 'usr');
      askBot(text);
    }

    document.getElementById('de-form').onsubmit = (e) => {
      e.preventDefault();
      const val = input.value;
      input.value = '';
      handleAsk(val);
    };

    wrap.querySelectorAll('#de-chips button').forEach((b) => {
      b.onclick = () => handleAsk(b.getAttribute('data-q'));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initExplorerChatbot);
  } else {
    initExplorerChatbot();
  }
})();
