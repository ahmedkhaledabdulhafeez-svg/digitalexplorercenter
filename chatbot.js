function playAudioData(result) {
  stopSpeech();
  currentGeneratedAudioData = result;
  speechAudio = new Audio(`data:${result.mimeType || 'audio/wav'};base64,${result.audio}`);
  speechAudio.onplay = () => setSpeakingUI(true, 'يتحدث الآن بصوت إسماعيل باشا');
  speechAudio.onended = speechAudio.onerror = () => setSpeakingUI(false);
  speechAudio.play().catch((error) => {
    console.error(error);
    setSpeakingUI(false, 'اضغط تشغيل للسماح بالصوت');
  });
}

async function askDirectQuestion() {
  const input = document.getElementById('directQuestionInput');
  const askBtn = document.getElementById('directAskBtn');
  const question = (input.value || '').trim();
  if (!question) {
    input.focus();
    return;
  }

  if (typeof window.askHistoricalCharacter !== 'function') {
    setSpeakingUI(false, 'تعذر تحميل خدمة الشات بوت الموحدة');
    return;
  }

  document.querySelectorAll('.qbtn').forEach(b => b.classList.remove('active'));
  stopCardSpeech();
  stopSpeech();

  const requestId = ++speechRequestId;
  currentSpeechText = question;
  currentSpeechAudioUrl = null;
  currentGeneratedAudioData = null;

  const outputBox = document.getElementById('dialogueOutputBox');
  outputBox.classList.add('open');
  document.getElementById('speechBubbleText').innerText = `"${question}"`;

  askBtn.disabled = true;
  setSpeakingUI(true, 'جارٍ توليد الإجابة وتجهيز الصوت...');

  try {
    const result = await window.askHistoricalCharacter({
      characterName: 'إسماعيل باشا',
      personaPrompt: 'أنت الخديوي إسماعيل باشا، حاكم مصر (1863 - 1879م) من منهج الدراسات الاجتماعية للصف الثالث الإعدادي. أجب بلسان الشخصية بوضوح ودقة تاريخية وبإيجاز من 2 إلى 4 جمل مناسبة للنطق الصوتي.',
      question,
      voiceName: 'Puck'
    });

    if (requestId !== speechRequestId) return;

    currentSpeechText = result.reply;
    document.getElementById('speechBubbleText').innerText = `"${result.reply}"`;

    if (result.audio) {
      playAudioData(result);
    } else {
      setSpeakingUI(false, 'تم توليد الإجابة النصية (الصوت غير متاح حالياً)');
    }
  } catch (error) {
    if (requestId !== speechRequestId) return;
    console.error('Character AI:', error);
    setSpeakingUI(false, 'تعذر توليد الرد حالياً؛ جرّب مرة أخرى أو اختر سؤالاً جاهزاً');
  } finally {
    askBtn.disabled = false;
  }
}

function togglePlaySpeech() {
  if (isSpeaking) {
    stopSpeech();
  } else if (currentSpeechAudioUrl) {
    playPreloadedAudio(currentSpeechAudioUrl, currentSpeechText);
  } else if (currentGeneratedAudioData && currentGeneratedAudioData.audio) {
    playAudioData(currentGeneratedAudioData);
  }
}
