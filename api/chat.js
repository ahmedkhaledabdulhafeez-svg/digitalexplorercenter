export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const mode = body.mode || 'chat';

    const trKey = process.env.TOKENROUTER_API_KEY || '';
    const trBase = (process.env.TOKENROUTER_BASE_URL || 'https://api.tokenrouter.com/v1').replace(/\/+$/, '');
    const trModel = body.model || process.env.TOKENROUTER_MODEL || 'deepseek-chat';
    const geminiKey = process.env.GEMINI_API_KEY || '';

    if (!trKey) {
      return res.status(500).json({ ok: false, error: 'TOKENROUTER_API_KEY غير مضبوط' });
    }

    let messages = [];
    let maxTokens = 750;

    if (mode === 'character') {
      const charName = body.characterName || 'شخصية تاريخية';
      const persona =
        body.personaPrompt ||
        `أنت ${charName} من منهج الدراسات الاجتماعية للصف الثالث الإعدادي بمصر. أجب بلسان الشخصية بوضوح ودقة تاريخية وبإيجاز من 2 إلى 4 جمل مناسبة للنطق الصوتي.`;
      const question = String(body.question || '').trim();
      if (!question) {
        return res.status(400).json({ ok: false, error: 'السؤال فارغ' });
      }
      messages = [
        { role: 'system', content: persona },
        { role: 'user', content: question }
      ];
      // رفعنا الحد من 220 إلى 600 عشان ما يخلصش في التفكير الداخلي للموديل
      maxTokens = 600;
    } else {
      const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
      const sysPrompt =
        (body.systemPrompt ||
          'أنت مساعد تعليمي ذكي لطلاب الصف الثالث الإعدادي في منصة مركز المستكشف الرقمي لمادة الدراسات الاجتماعية. أجب بدقة ووضوح واختصار مفيد باللغة العربية.') +
        '\n- اجعل الشرح منظماً في نقاط موجزة وواضحة حتى لا يطول الرد.';
      messages = [{ role: 'system', content: sysPrompt }, ...history];
      if (body.message) {
        messages.push({ role: 'user', content: String(body.message) });
      }
    }

    async function requestCompletion() {
      const trRes = await fetch(`${trBase}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${trKey}`
        },
        body: JSON.stringify({
          model: trModel,
          messages,
          temperature: 0.65,
          max_tokens: maxTokens
        })
      });

      const trData = await trRes.json().catch(() => ({}));
      const msg = trData.choices?.[0]?.message || {};
      const replyText = (msg.content || msg.reasoning_content || '').trim();
      return { trRes, trData, replyText };
    }

    let { trRes, trData, replyText } = await requestCompletion();

    // إعادة محاولة تلقائية مرة واحدة عند 502 أو رد فارغ من الموديل المجاني
    if (trRes.status === 502 || (trRes.ok && !replyText)) {
      await new Promise((r) => setTimeout(r, 800));
      ({ trRes, trData, replyText } = await requestCompletion());
    }

    if (!trRes.ok) {
      return res.status(trRes.status).json({
        ok: false,
        error: (trData.error && trData.error.message) || `خطأ من TokenRouter (${trRes.status})`
      });
    }

    if (!replyText) {
      return res.status(502).json({
        ok: false,
        error: 'لم يتم استلام نص من النموذج'
      });
    }

    const reply = replyText;
    let ttsError = null;

    if (mode === 'character') {
      if (!geminiKey) {
        ttsError = 'GEMINI_API_KEY غير مضبوط في بيئة التشغيل';
      } else {
        const voiceName = body.voiceName || 'Puck';
        const candidateModels = [
          process.env.GEMINI_TTS_MODEL,
          'gemini-2.5-flash-preview-tts',
          'gemini-3.8-flash-tts'
        ].filter((m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx);

        for (const ttsModel of candidateModels) {
          try {
            const ttsUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(ttsModel)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
            const ttsRes = await fetch(ttsUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: reply }] }],
                generationConfig: {
                  responseModalities: ['AUDIO'],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName }
                    }
                  }
                }
              })
            });

            if (ttsRes.ok) {
              const ttsJson = await ttsRes.json().catch(() => ({}));
              const parts = ttsJson.candidates?.[0]?.content?.parts || [];
              const audioPart = parts.find((p) => p && (p.inlineData || p.inline_data));
              const inlineData = audioPart ? (audioPart.inlineData || audioPart.inline_data) : null;

              if (inlineData && inlineData.data) {
                return res.status(200).json({
                  ok: true,
                  reply,
                  audio: inlineData.data,
                  mimeType: inlineData.mimeType || inlineData.mime_type || 'audio/wav',
                  ttsModel
                });
              }
              ttsError = `لم يرجع ${ttsModel} بيانات صوتية`;
            } else {
              const errJson = await ttsRes.json().catch(() => ({}));
              const msg = (errJson.error && errJson.error.message) || `HTTP ${ttsRes.status}`;
              ttsError = `${ttsModel}: ${msg}`;
              console.error('Gemini TTS HTTP Error:', ttsError);
            }
          } catch (ttsErr) {
            ttsError = `${ttsModel}: ${ttsErr.message || String(ttsErr)}`;
            console.error('Gemini TTS Error:', ttsError);
          }
        }
      }
    }

    return res.status(200).json({ ok: true, reply, audio: null, ttsError });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || String(err) });
  }
}
