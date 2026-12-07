(function () {
  // إجمالي عدد الأنشطة والاختبارات في المنصة بالكامل
  const DEFAULT_TOTAL_ACTIVITIES =
    typeof window.EXPLORER_TOTAL_ACTIVITIES === "number" && window.EXPLORER_TOTAL_ACTIVITIES > 0
      ? window.EXPLORER_TOTAL_ACTIVITIES
      : 22;

  const STORAGE_PREFIX = "explorer_progress_v1_";
  let currentUid = null;
  let firestoreDb = null;
  let firestoreModule = null;

  let state = {
    completedIds: [],
    completedDetails: {}, // { [activityId]: { id, title, section, lesson, score, maxScore, answers, completedAt, lastAttemptAt } }
    totalActivities: DEFAULT_TOTAL_ACTIVITIES,
    percentage: 0,
    updatedAt: null
  };

  function resolveTotalActivities(candidate) {
    const num = Number(candidate);
    if (!Number.isFinite(num) || num <= 0) return DEFAULT_TOTAL_ACTIVITIES;
    // إذا كان الرقم المخزن 12 أو أقل من الإجمالي المعتمد، نرفع إلى الإجمالي المعتمد (22)
    return num < DEFAULT_TOTAL_ACTIVITIES ? DEFAULT_TOTAL_ACTIVITIES : num;
  }

  function computePercentage(completedCount, totalCount) {
    const safeTotal = Math.max(1, resolveTotalActivities(totalCount));
    const safeDone = Math.min(safeTotal, Math.max(0, Number(completedCount) || 0));
    return Math.round((safeDone / safeTotal) * 100);
  }

  function recalculateState() {
    const uniqueIds = Array.from(new Set(state.completedIds.filter(Boolean)));
    state.completedIds = uniqueIds;
    state.totalActivities = Math.max(
      DEFAULT_TOTAL_ACTIVITIES,
      resolveTotalActivities(state.totalActivities),
      uniqueIds.length
    );
    state.percentage = computePercentage(uniqueIds.length, state.totalActivities);
  }

  function getStorageKey(uid) {
    return STORAGE_PREFIX + (uid || "guest");
  }

  function saveLocalCache(uid) {
    if (!uid) return;
    try {
      recalculateState();
      localStorage.setItem(getStorageKey(uid), JSON.stringify(state));
    } catch (_) {}
  }

  function loadLocalCache(uid) {
    if (!uid) return null;
    try {
      const raw = localStorage.getItem(getStorageKey(uid));
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  function emitProgressEvent() {
    recalculateState();
    const snapshot = {
      uid: currentUid,
      completedCount: state.completedIds.length,
      totalActivities: state.totalActivities,
      percentage: state.percentage,
      completedIds: state.completedIds.slice(),
      completedDetails: Object.assign({}, state.completedDetails),
      updatedAt: state.updatedAt
    };
    window.__explorerProgress = snapshot;
    document.dispatchEvent(new CustomEvent("explorer:progress-updated", { detail: snapshot }));
    return snapshot;
  }

  async function syncToFirestore(uid) {
    if (!uid || !firestoreDb || !firestoreModule) return;
    try {
      recalculateState();
      const { doc, setDoc, serverTimestamp } = firestoreModule;
      const userRef = doc(firestoreDb, "users", uid);
      await setDoc(
        userRef,
        {
          progress: {
            completedIds: state.completedIds,
            completedDetails: state.completedDetails,
            completedCount: state.completedIds.length,
            totalActivities: state.totalActivities,
            percentage: state.percentage,
            updatedAt: new Date().toISOString()
          },
          progressUpdatedAt: serverTimestamp()
        },
        { merge: true }
      );
    } catch (err) {
      console.warn("تعذر مزامنة التقدم مع Firestore:", err);
    }
  }

  async function loadFromFirestore(uid) {
    if (!uid || !firestoreDb || !firestoreModule) return;
    try {
      const { doc, getDoc } = firestoreModule;
      const userRef = doc(firestoreDb, "users", uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data() || {};
        const remote = data.progress || {};
        const localCached = loadLocalCache(uid);

        const remoteIds = Array.isArray(remote.completedIds) ? remote.completedIds : [];
        const localIds = localCached && Array.isArray(localCached.completedIds) ? localCached.completedIds : [];

        state.completedIds = Array.from(new Set([...remoteIds, ...localIds]));
        state.completedDetails = Object.assign(
          {},
          remote.completedDetails || {},
          (localCached && localCached.completedDetails) || {}
        );
        state.totalActivities = Math.max(
          DEFAULT_TOTAL_ACTIVITIES,
          resolveTotalActivities(remote.totalActivities),
          localCached ? resolveTotalActivities(localCached.totalActivities) : DEFAULT_TOTAL_ACTIVITIES,
          state.completedIds.length
        );
        state.updatedAt = remote.updatedAt || (localCached && localCached.updatedAt) || new Date().toISOString();

        recalculateState();
        saveLocalCache(uid);
        emitProgressEvent();

        const hadOldTotal =
          (Number(remote.totalActivities) > 0 && Number(remote.totalActivities) < DEFAULT_TOTAL_ACTIVITIES) ||
          (localCached && Number(localCached.totalActivities) > 0 && Number(localCached.totalActivities) < DEFAULT_TOTAL_ACTIVITIES);

        if (localIds.some((id) => !remoteIds.includes(id)) || hadOldTotal) {
          await syncToFirestore(uid);
        }
      } else {
        const localCached = loadLocalCache(uid);
        if (localCached) {
          state.completedIds = Array.isArray(localCached.completedIds) ? localCached.completedIds : [];
          state.completedDetails = localCached.completedDetails || {};
          state.totalActivities = resolveTotalActivities(localCached.totalActivities);
          state.updatedAt = localCached.updatedAt || new Date().toISOString();
          recalculateState();
          saveLocalCache(uid);
          emitProgressEvent();
          await syncToFirestore(uid);
        }
      }
    } catch (err) {
      console.warn("تعذر قراءة التقدم من Firestore:", err);
    }
  }

  /*
    مثال للاستدعاء في أي صفحة نشاط:
    window.completeExplorerActivity("geo-lesson1-act1", {
      title: "نشاط قارات العالم",
      section: "الجغرافيا",
      lesson: "الدرس الأول: قارات العالم",
      score: 9,
      maxScore: 10,
      answers: [
        { question: "أكبر قارات العالم؟", chosen: "آسيا", correct: true }
      ]
    });
  */
  async function completeActivity(activityId, meta = {}) {
    const cleanId = String(activityId || "").trim();
    if (!cleanId) return emitProgressEvent();

    if (meta && Number(meta.totalActivities) > 0) {
      state.totalActivities = Math.max(
        DEFAULT_TOTAL_ACTIVITIES,
        resolveTotalActivities(state.totalActivities),
        Number(meta.totalActivities)
      );
    }

    const isNew = !state.completedIds.includes(cleanId);
    if (isNew) {
      state.completedIds.push(cleanId);
    }

    const prev = state.completedDetails[cleanId] || {};
    state.completedDetails[cleanId] = Object.assign({}, prev, {
      id: cleanId,
      title: meta.title || prev.title || cleanId,
      section: meta.section || prev.section || "عام",
      lesson: meta.lesson || prev.lesson || "",
      score: typeof meta.score !== "undefined" ? meta.score : (prev.score ?? null),
      maxScore: typeof meta.maxScore !== "undefined" ? meta.maxScore : (prev.maxScore ?? null),
      answers: Array.isArray(meta.answers) ? meta.answers : (prev.answers || []),
      completedAt: prev.completedAt || new Date().toISOString(),
      lastAttemptAt: new Date().toISOString()
    });
    state.updatedAt = new Date().toISOString();

    const snapshot = emitProgressEvent();
    if (currentUid) {
      saveLocalCache(currentUid);
      await syncToFirestore(currentUid);
    }
    return snapshot;
  }

  function setTotalActivities(total) {
    const num = Number(total);
    if (num > 0) {
      state.totalActivities = Math.max(num, state.completedIds.length);
      if (currentUid) saveLocalCache(currentUid);
      return emitProgressEvent();
    }
    return emitProgressEvent();
  }

  function getProgress() {
    return emitProgressEvent();
  }

  window.completeExplorerActivity = completeActivity;
  window.markActivityCompleted = completeActivity;
  window.setExplorerTotalActivities = setTotalActivities;
  window.getExplorerProgress = getProgress;

  (async function initFirebaseProgress() {
    try {
      const configPath = window.location.pathname.split("/").length > 2 ? "../firebase-config.js" : "./firebase-config.js";
      const firebaseAppModule = await import(configPath);
      const authModule = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
      const fsMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");

      firestoreModule = fsMod;
      const app = firebaseAppModule.default || (firebaseAppModule.auth && firebaseAppModule.auth.app);
      firestoreDb = firebaseAppModule.db || (app ? fsMod.getFirestore(app) : null);

      const auth = firebaseAppModule.auth;
      if (!auth) return;

      authModule.onAuthStateChanged(auth, async (user) => {
        if (user) {
          currentUid = user.uid;
          window.__explorerUid = user.uid;

          const cached = loadLocalCache(user.uid);
          if (cached) {
            state.completedIds = Array.isArray(cached.completedIds) ? cached.completedIds : [];
            state.completedDetails = cached.completedDetails || {};
            state.totalActivities = resolveTotalActivities(cached.totalActivities);
            state.updatedAt = cached.updatedAt || null;
            recalculateState();
            saveLocalCache(user.uid);
            emitProgressEvent();
          }

          await loadFromFirestore(user.uid);
        } else {
          currentUid = null;
          window.__explorerUid = null;
          state = {
            completedIds: [],
            completedDetails: {},
            totalActivities: DEFAULT_TOTAL_ACTIVITIES,
            percentage: 0,
            updatedAt: null
          };
          emitProgressEvent();
        }
      });
    } catch (err) {
      console.warn("لم يتم تهيئة تتبع التقدم السحابي بعد:", err);
      emitProgressEvent();
    }
  })();
})();
