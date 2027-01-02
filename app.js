/**
 * SayItLikeUS — Minimalist Studio Controller (US English + Saigon Vietnamese Meaning)
 */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    saved: "sayitlikeus_saved_v1",
    settings: "sayitlikeus_settings_v1",
    micReloadFlag: "sayitlikeus_mic_reloaded_v1",
    brandResetFlag: "sayitlikeus_brand_reset_v1"
  };

  const DEFAULT_FAST_MODEL = "gemini-3.5-flash-lite";

  const TONE_LABELS = {
    everyday: "Đời sống hàng ngày (Everyday US)",
    casual: "Thân mật / Bạn bè (Casual)",
    workplace: "Công sở Mỹ lịch sự (US Workplace)",
    texting: "Nhắn tin / Slack nhanh (Texting)"
  };

  const TONE_LABELS_SHORT = {
    everyday: "Đời sống Mỹ",
    casual: "Thân mật",
    workplace: "Công sở Mỹ",
    texting: "Nhắn tin"
  };

  function getToneBadgeText(tone) {
    const isMobile = window.matchMedia && window.matchMedia("(max-width: 600px)").matches;
    if (isMobile) return TONE_LABELS_SHORT[tone] || TONE_LABELS_SHORT.everyday;
    return TONE_LABELS[tone] || TONE_LABELS.everyday;
  }

  function getEngineTagText(result) {
    const isMobile = window.matchMedia && window.matchMedia("(max-width: 600px)").matches;
    if (result.engine === "gemini") {
      return isMobile ? formatShortModelLabel(result.model) : `Gemini · ${result.model}`;
    }
    return isMobile ? "Free Engine" : result.model || "Free Smart Engine";
  }

  const state = {
    activeTone: "everyday",
    currentResult: null,
    lastInput: "",
    isLoading: false,
    activeAbortController: null,
    hasLocalServer: false,
    hasEnvApiKey: false,
    mediaRecorder: null,
    mediaStream: null,
    audioChunks: [],
    micAudioCtx: null,
    micAnalyser: null,
    micSilenceInterval: null,
    micTimerInterval: null,
    micStartedAt: 0,
    micLastVoiceAt: 0,
    micHasDetectedVoice: false,
    micCancelFlag: false,
    micCooldownUntil: 0,
    micState: "idle", // "idle" | "listening" | "processing"
    micUsedInPage: false,
    micSessionId: 0,
    micLastTapAt: 0,
    micStartAckTimer: null,
    micStopFallbackTimer: null,
    micConsecutiveErrors: 0,
    settings: {
      mode: "local",
      model: DEFAULT_FAST_MODEL,
      transport: "",
      apiKey: "",
      settingsVersion: 2
    },
    saved: []
  };

  // DOM References
  const el = {
    brandResetBtn: document.getElementById("brandResetBtn"),
    sourceInput: document.getElementById("sourceInput"),
    charCount: document.getElementById("charCount"),
    rewriteBtn: document.getElementById("rewriteBtn"),
    randomBtn: document.getElementById("randomBtn"),
    clearBtn: document.getElementById("clearBtn"),
    pasteBtn: document.getElementById("pasteBtn"),
    micBtn: document.getElementById("micBtn"),
    micStatusBar: document.getElementById("micStatusBar"),
    micStatusText: document.getElementById("micStatusText"),
    micTimer: document.getElementById("micTimer"),
    micCancelBtn: document.getElementById("micCancelBtn"),
    micFinishBtn: document.getElementById("micFinishBtn"),
    iosMicTip: document.getElementById("iosMicTip"),
    dismissIosTipBtn: document.getElementById("dismissIosTipBtn"),

    outputPanel: document.getElementById("outputPanel"),
    emptyState: document.getElementById("emptyState"),
    loadingState: document.getElementById("loadingState"),
    loadingSub: document.getElementById("loadingSub"),
    cancelLoadingBtn: document.getElementById("cancelLoadingBtn"),
    errorBanner: document.getElementById("errorBanner"),
    errorText: document.getElementById("errorText"),
    fallbackLocalBtn: document.getElementById("fallbackLocalBtn"),
    resultView: document.getElementById("resultView"),

    activeToneBadge: document.getElementById("activeToneBadge"),
    engineTag: document.getElementById("engineTag"),
    rewrittenSentence: document.getElementById("rewrittenSentence"),
    speakNormalBtn: document.getElementById("speakNormalBtn"),
    speakSlowBtn: document.getElementById("speakSlowBtn"),
    copyBtn: document.getElementById("copyBtn"),
    saveBtn: document.getElementById("saveBtn"),
    saveBtnLabel: document.getElementById("saveBtnLabel"),

    saigonMeaningCard: document.getElementById("saigonMeaningCard"),
    saigonMeaningText: document.getElementById("saigonMeaningText"),
    aiUpgradeHint: document.getElementById("aiUpgradeHint"),
    openAiFromHintBtn: document.getElementById("openAiFromHintBtn"),

    engineStatusBtn: document.getElementById("engineStatusBtn"),
    engineDot: document.getElementById("engineDot"),
    engineLabel: document.getElementById("engineLabel"),
    phrasebookBtn: document.getElementById("phrasebookBtn"),
    savedCountBadge: document.getElementById("savedCountBadge"),

    drawerBackdrop: document.getElementById("drawerBackdrop"),
    phrasebookDrawer: document.getElementById("phrasebookDrawer"),
    closeDrawerBtn: document.getElementById("closeDrawerBtn"),
    phraseSearch: document.getElementById("phraseSearch"),
    exportPhrasesBtn: document.getElementById("exportPhrasesBtn"),
    savedList: document.getElementById("savedList"),

    settingsModal: document.getElementById("settingsModal"),
    closeSettingsBtn: document.getElementById("closeSettingsBtn"),
    cancelSettingsBtn: document.getElementById("cancelSettingsBtn"),
    saveSettingsBtn: document.getElementById("saveSettingsBtn"),
    geminiConfigBox: document.getElementById("geminiConfigBox"),
    geminiModelSelect: document.getElementById("geminiModelSelect"),
    geminiApiKeyInput: document.getElementById("geminiApiKeyInput"),
    toggleKeyVisBtn: document.getElementById("toggleKeyVisBtn"),
    testKeyBtn: document.getElementById("testKeyBtn"),
    keyTestResult: document.getElementById("keyTestResult"),
    envKeyNotice: document.getElementById("envKeyNotice"),

    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add("hidden");
    }, 2400);
  }

  function loadStorage() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.saved) || "[]");
      if (Array.isArray(saved)) state.saved = saved;
    } catch (_) {}
    try {
      const settings = JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) || "null");
      if (settings && typeof settings === "object") {
        state.settings = { ...state.settings, ...settings };
        // One-time upgrade to fastest default model (gemini-3.5-flash-lite)
        if (!settings.settingsVersion || settings.settingsVersion < 2) {
          if (!settings.model || settings.model === "gemini-helium") {
            state.settings.model = DEFAULT_FAST_MODEL;
            state.settings.transport = "";
          }
          state.settings.settingsVersion = 2;
          localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
        }
      }
    } catch (_) {}
  }

  function persistSaved() {
    localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(state.saved));
    el.savedCountBadge.textContent = String(state.saved.length);
  }

  function persistSettings() {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
    updateEnginePill();
  }

  async function checkServerHealth() {
    try {
      const res = await fetch("/api/health");
      if (!res.ok) return;
      const data = await res.json();
      state.hasLocalServer = Boolean(data.ok);
      state.hasEnvApiKey = Boolean(data.hasEnvApiKey);
      if (state.hasEnvApiKey) {
        el.envKeyNotice.textContent =
          "Server đã phát hiện biến môi trường GEMINI_API_KEY — bạn có thể để trống ô trên và dùng Gemini AI ngay.";
      }
    } catch (_) {
      state.hasLocalServer = false;
    }
  }

  function formatShortModelLabel(model) {
    const m = String(model || "").toLowerCase();
    if (m.includes("3.5-flash-lite")) return "Flash 3.5 Lite";
    if (m.includes("helium")) return "Gemini Helium";
    if (m.includes("neon")) return "Gemini Neon";
    if (m.includes("carbon")) return "Gemini Carbon";
    if (m.includes("flash")) return model.replace(/^gemini-/i, "Gemini ");
    return model || "Gemini AI";
  }

  function canUseAiAudio() {
    const hasGemini =
      state.settings.mode === "gemini" && (Boolean(state.settings.apiKey) || state.hasEnvApiKey);
    const hasRecorder =
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) &&
      typeof window.MediaRecorder !== "undefined";
    return hasGemini && hasRecorder;
  }

  function updateEnginePill() {
    const isMobile = window.matchMedia && window.matchMedia("(max-width: 600px)").matches;
    if (state.settings.mode === "gemini") {
      el.engineDot.classList.add("gemini");
      el.engineLabel.textContent = isMobile
        ? formatShortModelLabel(state.settings.model)
        : `Gemini AI · ${state.settings.model}`;
    } else {
      el.engineDot.classList.remove("gemini");
      el.engineLabel.textContent = isMobile ? "Free Engine" : "Free Smart Engine";
    }
  }

  function autoResizeTextarea() {
    const ta = el.sourceInput;
    if (!ta) return;
    ta.style.height = "auto";
    const maxH = window.innerWidth <= 600 ? 220 : 320;
    ta.style.height = `${Math.min(ta.scrollHeight, maxH)}px`;
  }

  function updateCharCount() {
    const len = el.sourceInput.value.length;
    el.charCount.textContent = `${len} / 800 ký tự`;
    if (el.clearBtn) {
      el.clearBtn.disabled = len === 0;
    }
    autoResizeTextarea();
  }

  function syncToneTabs() {
    document.querySelectorAll(".tone-tab").forEach((tab) => {
      const active = tab.dataset.tone === state.activeTone;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
  }

  function getActiveRewrittenText() {
    if (!state.currentResult || !state.currentResult.variants) return "";
    return state.currentResult.variants[state.activeTone] || state.currentResult.variants.everyday || "";
  }

  function getActiveSaigonText() {
    if (!state.currentResult) return "";
    const sg = state.currentResult.saigon_vi;
    if (typeof sg === "string") return sg;
    if (sg && typeof sg === "object") {
      return sg[state.activeTone] || sg.everyday || "";
    }
    return "";
  }

  function isCurrentSaved() {
    const text = getActiveRewrittenText();
    return state.saved.some((item) => item.rewritten === text);
  }

  function updateSaveButtonState() {
    const saved = isCurrentSaved();
    el.saveBtn.classList.toggle("active-saved", saved);
    el.saveBtnLabel.textContent = saved ? "Đã lưu" : "Lưu sổ tay";
  }

  function setOutputPanelEmpty(isEmpty) {
    if (el.outputPanel) {
      el.outputPanel.classList.toggle("is-empty", Boolean(isEmpty));
    }
  }

  function renderResult(result) {
    state.currentResult = result;
    setOutputPanelEmpty(false);
    el.emptyState.classList.add("hidden");
    el.loadingState.classList.add("hidden");
    el.resultView.classList.remove("hidden");

    syncToneTabs();
    const activeText = getActiveRewrittenText();
    const saigonText = getActiveSaigonText();

    el.activeToneBadge.textContent = getToneBadgeText(state.activeTone);
    el.engineTag.textContent = getEngineTagText(result);
    el.rewrittenSentence.textContent = activeText;

    if (saigonText) {
      el.saigonMeaningText.textContent = saigonText;
      el.saigonMeaningCard.classList.remove("hidden");
    } else {
      el.saigonMeaningCard.classList.add("hidden");
    }

    el.aiUpgradeHint.classList.toggle("hidden", !result.noRealChange);
    updateSaveButtonState();

    // On iPhone/mobile, smoothly reveal the result card if it sits below the fold
    if (window.innerWidth <= 960 && el.outputPanel) {
      requestAnimationFrame(() => {
        const rect = el.outputPanel.getBoundingClientRect();
        if (rect.bottom > window.innerHeight || rect.top < 56) {
          el.outputPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    }
  }

  function updateActiveToneView() {
    if (!state.currentResult) return;
    syncToneTabs();
    const activeText = getActiveRewrittenText();
    const saigonText = getActiveSaigonText();
    el.activeToneBadge.textContent = getToneBadgeText(state.activeTone);
    el.rewrittenSentence.textContent = activeText;
    if (saigonText) {
      el.saigonMeaningText.textContent = saigonText;
      el.saigonMeaningCard.classList.remove("hidden");
    }
    updateSaveButtonState();
  }

  // --- Gemini API Helpers ---
  async function fetchWithTimeout(url, options = {}, timeoutMs = 28000) {
    const controller = new AbortController();
    state.activeAbortController = controller;
    const timer = setTimeout(() => controller.abort("timeout"), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } catch (err) {
      if (err && err.name === "AbortError") {
        if (controller.signal.reason === "user_cancel") {
          throw new Error("Đã hủy yêu cầu theo ý bạn.");
        }
        throw new Error(`Hết thời gian chờ (${Math.round(timeoutMs / 1000)}s) khi gọi Gemini API.`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
      if (state.activeAbortController === controller) {
        state.activeAbortController = null;
      }
    }
  }

  async function discoverAccountModels(apiKey) {
    const res = await fetchWithTimeout(
      "https://generativelanguage.googleapis.com/v1beta/models?pageSize=100",
      { headers: { "x-goog-api-key": apiKey } },
      10000
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `API Key không hợp lệ (HTTP ${res.status})`);
    }
    return (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => String(m.name || "").replace(/^models\//, ""))
      .filter((id) => id.startsWith("gemini-") && !/embedding|tts|image|vision|audio|live|transcribe|robotics|aqa/i.test(id));
  }

  function pickBestAvailableModel(available, preferred) {
    if (!available || !available.length) return preferred || DEFAULT_FAST_MODEL;
    if (preferred && available.includes(preferred)) return preferred;
    const priorityPatterns = [
      /^gemini-3\.5-flash-lite$/i,
      /^gemini-.*flash-lite/i,
      /^gemini-helium$/i,
      /^gemini-4-hydrogen$/i,
      /^gemini-3.*flash/i,
      /^gemini-.*flash(?!.*8b)/i,
      /^gemini-4-neon$/i,
      /^gemini-/i
    ];
    for (const rx of priorityPatterns) {
      const hit = available.find((m) => rx.test(m));
      if (hit) return hit;
    }
    return available[0];
  }

  function populateModelSelectWithDiscovered(models, activeModel) {
    if (!models || !models.length) return;
    const existing = new Set(Array.from(el.geminiModelSelect.options).map((o) => o.value));
    models.forEach((id) => {
      if (!existing.has(id)) {
        const opt = document.createElement("option");
        opt.value = id;
        opt.textContent = `${id} (Có sẵn trên tài khoản của bạn)`;
        el.geminiModelSelect.appendChild(opt);
        existing.add(id);
      }
    });
    if (activeModel && existing.has(activeModel)) {
      el.geminiModelSelect.value = activeModel;
    }
  }

  function parseJsonSafely(text) {
    const cleaned = String(text || "")
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    return JSON.parse(cleaned);
  }

  async function callGeminiDirectFromBrowser(text, model, apiKey, onProgress, audioPayload = null) {
    const notify = (msg) => {
      if (typeof onProgress === "function") onProgress(msg);
    };

    const isAudio = Boolean(audioPayload && audioPayload.data && audioPayload.mimeType);

    const schemaProps = {
      variants: {
        type: "object",
        properties: {
          everyday: { type: "string" },
          casual: { type: "string" },
          workplace: { type: "string" },
          texting: { type: "string" }
        },
        required: ["everyday", "casual", "workplace", "texting"]
      },
      saigon_vi: {
        type: "object",
        properties: {
          everyday: { type: "string" },
          casual: { type: "string" },
          workplace: { type: "string" },
          texting: { type: "string" }
        },
        required: ["everyday", "casual", "workplace", "texting"]
      }
    };
    const requiredFields = ["variants", "saigon_vi"];
    if (isAudio) {
      schemaProps.transcript = {
        type: "string",
        description: "Exact transcript of what the speaker said in the audio (keep English, Vietnamese, or mixed words as spoken)."
      };
      requiredFields.unshift("transcript");
    }

    const schema = {
      type: "object",
      properties: schemaProps,
      required: requiredFields
    };

    const systemInstruction = isAudio
      ? "American English coach for Vietnamese speakers. Listen to the audio and AUTOMATICALLY detect whether the speaker is speaking English (including accented/broken English), Vietnamese, or mixed Vietnamese-English. Output concise JSON only: `transcript` (accurate transcription in the exact spoken language(s); return empty string \"\" if silent/no speech; ignore brief hesitation fillers like uh/um/ờ/à when rewriting), `variants` (4 natural everyday US English tones: everyday, casual, workplace, texting), `saigon_vi` (4 matching natural Southern Saigon Vietnamese meanings using warm Saigon phrasing like hông/nha/nè/xíu/tụi nó/quá trời/giùm/á)."
      : "American English coach for Vietnamese speakers. Convert the input (awkward English or Vietnamese) into 4 realistic everyday US English variants (everyday, casual, workplace, texting) + 4 matching Southern Saigon Vietnamese meanings (`saigon_vi`, warm natural Saigon phrasing like hông/nha/nè/xíu/tụi nó/quá trời/giùm/á). Concise JSON only.";

    const userPrompt = isAudio
      ? "Auto-detect English or Vietnamese (or mixed) from the audio, transcribe accurately, and rewrite into 4 US English variants + 4 Saigon Vietnamese meanings."
      : text;

    const interactionsInput = isAudio
      ? [
          { type: "text", text: userPrompt },
          { type: "audio", data: audioPayload.data, mime_type: audioPayload.mimeType }
        ]
      : userPrompt;

    const gcParts = isAudio
      ? [
          { text: userPrompt },
          { inlineData: { mimeType: audioPayload.mimeType, data: audioPayload.data } }
        ]
      : [{ text: userPrompt }];

    const chosenModel = model || DEFAULT_FAST_MODEL;
    function thinkingLevelFor(m) {
      return /lite|3\.6-flash|3-flash/i.test(m) ? "minimal" : "low";
    }

    async function tryInteractionsEndpoint(url, transportId, targetModel) {
      notify(`Đang gọi ${targetModel}...`);
      const reqBody = JSON.stringify({
        model: targetModel,
        system_instruction: systemInstruction,
        input: interactionsInput,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema
        },
        generation_config: {
          thinking_level: thinkingLevelFor(targetModel),
          max_output_tokens: 560
        }
      });
      try {
        const res = await fetchWithTimeout(
          url,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            body: reqBody
          },
          32000
        );
        const json = await res.json().catch(() => ({}));
        if (res.ok) {
          const steps = json.steps || [];
          const textChunks = [];
          for (let i = steps.length - 1; i >= 0; i--) {
            const step = steps[i];
            if (step.type !== "model_output") {
              if (textChunks.length) break;
              continue;
            }
            const joined = (step.content || [])
              .filter((c) => c.type === "text" && c.text)
              .map((c) => c.text)
              .join("");
            if (joined) textChunks.unshift(joined);
          }
          const outputText = textChunks.join("").trim();
          if (outputText) {
            const parsed = parseJsonSafely(outputText);
            parsed.engine = "gemini";
            parsed.model = targetModel;
            parsed.transport = transportId;
            return { ok: true, parsed };
          }
          return { ok: false, status: 200, errMsg: "Gemini trả về phản hồi rỗng.", fatal: false };
        }
        const errMsg = json?.error?.message || `Gemini API HTTP ${res.status}`;
        return {
          ok: false,
          status: res.status,
          errMsg,
          fatal: res.status === 401 || res.status === 403 || res.status === 429
        };
      } catch (err) {
        return {
          ok: false,
          status: 0,
          errMsg: err.message || "Lỗi mạng khi kết nối Google API",
          fatal: /Đã hủy/.test(err.message || "")
        };
      }
    }

    async function tryGenerateContent(targetModel) {
      notify(isAudio ? `Đang nghe & chuyển bằng ${targetModel}...` : `Đang xử lý siêu nhanh (${targetModel})...`);
      const genConfig = {
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 560,
        thinkingConfig: { thinkingLevel: thinkingLevelFor(targetModel) }
      };

      async function sendGc(cfg) {
        return fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: [{ role: "user", parts: gcParts }],
              generationConfig: cfg
            })
          },
          32000
        );
      }

      try {
        let gcRes = await sendGc(genConfig);
        let gcJson = await gcRes.json().catch(() => ({}));
        if (!gcRes.ok && gcRes.status === 400 && /thinking/i.test(gcJson?.error?.message || "")) {
          const { thinkingConfig, ...plainCfg } = genConfig;
          gcRes = await sendGc(plainCfg);
          gcJson = await gcRes.json().catch(() => ({}));
        }
        if (!gcRes.ok) {
          return {
            ok: false,
            errMsg: gcJson?.error?.message || `Gemini API HTTP ${gcRes.status}`,
            fatal: gcRes.status === 401 || gcRes.status === 403 || gcRes.status === 429
          };
        }
        const outputText = (gcJson.candidates?.[0]?.content?.parts || [])
          .map((p) => p.text || "")
          .join("")
          .trim();
        if (!outputText) return { ok: false, errMsg: "Gemini API trả về nội dung trống.", fatal: false };
        const parsed = parseJsonSafely(outputText);
        parsed.engine = "gemini";
        parsed.model = targetModel;
        parsed.transport = "generate_content";
        return { ok: true, parsed };
      } catch (err) {
        return {
          ok: false,
          errMsg: err.message || "Lỗi mạng khi kết nối Google API",
          fatal: /Đã hủy/.test(err.message || "")
        };
      }
    }

    function saveWinningRoute(parsed) {
      state.settings.model = parsed.model;
      state.settings.transport = parsed.transport || "";
      persistSettings();
      return parsed;
    }

    // Fast path: jump straight to cached winning transport
    if (state.settings.transport === "generate_content") {
      const fastGc = await tryGenerateContent(chosenModel);
      if (fastGc.ok) return saveWinningRoute(fastGc.parsed);
      if (fastGc.fatal) throw new Error(fastGc.errMsg);
    } else if (state.settings.transport === "interactions_v1beta") {
      const fastBeta = await tryInteractionsEndpoint(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        "interactions_v1beta",
        chosenModel
      );
      if (fastBeta.ok) return saveWinningRoute(fastBeta.parsed);
      if (fastBeta.fatal) throw new Error(fastBeta.errMsg);
    }

    const v1 = await tryInteractionsEndpoint(
      "https://generativelanguage.googleapis.com/v1/interactions",
      "interactions_v1",
      chosenModel
    );
    if (v1.ok) return saveWinningRoute(v1.parsed);
    if (v1.fatal) throw new Error(v1.errMsg);

    const v1b = await tryInteractionsEndpoint(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      "interactions_v1beta",
      chosenModel
    );
    if (v1b.ok) return saveWinningRoute(v1b.parsed);
    if (v1b.fatal) throw new Error(v1b.errMsg);

    notify("Đang tìm model khả dụng trên tài khoản của bạn...");
    let available = [];
    try {
      available = await discoverAccountModels(apiKey);
    } catch (discErr) {
      throw new Error(discErr.message || v1b.errMsg || v1.errMsg);
    }

    const picked = pickBestAvailableModel(available, chosenModel);
    if (available.length) {
      populateModelSelectWithDiscovered(available, picked);
    }

    const gc = await tryGenerateContent(picked);
    if (gc.ok) return saveWinningRoute(gc.parsed);

    throw new Error(gc.errMsg || v1b.errMsg || v1.errMsg);
  }

  async function runRewrite(forceLocal = false) {
    const text = el.sourceInput.value.trim();
    if (!text) {
      showToast("Hãy nhập một câu trước nhé!");
      el.sourceInput.focus();
      return;
    }

    state.lastInput = text;
    el.errorBanner.classList.add("hidden");

    const useGemini = !forceLocal && state.settings.mode === "gemini";

    if (!useGemini) {
      state.isLoading = true;
      el.rewriteBtn.disabled = true;
      setOutputPanelEmpty(false);
      el.emptyState.classList.add("hidden");
      el.resultView.classList.add("hidden");
      el.loadingState.classList.remove("hidden");
      el.loadingSub.textContent = "Đang chỉnh câu chuẩn Mỹ & dịch nghĩa kiểu Sài Gòn...";
      try {
        const result = await window.SayEngine.rewriteFreeSmart(text, "everyday");
        renderResult(result);
      } finally {
        state.isLoading = false;
        el.rewriteBtn.disabled = false;
      }
      return;
    }

    if (!state.settings.apiKey && !state.hasEnvApiKey) {
      setOutputPanelEmpty(false);
      el.errorText.textContent = "Chưa có Gemini API Key. Hãy nhập key trong Cài đặt hoặc dùng Free Engine.";
      el.errorBanner.classList.remove("hidden");
      return;
    }

    state.isLoading = true;
    el.rewriteBtn.disabled = true;
    setOutputPanelEmpty(false);
    el.emptyState.classList.add("hidden");
    el.resultView.classList.add("hidden");
    el.loadingState.classList.remove("hidden");
    el.loadingSub.textContent = `Đang gọi ${state.settings.model}...`;

    try {
      let data;
      if (state.hasLocalServer && !state.settings.apiKey) {
        const response = await fetchWithTimeout(
          "/api/rewrite",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, context: "everyday", model: state.settings.model })
          },
          28000
        );
        data = await response.json();
        if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
      } else {
        data = await callGeminiDirectFromBrowser(
          text,
          state.settings.model,
          state.settings.apiKey,
          (msg) => {
            el.loadingSub.textContent = msg;
          }
        );
      }
      data.original = text;
      renderResult(data);
    } catch (err) {
      el.loadingState.classList.add("hidden");
      el.errorText.textContent = err.message || "Không thể kết nối server.";
      el.errorBanner.classList.remove("hidden");
      if (state.currentResult) {
        el.resultView.classList.remove("hidden");
      } else {
        el.emptyState.classList.remove("hidden");
      }
    } finally {
      state.isLoading = false;
      el.rewriteBtn.disabled = false;
    }
  }

  // --- American Pronunciation (Web Speech API) ---
  let speakDelayTimer = null;

  function setSpeakingButtonState(activeBtn) {
    if (el.speakNormalBtn) el.speakNormalBtn.classList.toggle("is-speaking", activeBtn === el.speakNormalBtn);
    if (el.speakSlowBtn) el.speakSlowBtn.classList.toggle("is-speaking", activeBtn === el.speakSlowBtn);
  }

  function speakAmerican(text, rate = 1.0, triggerBtn = null) {
    if (!text) return;
    if (!("speechSynthesis" in window)) {
      showToast("Trình duyệt không hỗ trợ đọc giọng nói.");
      return;
    }
    clearTimeout(speakDelayTimer);
    const wasSpeaking = window.speechSynthesis.speaking || window.speechSynthesis.pending;
    window.speechSynthesis.cancel();
    setSpeakingButtonState(null);

    const launchSpeech = () => {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "en-US";
      // Clamp cleanly so 0.5x is distinctly slow & clear on both iOS AVSpeechSynthesizer and Chrome
      utter.rate = Math.max(0.45, Math.min(1.2, Number(rate) || 1.0));
      utter.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang === "en-US" && /Google US English|Aria|Jenny|Samantha|Natural/i.test(v.name)) ||
        voices.find((v) => v.lang === "en-US") ||
        voices.find((v) => v.lang.startsWith("en"));
      if (preferred) utter.voice = preferred;

      utter.onstart = () => setSpeakingButtonState(triggerBtn);
      utter.onend = () => setSpeakingButtonState(null);
      utter.onerror = () => setSpeakingButtonState(null);

      window.speechSynthesis.speak(utter);
    };

    // Brief flush when interrupting active speech prevents iOS Safari/Chrome from ignoring the new rate
    if (wasSpeaking) {
      speakDelayTimer = setTimeout(launchSpeech, 45);
    } else {
      launchSpeech();
    }
  }

  // --- Unified AI Voice Engine (Auto-detects English / Vietnamese / Mixed) ---
  // Extended 2-minute duration + prolonged-hesitation patience (10s silence / 18s initial wait on Desktop/Android;
  // bare-metal zero-lag MediaRecorder on iOS so hesitations never cut off the speaker).
  const MIC_DEBOUNCE_MS = 300;
  const MIC_AI_MAX_SEC = 120;           // Up to 2 minutes per recording turn
  const MIC_INITIAL_SILENCE_MS = 18000; // Wait 18s if user hasn't started speaking yet
  const MIC_PAUSE_STOP_MS = 10000;      // Only auto-stop after 10s of continuous silence/hesitation

  function isIOSDevice() {
    if (typeof navigator === "undefined") return false;
    const ua = navigator.userAgent || "";
    return /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function formatTimerSec(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function nudgeRewriteButton() {
    el.rewriteBtn.classList.remove("pulse-ready");
    void el.rewriteBtn.offsetWidth;
    el.rewriteBtn.classList.add("pulse-ready");
    setTimeout(() => el.rewriteBtn.classList.remove("pulse-ready"), 1700);
  }

  function recordMicError(errorCode) {
    if (errorCode === "aborted") return;
    state.micConsecutiveErrors += 1;
    if (state.micConsecutiveErrors >= 2 && el.iosMicTip) {
      el.iosMicTip.classList.remove("hidden");
    }
  }

  function setMicUIState(nextState, customStatusText, options = {}) {
    state.micState = nextState;
    el.micBtn.classList.remove("recording", "processing");
    el.micStatusBar.classList.remove("is-processing");

    const showTimer = Boolean(options.showTimer);
    const showActions = Boolean(options.showActions);
    const showCancelOnly = Boolean(options.showCancelOnly);

    el.micTimer.classList.toggle("hidden", !showTimer);
    el.micCancelBtn.classList.toggle("hidden", !(showActions || showCancelOnly));
    el.micFinishBtn.classList.toggle("hidden", !showActions);

    if (nextState === "listening") {
      el.micBtn.disabled = false;
      el.micBtn.classList.add("recording");
      el.micBtn.setAttribute("aria-label", "Đang thu âm AI — chạm để dừng");
      el.micStatusText.textContent = customStatusText || "Thu âm AI · Tự hiểu Anh/Việt";
      el.micStatusBar.classList.remove("hidden");
    } else if (nextState === "processing") {
      el.micBtn.disabled = true;
      el.micBtn.classList.add("processing");
      el.micBtn.setAttribute("aria-label", "AI đang nhận diện giọng nói");
      el.micStatusText.textContent = customStatusText || "AI đang nhận diện...";
      el.micStatusBar.classList.add("is-processing");
      el.micStatusBar.classList.remove("hidden");
    } else {
      el.micBtn.disabled = false;
      el.micBtn.setAttribute("aria-label", "Thu âm bằng Micro AI (tự nhận diện Anh hoặc Việt)");
      el.micStatusBar.classList.add("hidden");
    }
  }

  function stopSilenceMonitor() {
    if (state.micSilenceInterval) {
      clearInterval(state.micSilenceInterval);
      state.micSilenceInterval = null;
    }
    state.micAnalyser = null;
    if (state.micAudioCtx) {
      const ctx = state.micAudioCtx;
      state.micAudioCtx = null;
      try {
        ctx.close().catch(() => {});
      } catch (_) {}
    }
  }

  function startDesktopSilenceMonitor(stream, sessionId) {
    // Keep iOS 100% bare-metal MediaRecorder (no AudioContext) so iPhone stays zero-lag and never drops audio!
    if (isIOSDevice()) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser); // Read-only: NOT connected to ctx.destination, ZERO ScriptProcessorNode!
      state.micAudioCtx = ctx;
      state.micAnalyser = analyser;

      const data = new Uint8Array(analyser.fftSize);
      let noiseFloor = 0.014;
      let sampleCount = 0;

      state.micSilenceInterval = setInterval(() => {
        if (sessionId !== state.micSessionId || state.micState !== "listening" || !state.micAnalyser) {
          stopSilenceMonitor();
          return;
        }
        try {
          analyser.getByteTimeDomainData(data);
        } catch (_) {
          return;
        }
        let sumSq = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / data.length);
        sampleCount += 1;

        // Calibrate ambient noise floor during first ~800ms
        if (sampleCount <= 2) {
          noiseFloor = Math.min(0.05, Math.max(0.012, rms * 1.4));
        }
        const voiceThreshold = Math.max(0.022, noiseFloor * 1.65);
        const now = Date.now();

        if (rms >= voiceThreshold) {
          state.micHasDetectedVoice = true;
          state.micLastVoiceAt = now;
          if (el.micStatusText.textContent !== "Thu âm AI · Tự hiểu Anh/Việt") {
            el.micStatusText.textContent = "Thu âm AI · Tự hiểu Anh/Việt";
          }
          return;
        }

        const refAt = state.micHasDetectedVoice ? state.micLastVoiceAt : state.micStartedAt;
        const silentMs = now - refAt;
        const limitMs = state.micHasDetectedVoice ? MIC_PAUSE_STOP_MS : MIC_INITIAL_SILENCE_MS;

        if (state.micHasDetectedVoice && silentMs >= 4000 && silentMs < limitMs) {
          el.micStatusText.textContent = "Đang chờ bạn nói tiếp...";
        }

        if (silentMs >= limitMs) {
          if (state.micHasDetectedVoice) {
            finishAiAudioRecording("silence");
          } else {
            abortAllMic(true);
            showToast("Ngập ngừng quá lâu chưa nghe giọng nói — chạm Micro để nói lại nhé.");
          }
        }
      }, 400);
    } catch (_) {
      stopSilenceMonitor();
    }
  }

  function clearMicTimers() {
    if (state.micStartAckTimer) {
      clearTimeout(state.micStartAckTimer);
      state.micStartAckTimer = null;
    }
    if (state.micStopFallbackTimer) {
      clearTimeout(state.micStopFallbackTimer);
      state.micStopFallbackTimer = null;
    }
    if (state.micTimerInterval) {
      clearInterval(state.micTimerInterval);
      state.micTimerInterval = null;
    }
    stopSilenceMonitor();
  }

  function stopMediaStreamOnly() {
    if (state.mediaStream) {
      try {
        state.mediaStream.getTracks().forEach((t) => {
          t.enabled = false;
          t.stop();
        });
      } catch (_) {}
      state.mediaStream = null;
    }
  }

  function abortAllMic(silent = true) {
    state.micSessionId += 1;
    state.micCancelFlag = true;
    state.micHasDetectedVoice = false;
    state.micLastVoiceAt = 0;
    state.micCooldownUntil = Date.now() + 350;
    clearMicTimers();

    const mr = state.mediaRecorder;
    state.mediaRecorder = null;
    if (mr) {
      mr.ondataavailable = null;
      mr.onstop = null;
      mr.onerror = null;
      try {
        if (mr.state !== "inactive") mr.stop();
      } catch (_) {}
    }
    state.audioChunks = [];
    stopMediaStreamOnly();

    setMicUIState("idle");
    if (!silent) {
      showToast("Đã hủy thu âm.");
    }
  }

  function normalizeAudioMime(rawMime) {
    const lower = String(rawMime || "").toLowerCase().split(";")[0].trim();
    if (lower === "audio/mp4" || lower === "audio/x-m4a" || lower === "video/mp4") return "audio/m4a";
    if (lower === "audio/webm" || lower === "video/webm") return "audio/webm";
    if (lower === "audio/ogg") return "audio/ogg";
    if (lower === "audio/wav" || lower === "audio/wave") return "audio/wav";
    if (lower === "audio/aac") return "audio/aac";
    return "audio/webm";
  }

  function pickRecorderMimeType() {
    if (typeof window.MediaRecorder === "undefined" || !window.MediaRecorder.isTypeSupported) {
      return "";
    }
    const candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg;codecs=opus",
      "audio/ogg"
    ];
    return candidates.find((t) => window.MediaRecorder.isTypeSupported(t)) || "";
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || "");
        const commaIdx = result.indexOf(",");
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = () => reject(new Error("Không thể đọc dữ liệu âm thanh."));
      reader.readAsDataURL(blob);
    });
  }

  async function processAiAudioBlob(blob, sessionId) {
    if (sessionId !== state.micSessionId) return;
    if (!blob || blob.size < 400) {
      setMicUIState("idle");
      showToast("Đoạn thu âm quá ngắn — hãy nói rõ hơn một chút nhé.");
      return;
    }

    state.isLoading = true;
    el.rewriteBtn.disabled = true;
    setOutputPanelEmpty(false);
    el.errorBanner.classList.add("hidden");
    el.emptyState.classList.add("hidden");
    el.resultView.classList.add("hidden");
    el.loadingState.classList.remove("hidden");
    el.loadingSub.textContent = "AI đang nghe (Anh/Việt) & chuyển sang chuẩn Mỹ...";
    setMicUIState("processing", "AI đang nhận diện giọng nói...");

    try {
      const base64Audio = await blobToBase64(blob);
      const mimeType = normalizeAudioMime(blob.type);

      let data;
      if (state.hasLocalServer && !state.settings.apiKey) {
        const response = await fetchWithTimeout(
          "/api/rewrite",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audio_base64: base64Audio,
              audio_mime_type: mimeType,
              context: "everyday",
              model: state.settings.model
            })
          },
          32000
        );
        data = await response.json();
        if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
      } else {
        data = await callGeminiDirectFromBrowser(
          "",
          state.settings.model,
          state.settings.apiKey,
          (msg) => {
            el.loadingSub.textContent = msg;
          },
          { data: base64Audio, mimeType }
        );
      }

      if (sessionId !== state.micSessionId) return;
      const transcript = (data.transcript || "").trim();
      if (!transcript) {
        el.loadingState.classList.add("hidden");
        if (state.currentResult) {
          el.resultView.classList.remove("hidden");
        } else {
          el.emptyState.classList.remove("hidden");
          setOutputPanelEmpty(true);
        }
        showToast("Chưa nghe rõ giọng nói — bạn nói gần micro hơn một chút nhé!");
        return;
      }

      el.sourceInput.value = transcript.slice(0, 800);
      updateCharCount();
      state.lastInput = transcript;
      data.original = transcript;
      renderResult(data);
      state.micConsecutiveErrors = 0;
      if (el.iosMicTip) el.iosMicTip.classList.add("hidden");
      showToast("AI đã nhận giọng nói & chuyển chuẩn Mỹ!");
    } catch (err) {
      el.loadingState.classList.add("hidden");
      el.errorText.textContent = err.message || "Không thể xử lý đoạn thu âm.";
      el.errorBanner.classList.remove("hidden");
      if (state.currentResult) {
        el.resultView.classList.remove("hidden");
      } else {
        el.emptyState.classList.remove("hidden");
      }
    } finally {
      state.isLoading = false;
      el.rewriteBtn.disabled = false;
      if (sessionId === state.micSessionId) {
        setMicUIState("idle");
      }
    }
  }

  function showMicReadyFallback(msg) {
    state.micUsedInPage = false;
    el.micBtn.classList.add("mic-ready-pulse");
    setTimeout(() => el.micBtn.classList.remove("mic-ready-pulse"), 2800);
    showToast(msg || "Đã làm mới trang — chạm Micro AI để bắt đầu nói!");
  }

  async function startAiAudioRecording(sessionId, isAutoStart = false) {
    // Watchdog in case getUserMedia hangs
    state.micStartAckTimer = setTimeout(() => {
      if (sessionId !== state.micSessionId || state.mediaRecorder) return;
      abortAllMic(true);
      if (isAutoStart) {
        showMicReadyFallback();
        return;
      }
      recordMicError("getusermedia-timeout");
      showToast("Micro phản hồi chậm — đã tự đặt lại, bạn bấm lại Micro nhé.");
    }, isAutoStart ? 2500 : 6000);

    try {
      // Bare-metal getUserMedia({ audio: true }) — cleanest audio capture on iOS Safari & Chrome
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      if (state.micStartAckTimer) {
        clearTimeout(state.micStartAckTimer);
        state.micStartAckTimer = null;
      }
      if (sessionId !== state.micSessionId) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      state.micUsedInPage = true;
      state.mediaStream = stream;
      state.audioChunks = [];
      state.micCancelFlag = false;
      state.micHasDetectedVoice = false;
      state.micLastVoiceAt = 0;

      const chosenMime = pickRecorderMimeType();
      const mr = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
      state.mediaRecorder = mr;

      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          state.audioChunks.push(ev.data);
        }
      };

      mr.onerror = () => {
        if (sessionId !== state.micSessionId) return;
        abortAllMic(true);
        recordMicError("recorder-error");
        showToast("Lỗi khi thu âm, hãy thử lại nhé.");
      };

      mr.onstop = () => {
        const wasCancelled = state.micCancelFlag || sessionId !== state.micSessionId;
        const mime = mr.mimeType || chosenMime || "audio/webm";
        const chunks = state.audioChunks.slice();
        state.audioChunks = [];
        state.mediaRecorder = null;
        state.micCooldownUntil = Date.now() + 350;
        clearMicTimers();
        stopMediaStreamOnly();

        if (wasCancelled) {
          setMicUIState("idle");
          return;
        }
        const blob = new Blob(chunks, { type: mime });
        processAiAudioBlob(blob, sessionId);
      };

      // Bare-metal mr.start() with no timeslice (cleanest container on both iOS Safari & Chrome)
      mr.start();
      state.micStartedAt = Date.now();
      el.micTimer.textContent = "0:00";
      setMicUIState("listening", "Thu âm AI · Tự hiểu Anh/Việt", {
        showTimer: true,
        showActions: true
      });

      // Desktop/Android: auto-stop ONLY after prolonged silence (10s after speaking / 18s initial)
      // iOS: bare-metal MediaRecorder stays open through any hesitation until user taps Xong or 2 min limit
      startDesktopSilenceMonitor(stream, sessionId);

      state.micTimerInterval = setInterval(() => {
        if (sessionId !== state.micSessionId) return;
        const elapsed = Math.floor((Date.now() - state.micStartedAt) / 1000);
        el.micTimer.textContent = formatTimerSec(elapsed);
        if (elapsed >= MIC_AI_MAX_SEC) {
          finishAiAudioRecording("max-time");
        }
      }, 300);
    } catch (err) {
      if (sessionId !== state.micSessionId) return;
      abortAllMic(true);
      if (isAutoStart) {
        // Browser gesture policy blocked auto-start after reload — fall back cleanly so 1 tap starts immediately!
        showMicReadyFallback();
        return;
      }
      recordMicError(err?.name || "permission-error");
      if (err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError")) {
        showToast("Bạn chưa cấp quyền Micro cho trình duyệt.");
      } else {
        showToast(`Không mở được Micro (${err?.name || "lỗi thiết bị"}) — hãy thử Micro trên bàn phím.`);
      }
    }
  }

  function finishAiAudioRecording(reason = "manual") {
    if (!state.mediaRecorder || state.micState !== "listening") return;
    const sid = state.micSessionId;
    const mr = state.mediaRecorder;
    state.micCancelFlag = false;
    stopSilenceMonitor();
    const statusLabel =
      reason === "silence"
        ? "Đã ngừng nói — đang gửi AI..."
        : reason === "max-time"
          ? "Đã đủ 2 phút — đang gửi AI..."
          : "Đang đóng gói âm thanh...";
    setMicUIState("processing", statusLabel, { showCancelOnly: true });

    state.micStopFallbackTimer = setTimeout(() => {
      if (sid !== state.micSessionId || !state.mediaRecorder) return;
      const fallbackChunks = state.audioChunks.slice();
      const mime = mr.mimeType || "audio/webm";
      abortAllMic(true);
      if (fallbackChunks.length) {
        const freshSid = ++state.micSessionId;
        processAiAudioBlob(new Blob(fallbackChunks, { type: mime }), freshSid);
      } else {
        showToast("Micro bị treo khi dừng — đã tự đặt lại, bạn thử lại nhé.");
      }
    }, 2500);

    try {
      if (mr.state !== "inactive") {
        mr.stop();
      } else {
        abortAllMic(true);
      }
    } catch (_) {
      abortAllMic(true);
    }
  }

  function toggleDictation(options = {}) {
    const isAutoStart = Boolean(options && options.autoStart);

    // 300ms anti-double-tap debounce + brief cooldown after hardware mic teardown
    const now = Date.now();
    if (!isAutoStart) {
      if (now - state.micLastTapAt < MIC_DEBOUNCE_MS) return;
      if (state.micState === "idle" && now < state.micCooldownUntil) return;
      state.micLastTapAt = now;
    }

    if (state.micState === "processing") return;

    // Release any active TTS Audio Session on iOS before opening microphone!
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }

    // If currently listening, finish cleanly (do NOT reload while stopping an active recording)
    if (state.micState === "listening") {
      if (state.mediaRecorder) {
        finishAiAudioRecording("manual");
      } else {
        abortAllMic(false);
      }
      return;
    }

    // Unified AI Mic requires Gemini AI + MediaRecorder support
    if (!canUseAiAudio()) {
      const hasRecorder =
        typeof navigator !== "undefined" &&
        Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) &&
        typeof window.MediaRecorder !== "undefined";
      if (!hasRecorder) {
        showToast("Trình duyệt không hỗ trợ ghi âm — hãy dùng Micro trên bàn phím nhé.");
        if (el.iosMicTip) el.iosMicTip.classList.remove("hidden");
      } else {
        showToast("Hãy bật Gemini AI và nhập API Key để dùng Micro AI (tự hiểu Anh/Việt)!");
        openSettings();
      }
      return;
    }

    // iOS Chrome workaround: mic works cleanly on the 1st turn of a fresh page load.
    // On any subsequent mic tap, refresh the page to reset the Audio Session, clear input, and auto-start mic!
    if (!isAutoStart && state.micUsedInPage) {
      abortAllMic(true);
      el.sourceInput.value = "";
      try {
        sessionStorage.setItem(STORAGE_KEYS.micReloadFlag, "1");
      } catch (_) {}
      window.location.reload();
      return;
    }

    // Mark used on manual start (on auto-start, mark true only once recording actually starts so blocked iOS gesture won't loop!)
    if (!isAutoStart) {
      state.micUsedInPage = true;
    }

    // Fresh start: clear previous text for a clean new turn
    const sessionId = ++state.micSessionId;
    clearMicTimers();
    stopMediaStreamOnly();

    state.micStartedAt = Date.now();
    el.sourceInput.value = "";
    updateCharCount();

    if (document.activeElement === el.sourceInput) {
      el.sourceInput.blur();
    }

    // Pure AI Audio Recording (invoked synchronously inside click gesture!)
    el.micTimer.textContent = "0:00";
    setMicUIState("listening", "Đang mở Micro AI...", { showTimer: true, showActions: true });
    startAiAudioRecording(sessionId, isAutoStart);
  }

  // --- Copy & Phrasebook ---
  async function copyActiveSentence() {
    const text = getActiveRewrittenText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast("Đã chép câu chuẩn Mỹ vào clipboard!");
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast("Đã chép câu chuẩn Mỹ!");
    }
  }

  function toggleSaveCurrent() {
    if (!state.currentResult) return;
    const text = getActiveRewrittenText();
    const existingIdx = state.saved.findIndex((item) => item.rewritten === text);
    if (existingIdx >= 0) {
      state.saved.splice(existingIdx, 1);
      showToast("Đã bỏ khỏi sổ tay.");
    } else {
      state.saved.unshift({
        id: `${Date.now()}`,
        original: state.currentResult.original || state.lastInput,
        rewritten: text,
        saigon: getActiveSaigonText(),
        tone: TONE_LABELS[state.activeTone] || "Everyday US",
        createdAt: Date.now()
      });
      showToast("Đã lưu vào sổ tay câu chuẩn Mỹ!");
    }
    persistSaved();
    updateSaveButtonState();
    renderSavedList();
  }

  function renderSavedList() {
    const query = (el.phraseSearch.value || "").trim().toLowerCase();
    const items = state.saved.filter(
      (item) =>
        !query ||
        item.rewritten.toLowerCase().includes(query) ||
        (item.saigon || "").toLowerCase().includes(query) ||
        item.original.toLowerCase().includes(query)
    );
    el.savedList.innerHTML = "";
    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "drawer-empty";
      empty.textContent = state.saved.length
        ? "Không tìm thấy câu nào khớp từ khóa."
        : "Sổ tay đang trống. Bấm “Lưu sổ tay” ở câu đã sửa để lưu lại luyện nói mỗi ngày!";
      el.savedList.appendChild(empty);
      return;
    }

    items.forEach((item) => {
      const card = document.createElement("div");
      card.className = "saved-card";

      const nativeDiv = document.createElement("div");
      nativeDiv.className = "saved-native";
      nativeDiv.textContent = item.rewritten;

      const origDiv = document.createElement("div");
      origDiv.className = "saved-orig";
      origDiv.textContent = item.saigon ? `Sài Gòn: ${item.saigon}` : `Gốc: ${item.original}`;

      const actions = document.createElement("div");
      actions.className = "saved-card-actions";

      const toneTag = document.createElement("span");
      toneTag.className = "mini-pill";
      toneTag.textContent = item.tone.split("(")[0].trim();

      const btns = document.createElement("div");
      btns.className = "saved-card-btns";

      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "small-btn";
      speakBtn.textContent = "Nghe";
      speakBtn.addEventListener("click", () => speakAmerican(item.rewritten, 1.0));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "small-btn";
      delBtn.textContent = "Xóa";
      delBtn.addEventListener("click", () => {
        state.saved = state.saved.filter((s) => s.id !== item.id);
        persistSaved();
        renderSavedList();
        updateSaveButtonState();
      });

      btns.append(speakBtn, delBtn);
      actions.append(toneTag, btns);
      card.append(nativeDiv, origDiv, actions);
      el.savedList.appendChild(card);
    });
  }

  function exportPhrasebook() {
    if (!state.saved.length) {
      showToast("Sổ tay chưa có câu nào để xuất.");
      return;
    }
    const lines = state.saved.map(
      (item, i) =>
        `${i + 1}. [Chuẩn Mỹ - ${item.tone}]\n   ${item.rewritten}\n${
          item.saigon ? `   Nghĩa Sài Gòn: ${item.saigon}\n` : ""
        }   (Câu gốc: ${item.original})\n`
    );
    const blob = new Blob([`SAYITLIKEUS — SỔ TAY CÂU TIẾNG ANH CHUẨN MỸ\n\n${lines.join("\n")}`], {
      type: "text/plain;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sayitlikeus-phrasebook.txt";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Đã tải file sổ tay (.txt)!");
  }

  // --- Drawer & Modal ---
  function openDrawer() {
    renderSavedList();
    el.drawerBackdrop.classList.remove("hidden");
    el.phrasebookDrawer.classList.remove("hidden");
    el.phraseSearch.focus();
  }

  function closeDrawer() {
    el.phrasebookDrawer.classList.add("hidden");
    if (el.settingsModal.classList.contains("hidden")) {
      el.drawerBackdrop.classList.add("hidden");
    }
  }

  function openSettings() {
    document.querySelectorAll('input[name="engineMode"]').forEach((radio) => {
      radio.checked = radio.value === state.settings.mode;
    });
    if (state.settings.model) {
      populateModelSelectWithDiscovered([state.settings.model], state.settings.model);
    }
    el.geminiModelSelect.value = state.settings.model;
    el.geminiApiKeyInput.value = state.settings.apiKey;
    el.geminiApiKeyInput.type = "password";
    el.toggleKeyVisBtn.textContent = "Hiện";
    el.keyTestResult.textContent = "";
    el.keyTestResult.className = "field-help";
    el.geminiConfigBox.classList.toggle("dimmed", state.settings.mode !== "gemini");
    el.drawerBackdrop.classList.remove("hidden");
    el.settingsModal.classList.remove("hidden");
  }

  function closeSettings() {
    el.settingsModal.classList.add("hidden");
    if (el.phrasebookDrawer.classList.contains("hidden")) {
      el.drawerBackdrop.classList.add("hidden");
    }
  }

  function bindEvents() {
    el.sourceInput.addEventListener("input", updateCharCount);
    el.sourceInput.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        runRewrite(false);
      }
    });

    el.rewriteBtn.addEventListener("click", () => runRewrite(false));
    el.fallbackLocalBtn.addEventListener("click", () => runRewrite(true));
    el.cancelLoadingBtn.addEventListener("click", () => {
      if (state.activeAbortController) {
        state.activeAbortController.abort("user_cancel");
      }
    });

    el.randomBtn.addEventListener("click", () => {
      const presets = window.SAY_PRESETS || [];
      if (!presets.length) return;
      const others = presets.filter((p) => p.original !== el.sourceInput.value.trim());
      const pick = others[Math.floor(Math.random() * others.length)] || presets[0];
      el.sourceInput.value = pick.original;
      updateCharCount();
      runRewrite(false);
    });

    el.clearBtn.addEventListener("click", () => {
      // Abort mic immediately without focusing textarea (avoids iOS keyboard/audio-session lockup)
      abortAllMic(true);
      el.sourceInput.value = "";
      updateCharCount();
    });

    if (el.micCancelBtn) {
      el.micCancelBtn.addEventListener("click", () => abortAllMic(false));
    }

    if (el.micFinishBtn) {
      el.micFinishBtn.addEventListener("click", () => {
        if (state.mediaRecorder) finishAiAudioRecording("manual");
        else abortAllMic(false);
      });
    }

    if (el.dismissIosTipBtn) {
      el.dismissIosTipBtn.addEventListener("click", () => {
        el.iosMicTip.classList.add("hidden");
      });
    }

    if (el.brandResetBtn) {
      el.brandResetBtn.addEventListener("click", (e) => {
        e.preventDefault();
        abortAllMic(true);
        if ("speechSynthesis" in window) {
          try {
            window.speechSynthesis.cancel();
          } catch (_) {}
        }
        el.sourceInput.value = "";
        try {
          sessionStorage.removeItem(STORAGE_KEYS.micReloadFlag);
          sessionStorage.setItem(STORAGE_KEYS.brandResetFlag, "1");
        } catch (_) {}
        window.location.reload();
      });
    }

    if (el.pasteBtn) {
      el.pasteBtn.addEventListener("click", () => {
        // Call clipboard.readText() synchronously as the very first statement inside the user click gesture
        const applyPastedText = (rawText) => {
          const clean = String(rawText || "").trim();
          if (!clean) {
            showToast("Clipboard đang trống.");
            return false;
          }
          el.sourceInput.value = clean.slice(0, 800);
          updateCharCount();
          nudgeRewriteButton();
          showToast("Đã dán câu vào ô nhập!");
          return true;
        };

        if (navigator.clipboard && typeof navigator.clipboard.readText === "function") {
          navigator.clipboard
            .readText()
            .then((text) => {
              applyPastedText(text);
            })
            .catch(() => {
              // Silent fallback via execCommand('paste') on focused textarea
              el.sourceInput.focus();
              let pasted = false;
              try {
                const before = el.sourceInput.value;
                pasted = document.execCommand("paste");
                if (pasted && el.sourceInput.value !== before) {
                  updateCharCount();
                  nudgeRewriteButton();
                  showToast("Đã dán câu vào ô nhập!");
                  return;
                }
              } catch (_) {}
              showToast("Trình duyệt đang khóa quyền clipboard — hãy nhấn giữ vào ô nhập và chọn Dán.");
            });
          return;
        }

        // Legacy fallback when Clipboard API is absent
        el.sourceInput.focus();
        try {
          if (document.execCommand("paste")) {
            updateCharCount();
            nudgeRewriteButton();
            showToast("Đã dán câu vào ô nhập!");
            return;
          }
        } catch (_) {}
        showToast("Hãy nhấn giữ vào ô nhập và chọn Dán.");
      });
    }

    window.addEventListener("resize", updateEnginePill);

    el.micBtn.addEventListener("click", () => toggleDictation());
    el.openAiFromHintBtn.addEventListener("click", openSettings);

    document.querySelectorAll(".tone-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.activeTone = tab.dataset.tone;
        updateActiveToneView();
      });
    });

    el.speakNormalBtn.addEventListener("click", () =>
      speakAmerican(getActiveRewrittenText(), 1.0, el.speakNormalBtn)
    );
    el.speakSlowBtn.addEventListener("click", () =>
      speakAmerican(getActiveRewrittenText(), 0.5, el.speakSlowBtn)
    );
    el.copyBtn.addEventListener("click", copyActiveSentence);
    el.saveBtn.addEventListener("click", toggleSaveCurrent);

    el.phrasebookBtn.addEventListener("click", openDrawer);
    el.closeDrawerBtn.addEventListener("click", closeDrawer);
    el.phraseSearch.addEventListener("input", renderSavedList);
    el.exportPhrasesBtn.addEventListener("click", exportPhrasebook);

    el.engineStatusBtn.addEventListener("click", openSettings);
    el.closeSettingsBtn.addEventListener("click", closeSettings);
    el.cancelSettingsBtn.addEventListener("click", closeSettings);

    document.querySelectorAll('input[name="engineMode"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        el.geminiConfigBox.classList.toggle("dimmed", radio.value !== "gemini");
      });
    });

    el.toggleKeyVisBtn.addEventListener("click", () => {
      const isPwd = el.geminiApiKeyInput.type === "password";
      el.geminiApiKeyInput.type = isPwd ? "text" : "password";
      el.toggleKeyVisBtn.textContent = isPwd ? "Ẩn" : "Hiện";
    });

    el.testKeyBtn.addEventListener("click", async () => {
      const key = el.geminiApiKeyInput.value.trim();
      const model = el.geminiModelSelect.value;
      if (!key && !state.hasEnvApiKey) {
        el.keyTestResult.textContent = "Hãy dán Gemini API Key (bắt đầu bằng AQ.... hoặc AIza...) trước khi kiểm tra.";
        el.keyTestResult.className = "field-help key-status-err";
        return;
      }
      if (key && !key.startsWith("AIza") && !key.startsWith("AQ.")) {
        el.keyTestResult.textContent =
          "Cảnh báo: Key không bắt đầu bằng 'AQ.' hoặc 'AIza' — hãy kiểm tra xem trình duyệt có tự điền nhầm mật khẩu không.";
        el.keyTestResult.className = "field-help key-status-err";
        return;
      }
      el.testKeyBtn.disabled = true;
      el.keyTestResult.textContent = "1/2 Đang xác thực API Key & tải danh sách model...";
      el.keyTestResult.className = "field-help";
      try {
        let usedModel = model;
        if (state.hasLocalServer && !key) {
          const r = await fetchWithTimeout(
            "/api/rewrite",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text: "I very like coffee", context: "everyday", model })
            },
            28000
          );
          const j = await r.json();
          if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
          usedModel = j.model || model;
        } else {
          const available = await discoverAccountModels(key);
          const picked = pickBestAvailableModel(available, model);
          if (available.length) {
            populateModelSelectWithDiscovered(available, picked);
          }
          el.keyTestResult.textContent = `2/2 Khóa hợp lệ! Đang thử gọi nhanh ${picked}...`;
          const res = await callGeminiDirectFromBrowser(
            "I very like coffee",
            picked,
            key,
            (msg) => {
              el.keyTestResult.textContent = `2/2 ${msg}`;
            }
          );
          usedModel = res.model || picked;
        }
        populateModelSelectWithDiscovered([usedModel], usedModel);
        el.geminiModelSelect.value = usedModel;
        state.settings.model = usedModel;
        el.keyTestResult.textContent = `✓ Kết nối thành công với ${usedModel}! Bấm "Lưu cài đặt" để bắt đầu dùng.`;
        el.keyTestResult.className = "field-help key-status-ok";
      } catch (err) {
        el.keyTestResult.textContent = `✗ Lỗi API: ${err.message}`;
        el.keyTestResult.className = "field-help key-status-err";
      } finally {
        el.testKeyBtn.disabled = false;
      }
    });

    el.saveSettingsBtn.addEventListener("click", () => {
      const checked = document.querySelector('input[name="engineMode"]:checked');
      const prevModel = state.settings.model;
      state.settings.mode = checked ? checked.value : "local";
      state.settings.model = el.geminiModelSelect.value;
      if (state.settings.model !== prevModel) {
        state.settings.transport = "";
      }
      state.settings.apiKey = el.geminiApiKeyInput.value.trim();
      persistSettings();
      closeSettings();
      showToast(
        state.settings.mode === "gemini"
          ? `Đã bật Gemini AI (${state.settings.model}) & Micro AI (tự hiểu Anh/Việt)`
          : "Đã chuyển sang Free Smart Engine"
      );
    });

    el.drawerBackdrop.addEventListener("click", () => {
      closeDrawer();
      closeSettings();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && state.micState !== "idle") {
        abortAllMic(true);
      }
    });

    window.addEventListener("pagehide", () => {
      if (state.micState !== "idle") {
        abortAllMic(true);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeDrawer();
        closeSettings();
      }
    });
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    const isSecure =
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isSecure) return;
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  function init() {
    loadStorage();
    el.savedCountBadge.textContent = String(state.saved.length);
    updateEnginePill();

    let reloadedForMic = false;
    let reloadedByBrand = false;
    try {
      reloadedForMic = sessionStorage.getItem(STORAGE_KEYS.micReloadFlag) === "1";
      if (reloadedForMic) sessionStorage.removeItem(STORAGE_KEYS.micReloadFlag);
      reloadedByBrand = sessionStorage.getItem(STORAGE_KEYS.brandResetFlag) === "1";
      if (reloadedByBrand) sessionStorage.removeItem(STORAGE_KEYS.brandResetFlag);
    } catch (_) {}

    if (reloadedByBrand || reloadedForMic) {
      el.sourceInput.value = "";
      window.scrollTo(0, 0);
    }

    updateCharCount();
    bindEvents();
    registerServiceWorker();
    checkServerHealth();

    if (reloadedByBrand) {
      showToast("Đã làm mới — sẵn sàng nhập câu mới!");
    } else if (reloadedForMic) {
      // Immediately attempt to auto-start mic after page reload so Turn 2 is a 1-click flow!
      setTimeout(() => toggleDictation({ autoStart: true }), 80);
    }
  }

  init();
})();
