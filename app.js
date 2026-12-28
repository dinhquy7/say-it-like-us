/**
 * SayItLikeUS — Interactive Studio Controller
 */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    saved: "sayitlikeus_saved_v1",
    history: "sayitlikeus_history_v1",
    settings: "sayitlikeus_settings_v1"
  };

  const TONE_LABELS = {
    everyday: "Đời sống hàng ngày (Everyday US)",
    casual: "Thân mật / Nói chuyện bạn bè (Casual)",
    workplace: "Công sở Mỹ lịch sự (US Workplace)",
    texting: "Nhắn tin / Slack nhanh (Texting)"
  };

  const CATEGORY_LABELS = {
    grammar: "Ngữ pháp",
    vocab: "Từ vựng Mỹ",
    naturalness: "Tự nhiên hơn",
    phrasal_verb: "Cụm động từ"
  };

  const state = {
    context: "everyday",
    activeTone: "everyday",
    currentResult: null,
    lastInput: "",
    isLoading: false,
    activeAbortController: null,
    hasLocalServer: false,
    hasEnvApiKey: false,
    recognition: null,
    isRecording: false,
    micLang: "en-US",
    settings: {
      mode: "local",
      model: "gemini-helium",
      transport: "",
      apiKey: ""
    },
    saved: [],
    history: []
  };

  // DOM References
  const el = {
    sourceInput: document.getElementById("sourceInput"),
    charCount: document.getElementById("charCount"),
    rewriteBtn: document.getElementById("rewriteBtn"),
    randomBtn: document.getElementById("randomBtn"),
    clearBtn: document.getElementById("clearBtn"),
    micLangBtn: document.getElementById("micLangBtn"),
    micBtn: document.getElementById("micBtn"),
    exampleChips: document.getElementById("exampleChips"),
    historySection: document.getElementById("historySection"),
    historyList: document.getElementById("historyList"),
    clearHistoryBtn: document.getElementById("clearHistoryBtn"),

    emptyState: document.getElementById("emptyState"),
    loadingState: document.getElementById("loadingState"),
    loadingSub: document.getElementById("loadingSub"),
    cancelLoadingBtn: document.getElementById("cancelLoadingBtn"),
    errorBanner: document.getElementById("errorBanner"),
    errorText: document.getElementById("errorText"),
    fallbackLocalBtn: document.getElementById("fallbackLocalBtn"),
    resultView: document.getElementById("resultView"),

    scoreBefore: document.getElementById("scoreBefore"),
    scoreAfter: document.getElementById("scoreAfter"),
    scoreBarFill: document.getElementById("scoreBarFill"),
    issueSummary: document.getElementById("issueSummary"),
    activeToneBadge: document.getElementById("activeToneBadge"),
    engineTag: document.getElementById("engineTag"),
    rewrittenSentence: document.getElementById("rewrittenSentence"),
    speakNormalBtn: document.getElementById("speakNormalBtn"),
    speakSlowBtn: document.getElementById("speakSlowBtn"),
    copyBtn: document.getElementById("copyBtn"),
    saveBtn: document.getElementById("saveBtn"),
    saveBtnLabel: document.getElementById("saveBtnLabel"),

    diffContainer: document.getElementById("diffContainer"),
    aiUpgradeHint: document.getElementById("aiUpgradeHint"),
    openAiFromHintBtn: document.getElementById("openAiFromHintBtn"),
    changesCount: document.getElementById("changesCount"),
    changesList: document.getElementById("changesList"),
    takeawaysList: document.getElementById("takeawaysList"),
    culturalTipText: document.getElementById("culturalTipText"),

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
      const history = JSON.parse(localStorage.getItem(STORAGE_KEYS.history) || "[]");
      if (Array.isArray(history)) state.history = history;
    } catch (_) {}
    try {
      const settings = JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) || "null");
      if (settings && typeof settings === "object") {
        state.settings = { ...state.settings, ...settings };
      }
    } catch (_) {}
  }

  function persistSaved() {
    localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(state.saved));
    el.savedCountBadge.textContent = String(state.saved.length);
  }

  function persistHistory() {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(state.history.slice(0, 8)));
    renderHistory();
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
      // Static hosting (e.g., GitHub Pages) — Local Engine & direct browser Gemini API both work
      state.hasLocalServer = false;
    }
  }

  function updateEnginePill() {
    if (state.settings.mode === "gemini") {
      el.engineDot.classList.add("gemini");
      el.engineLabel.textContent = `Gemini AI · ${state.settings.model}`;
    } else {
      el.engineDot.classList.remove("gemini");
      el.engineLabel.textContent = "Free Smart Engine";
    }
  }

  function updateCharCount() {
    const len = el.sourceInput.value.length;
    el.charCount.textContent = `${len} / 800 ký tự`;
  }

  function renderExampleChips() {
    const presets = window.SAY_PRESETS || [];
    el.exampleChips.innerHTML = "";
    presets.forEach((preset) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "example-chip";
      btn.textContent = preset.chipLabel;
      btn.addEventListener("click", () => {
        el.sourceInput.value = preset.original;
        updateCharCount();
        setContext(preset.context);
        runRewrite();
      });
      el.exampleChips.appendChild(btn);
    });
  }

  function setContext(ctx) {
    state.context = ctx;
    document.querySelectorAll(".context-chip").forEach((chip) => {
      const isActive = chip.dataset.context === ctx;
      chip.classList.toggle("active", isActive);
      chip.setAttribute("aria-checked", String(isActive));
    });
    // Align default tone sensibly when user picks workplace or texting context
    if (ctx === "workplace") state.activeTone = "workplace";
    else if (ctx === "texting") state.activeTone = "texting";
    else if (ctx === "social") state.activeTone = "casual";
    else state.activeTone = "everyday";
    syncToneTabs();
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

  function renderDiff(original, rewritten) {
    const ops = window.SayEngine.computeWordDiff(original, rewritten);
    el.diffContainer.innerHTML = "";
    ops.forEach((op, idx) => {
      const span = document.createElement("span");
      span.className = op.type === "del" ? "diff-del" : op.type === "add" ? "diff-add" : "diff-same";
      span.textContent = op.text;
      el.diffContainer.appendChild(span);
      if (idx < ops.length - 1) {
        el.diffContainer.appendChild(document.createTextNode(" "));
      }
    });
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

  function renderResult(result) {
    state.currentResult = result;
    el.emptyState.classList.add("hidden");
    el.loadingState.classList.add("hidden");
    el.resultView.classList.remove("hidden");

    syncToneTabs();
    const activeText = getActiveRewrittenText();

    el.scoreBefore.textContent = String(result.original_score ?? 45);
    el.scoreAfter.textContent = String(result.rewritten_score ?? 96);
    el.scoreBarFill.style.width = `${Math.min(100, Math.max(10, result.rewritten_score ?? 96))}%`;
    el.issueSummary.textContent = result.detected_issue_summary_vi || "";

    el.activeToneBadge.textContent = TONE_LABELS[state.activeTone] || TONE_LABELS.everyday;
    el.engineTag.textContent =
      result.engine === "gemini" ? `Gemini · ${result.model}` : result.model || "Local Smart Engine";
    el.rewrittenSentence.textContent = activeText;
    el.aiUpgradeHint.classList.toggle("hidden", !result.noRealChange);

    renderDiff(result.original || state.lastInput, activeText);
    updateSaveButtonState();

    // Changes Breakdown
    const changes = result.changes || [];
    el.changesCount.textContent = `${changes.length} điểm sửa`;
    el.changesList.innerHTML = "";
    changes.forEach((ch) => {
      const li = document.createElement("li");
      li.className = "change-item";

      const top = document.createElement("div");
      top.className = "change-top";

      const cat = document.createElement("span");
      cat.className = `cat-tag cat-${ch.category || "naturalness"}`;
      cat.textContent = CATEGORY_LABELS[ch.category] || "Tự nhiên hơn";

      const pair = document.createElement("span");
      pair.className = "change-pair";

      const fromSpan = document.createElement("span");
      fromSpan.className = "change-from";
      fromSpan.textContent = ch.from;

      const arrow = document.createElement("span");
      arrow.textContent = "→";
      arrow.setAttribute("aria-hidden", "true");

      const toSpan = document.createElement("span");
      toSpan.className = "change-to";
      toSpan.textContent = ch.to;

      pair.append(fromSpan, arrow, toSpan);
      top.append(cat, pair);

      const explain = document.createElement("p");
      explain.className = "change-explain";
      explain.textContent = ch.explanation_vi;

      li.append(top, explain);
      el.changesList.appendChild(li);
    });

    // Takeaways
    el.takeawaysList.innerHTML = "";
    (result.takeaways || []).forEach((item) => {
      const card = document.createElement("div");
      card.className = "takeaway-card";

      const phrase = document.createElement("div");
      phrase.className = "takeaway-phrase";
      phrase.textContent = item.phrase;

      const vi = document.createElement("div");
      vi.className = "takeaway-vi";
      vi.textContent = item.meaning_vi;

      const ex = document.createElement("div");
      ex.className = "takeaway-ex";
      ex.textContent = `“${item.example}”`;

      card.append(phrase, vi, ex);
      el.takeawaysList.appendChild(card);
    });

    el.culturalTipText.textContent = result.cultural_tip_vi || "";
  }

  function updateActiveToneView() {
    if (!state.currentResult) return;
    syncToneTabs();
    const activeText = getActiveRewrittenText();
    el.activeToneBadge.textContent = TONE_LABELS[state.activeTone] || TONE_LABELS.everyday;
    el.rewrittenSentence.textContent = activeText;
    renderDiff(state.currentResult.original || state.lastInput, activeText);
    updateSaveButtonState();
  }

  function pushHistory(original, result) {
    const rewritten = result.variants?.everyday || "";
    const filtered = state.history.filter((h) => h.original.toLowerCase() !== original.toLowerCase());
    state.history = [
      {
        original,
        rewritten,
        context: state.context,
        result,
        timestamp: Date.now()
      },
      ...filtered
    ].slice(0, 8);
    persistHistory();
  }

  function renderHistory() {
    if (!state.history.length) {
      el.historySection.classList.add("hidden");
      return;
    }
    el.historySection.classList.remove("hidden");
    el.historyList.innerHTML = "";
    state.history.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "history-item";

      const orig = document.createElement("span");
      orig.className = "history-orig";
      orig.textContent = item.original;

      const next = document.createElement("span");
      next.className = "history-new";
      next.textContent = `→ ${item.rewritten}`;

      btn.append(orig, next);
      btn.addEventListener("click", () => {
        el.sourceInput.value = item.original;
        updateCharCount();
        state.lastInput = item.original;
        el.errorBanner.classList.add("hidden");
        renderResult(item.result);
      });
      el.historyList.appendChild(btn);
    });
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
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
    const models = (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => String(m.name || "").replace(/^models\//, ""))
      .filter((id) => id.startsWith("gemini-") && !/embedding|tts|image|vision|audio|live|transcribe|robotics|aqa/i.test(id));
    return models;
  }

  function pickBestAvailableModel(available, preferred) {
    if (!available || !available.length) return preferred || "gemini-helium";
    if (preferred && available.includes(preferred)) return preferred;
    const priorityPatterns = [
      /^gemini-helium$/i,
      /^gemini-4-hydrogen$/i,
      /^gemini-4-neon$/i,
      /^gemini-3\.5-flash-lite$/i,
      /^gemini-3.*flash/i,
      /^gemini-.*flash(?!.*8b)/i,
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

  async function callGeminiDirectFromBrowser(text, context, model, apiKey, onProgress) {
    const notify = (msg) => {
      if (typeof onProgress === "function") onProgress(msg);
    };
    const schema = {
      type: "object",
      properties: {
        original_score: { type: "integer" },
        rewritten_score: { type: "integer" },
        detected_issue_summary_vi: { type: "string" },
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
        changes: {
          type: "array",
          items: {
            type: "object",
            properties: {
              category: { type: "string", enum: ["grammar", "vocab", "naturalness", "phrasal_verb"] },
              from: { type: "string" },
              to: { type: "string" },
              explanation_vi: { type: "string" }
            },
            required: ["category", "from", "to", "explanation_vi"]
          }
        },
        takeaways: {
          type: "array",
          items: {
            type: "object",
            properties: {
              phrase: { type: "string" },
              meaning_vi: { type: "string" },
              example: { type: "string" }
            },
            required: ["phrase", "meaning_vi", "example"]
          }
        },
        cultural_tip_vi: { type: "string" }
      },
      required: [
        "original_score",
        "rewritten_score",
        "detected_issue_summary_vi",
        "variants",
        "changes",
        "takeaways",
        "cultural_tip_vi"
      ]
    };

    const systemInstruction =
      "You are a concise American English coach for Vietnamese speakers. Rewrite awkward/broken English or Vietnamese into natural everyday US English across 4 variants (everyday, casual, workplace, texting). Keep explanations brief and punchy in modern Vietnamese: max 3 key changes (1 short sentence each), max 2 takeaways, 1 short cultural tip. Return ONLY valid JSON matching the schema.";
    const userPrompt = `Context: ${context}\nInput: ${text}`;

    const chosenModel = model || "gemini-helium";
    function thinkingLevelFor(m) {
      return /lite|3\.6-flash|3-flash/i.test(m) ? "minimal" : "low";
    }
    const baseInteractionsPayload = {
      system_instruction: systemInstruction,
      input: userPrompt,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema
      },
      generation_config: {
        thinking_level: thinkingLevelFor(chosenModel),
        max_output_tokens: 1600
      }
    };

    async function tryInteractionsEndpoint(url, transportId, targetModel) {
      notify(`Đang gọi ${targetModel} (${transportId === "interactions_v1" ? "v1" : "v1beta"})...`);
      const reqBody = JSON.stringify({
        ...baseInteractionsPayload,
        model: targetModel,
        generation_config: {
          thinking_level: thinkingLevelFor(targetModel),
          max_output_tokens: 1600
        }
      });
      try {
        const res = await fetchWithTimeout(
          url,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey
            },
            body: reqBody
          },
          28000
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
        if (res.status === 401 || res.status === 403 || res.status === 429) {
          return { ok: false, status: res.status, errMsg, fatal: true };
        }
        return { ok: false, status: res.status, errMsg, fatal: false };
      } catch (err) {
        const isCancel = /Đã hủy/.test(err.message || "");
        return { ok: false, status: 0, errMsg: err.message || "Lỗi mạng", fatal: isCancel };
      }
    }

    async function tryGenerateContent(targetModel) {
      notify(`Đang gọi nhanh ${targetModel} (chế độ tốc độ cao)...`);
      const genConfig = {
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 1600,
        thinkingConfig: {
          thinkingLevel: thinkingLevelFor(targetModel)
        }
      };

      async function sendGc(cfg) {
        return fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: [{ role: "user", parts: [{ text: userPrompt }] }],
              generationConfig: cfg
            })
          },
          28000
        );
      }

      try {
        let gcRes = await sendGc(genConfig);
        let gcJson = await gcRes.json().catch(() => ({}));
        // If a model does not accept thinkingLevel on generateContent, retry cleanly without thinkingConfig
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
        const isCancel = /Đã hủy/.test(err.message || "");
        return { ok: false, errMsg: err.message || "Lỗi mạng khi kết nối Google API", fatal: isCancel };
      }
    }

    function saveWinningRoute(parsed) {
      state.settings.model = parsed.model;
      state.settings.transport = parsed.transport || "";
      persistSettings();
      return parsed;
    }

    // Fast path: if we already know which transport worked last time, try it FIRST immediately!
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

    // Standard order: v1/interactions -> v1beta/interactions -> discover + generateContent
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
      showToast("Hãy nhập một câu tiếng Anh trước nhé!");
      el.sourceInput.focus();
      return;
    }

    state.lastInput = text;
    el.errorBanner.classList.add("hidden");

    const useGemini = !forceLocal && state.settings.mode === "gemini";

    if (!useGemini) {
      state.isLoading = true;
      el.rewriteBtn.disabled = true;
      el.emptyState.classList.add("hidden");
      el.loadingState.classList.remove("hidden");
      el.loadingSub.textContent = "Đang kiểm tra ngữ pháp Mỹ, chính tả & nâng cấp cách diễn đạt...";
      try {
        const result = await window.SayEngine.rewriteFreeSmart(text, state.context);
        renderResult(result);
        pushHistory(text, result);
      } finally {
        state.isLoading = false;
        el.rewriteBtn.disabled = false;
      }
      return;
    }

    // Gemini AI mode (via local /api/rewrite proxy or directly on static hosts like GitHub Pages)
    if (!state.settings.apiKey && !state.hasEnvApiKey) {
      el.errorText.textContent = "Chưa có Gemini API Key. Hãy nhập key trong Cài đặt hoặc dùng Local Engine.";
      el.errorBanner.classList.remove("hidden");
      return;
    }

    state.isLoading = true;
    el.rewriteBtn.disabled = true;
    el.emptyState.classList.add("hidden");
    el.resultView.classList.add("hidden");
    el.loadingState.classList.remove("hidden");
    el.loadingSub.textContent = `Đang gọi ${state.settings.model} qua Gemini Interactions API...`;

    try {
      let data;
      if (state.hasLocalServer && !state.settings.apiKey) {
        const response = await fetchWithTimeout(
          "/api/rewrite",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text,
              context: state.context,
              model: state.settings.model
            })
          },
          20000
        );
        data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || `HTTP ${response.status}`);
        }
      } else {
        data = await callGeminiDirectFromBrowser(
          text,
          state.context,
          state.settings.model,
          state.settings.apiKey,
          (msg) => {
            el.loadingSub.textContent = msg;
          }
        );
      }
      data.original = text;
      renderResult(data);
      pushHistory(text, data);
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
  function speakAmerican(text, rate = 1.0) {
    if (!text) return;
    if (!("speechSynthesis" in window)) {
      showToast("Trình duyệt không hỗ trợ đọc giọng nói.");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = rate;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang === "en-US" && /Google US English|Aria|Jenny|Samantha|Natural/i.test(v.name)) ||
      voices.find((v) => v.lang === "en-US") ||
      voices.find((v) => v.lang.startsWith("en"));
    if (preferred) utter.voice = preferred;

    window.speechSynthesis.speak(utter);
  }

  // --- Voice Dictation (SpeechRecognition) ---
  function toggleDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast("Trình duyệt này chưa hỗ trợ nhập bằng micro.");
      return;
    }
    if (state.isRecording && state.recognition) {
      state.recognition.stop();
      return;
    }
    const rec = new SR();
    rec.lang = state.micLang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    state.recognition = rec;
    state.isRecording = true;
    el.micBtn.classList.add("recording");
    showToast(
      state.micLang === "vi-VN"
        ? "Đang nghe tiếng Việt... Hãy nói câu của bạn."
        : "Đang nghe tiếng Anh... Hãy nói câu của bạn."
    );

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        el.sourceInput.value = transcript;
        updateCharCount();
        showToast("Đã nhận giọng nói — đang chuyển sang chuẩn Mỹ!");
        runRewrite(false);
      }
    };
    rec.onerror = () => {
      showToast("Không nhận được giọng nói, hãy thử lại.");
    };
    rec.onend = () => {
      state.isRecording = false;
      el.micBtn.classList.remove("recording");
    };
    rec.start();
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
      origDiv.textContent = `Gốc: ${item.original}`;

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
      (item, i) => `${i + 1}. [Chuẩn Mỹ - ${item.tone}]\n   ${item.rewritten}\n   (Câu gốc: ${item.original})\n`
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

  // --- Drawer & Modal Helpers ---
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
        runRewrite();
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
      setContext(pick.context);
      runRewrite(false);
    });

    el.clearBtn.addEventListener("click", () => {
      el.sourceInput.value = "";
      updateCharCount();
      el.sourceInput.focus();
    });

    el.micLangBtn.addEventListener("click", () => {
      state.micLang = state.micLang === "en-US" ? "vi-VN" : "en-US";
      const isVi = state.micLang === "vi-VN";
      el.micLangBtn.textContent = isVi ? "VI" : "EN";
      el.micLangBtn.classList.toggle("vi-mode", isVi);
      el.micLangBtn.setAttribute(
        "aria-label",
        isVi ? "Ngôn ngữ micro hiện tại: Tiếng Việt" : "Ngôn ngữ micro hiện tại: Tiếng Anh"
      );
      showToast(isVi ? "Micro đã chuyển sang nhận Tiếng Việt" : "Micro đã chuyển sang nhận Tiếng Anh");
    });

    el.micBtn.addEventListener("click", toggleDictation);
    el.openAiFromHintBtn.addEventListener("click", openSettings);

    document.querySelectorAll(".context-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        setContext(chip.dataset.context);
        if (state.currentResult) {
          updateActiveToneView();
        }
      });
    });

    document.querySelectorAll(".tone-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.activeTone = tab.dataset.tone;
        updateActiveToneView();
      });
    });

    el.speakNormalBtn.addEventListener("click", () => speakAmerican(getActiveRewrittenText(), 1.0));
    el.speakSlowBtn.addEventListener("click", () => speakAmerican(getActiveRewrittenText(), 0.75));
    el.copyBtn.addEventListener("click", copyActiveSentence);
    el.saveBtn.addEventListener("click", toggleSaveCurrent);

    el.clearHistoryBtn.addEventListener("click", () => {
      state.history = [];
      persistHistory();
      showToast("Đã xóa lịch sử gần đây.");
    });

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
          const r = await fetchWithTimeout("/api/rewrite", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: "I very like coffee", context: "everyday", model })
          }, 20000);
          const j = await r.json();
          if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
          usedModel = j.model || model;
        } else {
          // Fast step 1: validate key & discover enabled models (<1s)
          const available = await discoverAccountModels(key);
          const picked = pickBestAvailableModel(available, model);
          if (available.length) {
            populateModelSelectWithDiscovered(available, picked);
          }
          el.keyTestResult.textContent = `2/2 Khóa hợp lệ! Đang thử gọi nhanh ${picked}...`;
          const res = await callGeminiDirectFromBrowser(
            "I very like coffee",
            "everyday",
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
          ? `Đã chuyển sang Gemini AI (${state.settings.model})`
          : "Đã chuyển sang Free Smart Engine"
      );
    });

    el.drawerBackdrop.addEventListener("click", () => {
      closeDrawer();
      closeSettings();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeDrawer();
        closeSettings();
      }
    });
  }

  function init() {
    loadStorage();
    el.savedCountBadge.textContent = String(state.saved.length);
    updateEnginePill();
    updateCharCount();
    renderExampleChips();
    renderHistory();
    bindEvents();
    checkServerHealth();
  }

  init();
})();
