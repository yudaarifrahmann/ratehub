(function () {
  "use strict";

  var GLOBAL_KEY = "__RATEHUB_WIDGET_V1__";
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  if (window[GLOBAL_KEY] && window[GLOBAL_KEY].initialized) {
    return;
  }

  var entryScriptEl = document.currentScript || null;

  var state = {
    initialized: true,
    destroyed: false,
    host: null,
    shadow: null,
    timerId: null,
    config: null,
    clientId: "webpkl",
    apiBase: "",
    submitUrl: "",
    userId: "",
    csrfToken: "",
    selectedRating: 0,
    hoverRating: 0,
    commentValue: "",
    isSubmitting: false,
    isSuccess: false,
    errorMessage: "",
    isOpen: false,
  };

  function resolveCurrentScript() {
    if (entryScriptEl) {
      return entryScriptEl;
    }
    if (document.currentScript) {
      return document.currentScript;
    }
    var scripts = document.querySelectorAll('script[src*="widget.js"]');
    return scripts.length > 0 ? scripts[scripts.length - 1] : null;
  }

  function resolveOrigin(src) {
    try {
      return new URL(src, window.location.href).origin;
    } catch {
      return window.location.origin;
    }
  }

  function sanitizeHexColor(input) {
    if (typeof input === "string" && /^#[0-9a-fA-F]{6}$/.test(input.trim())) {
      return input.trim();
    }
    return "#18181b";
  }

  function getContrastColor(hex) {
    var clean = hex.replace("#", "");
    if (clean.length !== 6) return "#ffffff";
    var r = parseInt(clean.slice(0, 2), 16);
    var g = parseInt(clean.slice(2, 4), 16);
    var b = parseInt(clean.slice(4, 6), 16);
    var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.62 ? "#18181b" : "#ffffff";
  }

  function storageGet(storage, key) {
    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  }

  function storageSet(storage, key, value) {
    try {
      storage.setItem(key, value);
    } catch {
      // Abaikan jika storage diblokir oleh kebijakan browser
    }
  }

  function getSessionKey(config) {
    return "ratehub_v1_session_" + state.clientId + "_" + config.configId;
  }

  function getUserSubmittedKey(config) {
    if (!state.userId) return "";
    return (
      "ratehub_v1_submitted_" +
      state.clientId +
      "_" +
      config.configId +
      "_" +
      state.userId
    );
  }

  function shouldShowByFrequency(config) {
    var freq = config.popup && config.popup.frequency;
    if (freq === "every_visit") {
      return true;
    }
    if (freq === "once_per_session") {
      return storageGet(window.sessionStorage, getSessionKey(config)) !== "1";
    }
    if (freq === "once_per_user") {
      var userKey = getUserSubmittedKey(config);
      if (userKey && storageGet(window.localStorage, userKey) === "1") {
        return false;
      }
      return storageGet(window.sessionStorage, getSessionKey(config)) !== "1";
    }
    return true;
  }

  function markSessionSuppressed(config) {
    var freq = config.popup && config.popup.frequency;
    if (freq === "once_per_session" || freq === "once_per_user") {
      storageSet(window.sessionStorage, getSessionKey(config), "1");
    }
  }

  function markSubmitted(config) {
    var freq = config.popup && config.popup.frequency;
    if (freq === "once_per_session" || freq === "once_per_user") {
      storageSet(window.sessionStorage, getSessionKey(config), "1");
    }
    if (freq === "once_per_user") {
      var userKey = getUserSubmittedKey(config);
      if (userKey) {
        storageSet(window.localStorage, userKey, "1");
      }
    }
  }

  function resolveCsrfToken() {
    if (state.csrfToken) return state.csrfToken;
    var meta = document.querySelector('meta[name="csrf-token"]');
    if (meta && typeof meta.getAttribute === "function") {
      return meta.getAttribute("content") || "";
    }
    return "";
  }

  function resolveTheme(themeSetting) {
    if (themeSetting === "dark") return "dark";
    if (themeSetting === "light") return "light";
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "dark";
    }
    return "light";
  }

  function createSvgElement(tag, attrs, children) {
    var ns = "http://www.w3.org/2000/svg";
    var el = document.createElementNS(ns, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, attrs[k]);
      });
    }
    if (children) {
      children.forEach(function (child) {
        el.appendChild(child);
      });
    }
    return el;
  }

  function createStarIcon(filled) {
    return createSvgElement(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: "18",
        height: "18",
        fill: filled ? "currentColor" : "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true",
      },
      [
        createSvgElement("polygon", {
          points:
            "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2",
        }),
      ]
    );
  }

  function createCloseIcon() {
    return createSvgElement(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: "16",
        height: "16",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true",
      },
      [
        createSvgElement("path", { d: "M18 6 6 18" }),
        createSvgElement("path", { d: "m6 6 12 12" }),
      ]
    );
  }

  function createCheckIcon() {
    return createSvgElement(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: "22",
        height: "22",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true",
      },
      [
        createSvgElement("circle", { cx: "12", cy: "12", r: "10" }),
        createSvgElement("path", { d: "m9 12 2 2 4-4" }),
      ]
    );
  }

  function buildStyles(config) {
    var accent = sanitizeHexColor(
      config.appearance && config.appearance.accentColor
    );
    var accentFg = getContrastColor(accent);
    var theme = resolveTheme(config.appearance && config.appearance.theme);
    var isDark = theme === "dark";
    var isRounded =
      !config.appearance || config.appearance.borderRadius !== "normal";

    var bg = isDark ? "#18181b" : "#ffffff";
    var fg = isDark ? "#fafafa" : "#09090b";
    var muted = isDark ? "#a1a1aa" : "#71717a";
    var subBg = isDark ? "#27272a" : "#f4f4f5";
    var border = isDark ? "#27272a" : "#e4e4e7";
    var errBg = isDark ? "rgba(239,68,68,0.12)" : "#fef2f2";
    var errFg = isDark ? "#fca5a5" : "#b91c1c";
    var errBorder = isDark ? "rgba(239,68,68,0.3)" : "#fecaca";

    var cardRadius = isRounded ? "14px" : "8px";
    var ctrlRadius = isRounded ? "8px" : "4px";

    return (
      ":host{all:initial;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Inter,sans-serif;color:" +
      fg +
      ";}" +
      "*,*::before,*::after{box-sizing:border-box;}" +
      ".rh-backdrop{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,0.42);display:flex;align-items:center;justify-content:center;padding:16px;opacity:0;transition:opacity 200ms ease;}" +
      ".rh-backdrop.rh-open{opacity:1;}" +
      ".rh-floating{position:fixed;z-index:2147483000;bottom:20px;width:360px;max-width:calc(100vw - 24px);opacity:0;transform:translateY(10px);transition:opacity 200ms ease,transform 200ms ease;}" +
      ".rh-floating.rh-open{opacity:1;transform:translateY(0);}" +
      ".rh-pos-bottom-right{right:20px;}" +
      ".rh-pos-bottom-left{left:20px;}" +
      "@media(max-width:480px){.rh-floating{left:12px;right:12px;bottom:12px;width:auto;max-width:none;}}" +
      ".rh-card{width:100%;max-width:390px;background:" +
      bg +
      ";color:" +
      fg +
      ";border:1px solid " +
      border +
      ";border-radius:" +
      cardRadius +
      ";box-shadow:0 16px 40px -12px rgba(0,0,0,0.22);overflow:hidden;}" +
      ".rh-backdrop .rh-card{transform:scale(0.97);transition:transform 200ms ease;}" +
      ".rh-backdrop.rh-open .rh-card{transform:scale(1);}" +
      ".rh-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:16px 16px 12px;border-bottom:1px solid " +
      border +
      ";}" +
      ".rh-kicker{margin:0;font-size:11px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:" +
      muted +
      ";}" +
      ".rh-popup-desc{margin:4px 0 0;font-size:12px;line-height:1.45;color:" +
      muted +
      ";}" +
      ".rh-close{flex-shrink:0;width:28px;height:28px;border:1px solid transparent;border-radius:" +
      ctrlRadius +
      ";background:transparent;color:" +
      muted +
      ";display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;}" +
      ".rh-close:hover{background:" +
      subBg +
      ";color:" +
      fg +
      ";}" +
      ".rh-close:focus-visible,.rh-rate-btn:focus-visible,.rh-textarea:focus-visible,.rh-submit:focus-visible{outline:2px solid " +
      accent +
      ";outline-offset:2px;}" +
      ".rh-body{padding:16px;display:flex;flex-direction:column;gap:14px;}" +
      ".rh-question{margin:0;font-size:14px;font-weight:600;line-height:1.4;color:" +
      fg +
      ";}" +
      ".rh-question-desc{margin:4px 0 0;font-size:12px;line-height:1.5;color:" +
      muted +
      ";}" +
      ".rh-rate-head{display:flex;align-items:center;justify-content:space-between;font-size:12px;margin-bottom:8px;}" +
      ".rh-rate-label{font-weight:500;}" +
      ".rh-rate-value{color:" +
      muted +
      ";font-variant-numeric:tabular-nums;}" +
      ".rh-stars{display:flex;align-items:center;gap:8px;}" +
      ".rh-nums{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;}" +
      ".rh-rate-btn{height:38px;border:1px solid " +
      border +
      ";border-radius:" +
      ctrlRadius +
      ";background:" +
      subBg +
      ";color:" +
      muted +
      ";display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;cursor:pointer;transition:background-color 140ms ease,color 140ms ease,border-color 140ms ease;padding:0;}" +
      ".rh-stars .rh-rate-btn{width:40px;flex:1;}" +
      ".rh-rate-btn:hover{border-color:" +
      accent +
      ";color:" +
      fg +
      ";}" +
      ".rh-rate-btn.rh-active{background:" +
      accent +
      ";color:" +
      accentFg +
      ";border-color:" +
      accent +
      ";}" +
      ".rh-label{display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:500;margin-bottom:6px;}" +
      ".rh-label-sub{font-weight:400;color:" +
      muted +
      ";}" +
      ".rh-textarea{width:100%;min-height:74px;resize:vertical;border:1px solid " +
      border +
      ";border-radius:" +
      ctrlRadius +
      ";background:" +
      bg +
      ";color:" +
      fg +
      ";padding:8px 10px;font-family:inherit;font-size:13px;line-height:1.45;}" +
      ".rh-textarea::placeholder{color:" +
      muted +
      ";}" +
      ".rh-error{border:1px solid " +
      errBorder +
      ";background:" +
      errBg +
      ";color:" +
      errFg +
      ";border-radius:" +
      ctrlRadius +
      ";padding:8px 10px;font-size:12px;line-height:1.4;}" +
      ".rh-submit{width:100%;height:36px;border:none;border-radius:" +
      ctrlRadius +
      ";background:" +
      accent +
      ";color:" +
      accentFg +
      ";font-family:inherit;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:opacity 150ms ease;}" +
      ".rh-submit:hover:not(:disabled){opacity:0.9;}" +
      ".rh-submit:disabled{opacity:0.6;cursor:not-allowed;}" +
      ".rh-spinner{width:14px;height:14px;border:2px solid currentColor;border-top-color:transparent;border-radius:9999px;animation:rh-spin 700ms linear infinite;}" +
      "@keyframes rh-spin{to{transform:rotate(360deg);}}" +
      ".rh-success{padding:24px 16px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;}" +
      ".rh-success-icon{width:42px;height:42px;border-radius:" +
      ctrlRadius +
      ";background:" +
      accent +
      ";color:" +
      accentFg +
      ";display:inline-flex;align-items:center;justify-content:center;}" +
      ".rh-success-msg{margin:0;font-size:14px;font-weight:500;line-height:1.45;color:" +
      fg +
      ";}" +
      ".rh-done-btn{margin-top:4px;height:32px;padding:0 14px;border:1px solid " +
      border +
      ";border-radius:" +
      ctrlRadius +
      ";background:" +
      subBg +
      ";color:" +
      fg +
      ";font-family:inherit;font-size:12px;font-weight:500;cursor:pointer;}"
    );
  }

  function closePopup(markDismissed) {
    if (!state.isOpen || !state.shadow) return;
    var wrapper = state.shadow.querySelector("[data-rh-wrapper]");
    if (wrapper) {
      wrapper.classList.remove("rh-open");
    }
    if (markDismissed && state.config && !state.isSuccess) {
      markSessionSuppressed(state.config);
    }
    state.isOpen = false;
    window.setTimeout(function () {
      if (state.host && state.host.parentNode) {
        state.host.parentNode.removeChild(state.host);
      }
      state.host = null;
      state.shadow = null;
    }, 210);
  }

  async function submitRatingPayload(payload) {
    if (
      window.RateHubWidgetConfig &&
      typeof window.RateHubWidgetConfig.onSubmit === "function"
    ) {
      return window.RateHubWidgetConfig.onSubmit(payload);
    }

    if (!state.submitUrl) {
      throw new Error(
        "Endpoint pengiriman backend aplikasi belum dikonfigurasi."
      );
    }

    var headers = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    var csrf = resolveCsrfToken();
    if (csrf) {
      headers["X-CSRF-TOKEN"] = csrf;
    }

    var controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    var timeoutId = controller
      ? window.setTimeout(function () {
          controller.abort();
        }, 10000)
      : null;

    try {
      var response = await fetch(state.submitUrl, {
        method: "POST",
        credentials: "same-origin",
        headers: headers,
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined,
      });

      var json = null;
      try {
        json = await response.json();
      } catch {
        json = null;
      }

      if (!response.ok || (json && json.success === false)) {
        var msg =
          (json && json.message) ||
          "Gagal mengirim penilaian. Silakan coba lagi.";
        throw new Error(msg);
      }

      return json;
    } catch (err) {
      if (err && err.name === "AbortError") {
        throw new Error("Koneksi habis waktu. Periksa jaringan Anda.");
      }
      throw err;
    } finally {
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
    }
  }

  function renderWidgetContent() {
    if (!state.shadow || !state.config) return;
    var config = state.config;
    var scale =
      config.rating && config.rating.type === "numeric" && config.rating.scale === 10
        ? 10
        : 5;
    var isStars = !config.rating || config.rating.type !== "numeric";
    var commentEnabled = Boolean(config.comment && config.comment.enabled);
    var commentRequired =
      commentEnabled && Boolean(config.comment && config.comment.required);

    var container = state.shadow.querySelector("[data-rh-card]");
    if (!container) return;

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    // Header
    var header = document.createElement("div");
    header.className = "rh-header";

    var headerText = document.createElement("div");
    var kicker = document.createElement("p");
    kicker.className = "rh-kicker";
    kicker.id = "rh-dialog-title";
    kicker.textContent =
      (config.popup && config.popup.title) || "Berikan Penilaian";
    headerText.appendChild(kicker);

    if (config.popup && config.popup.description) {
      var pDesc = document.createElement("p");
      pDesc.className = "rh-popup-desc";
      pDesc.id = "rh-dialog-desc";
      pDesc.textContent = config.popup.description;
      headerText.appendChild(pDesc);
    }

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "rh-close";
    closeBtn.setAttribute("aria-label", "Tutup popup rating");
    closeBtn.appendChild(createCloseIcon());
    closeBtn.addEventListener("click", function () {
      closePopup(!state.isSuccess);
    });

    header.appendChild(headerText);
    header.appendChild(closeBtn);
    container.appendChild(header);

    // Success State
    if (state.isSuccess) {
      var successWrap = document.createElement("div");
      successWrap.className = "rh-success";

      var iconBox = document.createElement("div");
      iconBox.className = "rh-success-icon";
      iconBox.appendChild(createCheckIcon());

      var msg = document.createElement("p");
      msg.className = "rh-success-msg";
      msg.textContent =
        (config.popup && config.popup.successMessage) ||
        "Terima kasih! Penilaian Anda berhasil dikirim.";

      var doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "rh-done-btn";
      doneBtn.textContent = "Tutup";
      doneBtn.addEventListener("click", function () {
        closePopup(false);
      });

      successWrap.appendChild(iconBox);
      successWrap.appendChild(msg);
      successWrap.appendChild(doneBtn);
      container.appendChild(successWrap);
      return;
    }

    // Body Form
    var form = document.createElement("form");
    form.className = "rh-body";
    form.noValidate = true;

    var qBlock = document.createElement("div");
    var qTitle = document.createElement("p");
    qTitle.className = "rh-question";
    qTitle.textContent =
      (config.question && config.question.title) ||
      "Bagaimana pengalaman Anda?";
    qBlock.appendChild(qTitle);

    if (config.question && config.question.description) {
      var qDesc = document.createElement("p");
      qDesc.className = "rh-question-desc";
      qDesc.textContent = config.question.description;
      qBlock.appendChild(qDesc);
    }
    form.appendChild(qBlock);

    // Rating Selector
    var rateBlock = document.createElement("div");
    var rateHead = document.createElement("div");
    rateHead.className = "rh-rate-head";

    var rateLabel = document.createElement("span");
    rateLabel.className = "rh-rate-label";
    rateLabel.textContent = "Penilaian (Wajib)";

    var rateValue = document.createElement("span");
    rateValue.className = "rh-rate-value";
    var displayVal = state.hoverRating || state.selectedRating;
    rateValue.textContent = displayVal > 0 ? displayVal + " / " + scale : "Pilih nilai";

    rateHead.appendChild(rateLabel);
    rateHead.appendChild(rateValue);
    rateBlock.appendChild(rateHead);

    var rateGrid = document.createElement("div");
    rateGrid.className = isStars ? "rh-stars" : "rh-nums";
    rateGrid.setAttribute("role", "group");
    rateGrid.setAttribute("aria-label", "Pilih nilai rating");

    var buttons = [];

    function syncRatingVisuals() {
      var activeVal = state.hoverRating || state.selectedRating;
      rateValue.textContent =
        activeVal > 0 ? activeVal + " / " + scale : "Pilih nilai";
      buttons.forEach(function (entry) {
        var active = isStars
          ? entry.val <= activeVal
          : entry.val === state.selectedRating || entry.val === state.hoverRating;
        if (active) {
          entry.btn.classList.add("rh-active");
        } else {
          entry.btn.classList.remove("rh-active");
        }
        entry.btn.setAttribute(
          "aria-pressed",
          entry.val === state.selectedRating ? "true" : "false"
        );
        if (isStars) {
          while (entry.btn.firstChild) {
            entry.btn.removeChild(entry.btn.firstChild);
          }
          entry.btn.appendChild(createStarIcon(entry.val <= activeVal));
        }
      });
    }

    for (var i = 1; i <= scale; i++) {
      (function (val) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "rh-rate-btn";
        btn.setAttribute(
          "aria-label",
          isStars ? "Beri " + val + " bintang" : "Beri nilai " + val
        );

        if (isStars) {
          btn.appendChild(createStarIcon(false));
        } else {
          btn.textContent = String(val);
        }

        btn.addEventListener("mouseenter", function () {
          state.hoverRating = val;
          syncRatingVisuals();
        });
        btn.addEventListener("mouseleave", function () {
          state.hoverRating = 0;
          syncRatingVisuals();
        });
        btn.addEventListener("click", function () {
          state.selectedRating = val;
          state.hoverRating = 0;
          state.errorMessage = "";
          syncRatingVisuals();
          var errBox = state.shadow && state.shadow.querySelector("[data-rh-err]");
          if (errBox && errBox.parentNode) {
            errBox.parentNode.removeChild(errBox);
          }
        });

        buttons.push({ val: val, btn: btn });
        rateGrid.appendChild(btn);
      })(i);
    }

    syncRatingVisuals();
    rateBlock.appendChild(rateGrid);
    form.appendChild(rateBlock);

    // Optional / Required Comment
    var commentTextarea = null;
    if (commentEnabled) {
      var commentWrap = document.createElement("div");
      var commentLabel = document.createElement("label");
      commentLabel.className = "rh-label";
      commentLabel.setAttribute("for", "rh-comment-input");

      var cTitle = document.createElement("span");
      cTitle.textContent = "Komentar";
      var cReq = document.createElement("span");
      cReq.className = "rh-label-sub";
      cReq.textContent = commentRequired ? "Wajib" : "Opsional";

      commentLabel.appendChild(cTitle);
      commentLabel.appendChild(cReq);

      commentTextarea = document.createElement("textarea");
      commentTextarea.id = "rh-comment-input";
      commentTextarea.className = "rh-textarea";
      commentTextarea.maxLength = 1000;
      commentTextarea.placeholder = "Tulis masukan Anda di sini...";
      commentTextarea.value = state.commentValue;
      commentTextarea.disabled = state.isSubmitting;
      commentTextarea.addEventListener("input", function (ev) {
        state.commentValue = ev.target.value;
      });

      commentWrap.appendChild(commentLabel);
      commentWrap.appendChild(commentTextarea);
      form.appendChild(commentWrap);
    }

    // Error Banner
    if (state.errorMessage) {
      var errEl = document.createElement("div");
      errEl.className = "rh-error";
      errEl.setAttribute("role", "alert");
      errEl.setAttribute("data-rh-err", "1");
      errEl.textContent = state.errorMessage;
      form.appendChild(errEl);
    }

    // Submit Button
    var submitBtn = document.createElement("button");
    submitBtn.type = "submit";
    submitBtn.className = "rh-submit";
    submitBtn.disabled = state.isSubmitting;

    if (state.isSubmitting) {
      var spinner = document.createElement("span");
      spinner.className = "rh-spinner";
      var loadingTxt = document.createElement("span");
      loadingTxt.textContent = "Mengirim...";
      submitBtn.appendChild(spinner);
      submitBtn.appendChild(loadingTxt);
    } else {
      submitBtn.textContent =
        (config.popup && config.popup.submitLabel) || "Kirim Rating";
    }

    form.appendChild(submitBtn);

    form.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      if (state.isSubmitting) return;

      if (!state.selectedRating || state.selectedRating < 1 || state.selectedRating > scale) {
        state.errorMessage = "Silakan pilih nilai rating terlebih dahulu.";
        renderWidgetContent();
        return;
      }

      var trimmedComment = state.commentValue.trim();
      if (commentRequired && trimmedComment.length === 0) {
        state.errorMessage = "Komentar wajib diisi sebelum mengirim.";
        renderWidgetContent();
        return;
      }

      state.errorMessage = "";
      state.isSubmitting = true;
      renderWidgetContent();

      var payload = {
        source: state.clientId,
        configId: config.configId,
        rating: state.selectedRating,
        comment: commentEnabled && trimmedComment.length > 0 ? trimmedComment : null,
      };

      try {
        await submitRatingPayload(payload);
        state.isSubmitting = false;
        state.isSuccess = true;
        markSubmitted(config);
        renderWidgetContent();
      } catch (err) {
        state.isSubmitting = false;
        state.errorMessage =
          (err && err.message) || "Terjadi kesalahan saat mengirim rating.";
        renderWidgetContent();
      }
    });

    container.appendChild(form);
  }

  function mountPopup() {
    if (state.destroyed || !state.config || state.isOpen) return;

    var existingHost = document.getElementById("ratehub-widget-host");
    if (existingHost && existingHost.parentNode) {
      existingHost.parentNode.removeChild(existingHost);
    }

    var host = document.createElement("div");
    host.id = "ratehub-widget-host";
    var shadow = host.attachShadow({ mode: "open" });

    var styleEl = document.createElement("style");
    styleEl.textContent = buildStyles(state.config);
    shadow.appendChild(styleEl);

    var position = (state.config.popup && state.config.popup.position) || "bottom-right";
    var wrapper = document.createElement("div");
    wrapper.setAttribute("data-rh-wrapper", "1");

    if (position === "center") {
      wrapper.className = "rh-backdrop";
    } else if (position === "bottom-left") {
      wrapper.className = "rh-floating rh-pos-bottom-left";
    } else {
      wrapper.className = "rh-floating rh-pos-bottom-right";
    }

    var card = document.createElement("div");
    card.className = "rh-card";
    card.setAttribute("data-rh-card", "1");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", position === "center" ? "true" : "false");
    card.setAttribute("aria-labelledby", "rh-dialog-title");
    if (state.config.popup && state.config.popup.description) {
      card.setAttribute("aria-describedby", "rh-dialog-desc");
    }

    wrapper.appendChild(card);
    shadow.appendChild(wrapper);

    if (position === "center") {
      wrapper.addEventListener("click", function (ev) {
        if (ev.target === wrapper) {
          closePopup(!state.isSuccess);
        }
      });
    }

    state.host = host;
    state.shadow = shadow;
    state.isOpen = true;

    renderWidgetContent();
    document.body.appendChild(host);

    window.requestAnimationFrame(function () {
      wrapper.classList.add("rh-open");
    });

    var closeButton = shadow.querySelector(".rh-close");
    if (closeButton) {
      closeButton.focus();
    }
  }

  function handleKeyDown(ev) {
    if (ev.key === "Escape" && state.isOpen) {
      closePopup(!state.isSuccess);
    }
  }

  async function init() {
    var scriptEl = resolveCurrentScript();
    if (!scriptEl) return;

    var clientAttr = (scriptEl.getAttribute("data-client") || "webpkl").trim();
    var apiBaseAttr = (scriptEl.getAttribute("data-api-base") || "").trim();
    var submitUrlAttr = (scriptEl.getAttribute("data-submit-url") || "").trim();
    var userIdAttr = (scriptEl.getAttribute("data-user-id") || "").trim();
    var csrfAttr = (scriptEl.getAttribute("data-csrf-token") || "").trim();

    state.clientId = clientAttr || "webpkl";
    state.apiBase = apiBaseAttr
      ? apiBaseAttr.replace(/\/+$/, "")
      : resolveOrigin(scriptEl.src);
    state.submitUrl = submitUrlAttr;
    state.userId = userIdAttr;
    state.csrfToken = csrfAttr;

    var controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    var timeoutId = controller
      ? window.setTimeout(function () {
          controller.abort();
        }, 8000)
      : null;

    try {
      var endpoint =
        state.apiBase +
        "/api/v1/config?source=" +
        encodeURIComponent(state.clientId);

      var response = await fetch(endpoint, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller ? controller.signal : undefined,
      });

      if (!response.ok) {
        return;
      }

      var payload = await response.json();
      if (!payload || payload.success !== true || !payload.data) {
        return;
      }

      var config = payload.data;
      if (!config.isActive || !config.popup || !config.popup.enabled) {
        return;
      }

      state.config = config;

      if (!shouldShowByFrequency(config)) {
        return;
      }

      var delaySeconds = Number(config.popup.delay);
      var delayMs =
        Number.isFinite(delaySeconds) && delaySeconds > 0
          ? delaySeconds * 1000
          : 0;

      document.addEventListener("keydown", handleKeyDown);
      state.timerId = window.setTimeout(function () {
        mountPopup();
      }, delayMs);
    } catch {
      // Tangani kegagalan jaringan atau timeout secara graceful tanpa mengganggu aplikasi klien
    } finally {
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
    }
  }

  window[GLOBAL_KEY] = {
    initialized: true,
    open: function () {
      if (state.config && !state.isOpen) {
        state.isSuccess = false;
        state.errorMessage = "";
        mountPopup();
      }
    },
    close: function () {
      closePopup(false);
    },
    destroy: function () {
      state.destroyed = true;
      if (state.timerId) {
        window.clearTimeout(state.timerId);
      }
      document.removeEventListener("keydown", handleKeyDown);
      closePopup(false);
    },
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
