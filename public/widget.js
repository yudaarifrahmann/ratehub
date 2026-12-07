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
    appearanceRating: 0,
    appearanceHover: 0,
    performanceRating: 0,
    performanceHover: 0,
    commentValue: "",
    isSubmitting: false,
    isSuccess: false,
    submittedInCurrentLoad: false,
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
      var clean = input.trim().toLowerCase();
      // Hindari warna aksen hitam/monokrom polos jika masih default lama
      if (clean === "#18181b" || clean === "#000000") {
        return "#2563eb";
      }
      return clean;
    }
    return "#2563eb";
  }

  function getContrastColor(hex) {
    var clean = hex.replace("#", "");
    if (clean.length !== 6) return "#ffffff";
    var r = parseInt(clean.slice(0, 2), 16);
    var g = parseInt(clean.slice(2, 4), 16);
    var b = parseInt(clean.slice(4, 6), 16);
    var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.65 ? "#0f172a" : "#ffffff";
  }

  function hexToRgba(hex, alpha) {
    var clean = hex.replace("#", "");
    if (clean.length !== 6) return "rgba(37,99,235," + alpha + ")";
    var r = parseInt(clean.slice(0, 2), 16);
    var g = parseInt(clean.slice(2, 4), 16);
    var b = parseInt(clean.slice(4, 6), 16);
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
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
      // Abaikan jika storage diblokir
    }
  }

  function resolveUserIdentifier(scriptEl) {
    var attr =
      scriptEl &&
      (scriptEl.getAttribute("data-user-id") ||
        scriptEl.getAttribute("data-user-identifier") ||
        scriptEl.getAttribute("data-user"));
    if (attr && String(attr).trim()) {
      return String(attr).trim();
    }
    if (
      window.RateHubWidgetConfig &&
      window.RateHubWidgetConfig.userId !== undefined &&
      window.RateHubWidgetConfig.userId !== null
    ) {
      var cfgVal = String(window.RateHubWidgetConfig.userId).trim();
      if (cfgVal) {
        return cfgVal;
      }
    }
    return "";
  }

  function getScopePrefix(config) {
    return (
      encodeURIComponent(state.clientId || "webpkl") +
      ":" +
      encodeURIComponent((config && config.configId) || "default")
    );
  }

  function getSessionKey(config) {
    var userSuffix = state.userId
      ? "u_" + encodeURIComponent(state.userId)
      : "anon";
    return "ratehub_v1_session:" + getScopePrefix(config) + ":" + userSuffix;
  }

  function getUserSubmittedKey(config) {
    if (!state.userId) return "";
    return (
      "ratehub_v1_user_submitted:" +
      getScopePrefix(config) +
      ":" +
      encodeURIComponent(state.userId)
    );
  }

  function getLegacyUserSubmittedKey(config) {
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
      if (!state.userId) {
        return !state.submittedInCurrentLoad;
      }

      var userKey = getUserSubmittedKey(config);
      var legacyUserKey = getLegacyUserSubmittedKey(config);
      if (
        (userKey && storageGet(window.localStorage, userKey) === "1") ||
        (legacyUserKey &&
          storageGet(window.localStorage, legacyUserKey) === "1")
      ) {
        return false;
      }

      return true;
    }
    return true;
  }

  function markSessionSuppressed(config) {
    var freq = config.popup && config.popup.frequency;
    if (freq === "once_per_session") {
      storageSet(window.sessionStorage, getSessionKey(config), "1");
    }
  }

  function markSubmitted(config) {
    var freq = config.popup && config.popup.frequency;
    if (freq === "once_per_session") {
      storageSet(window.sessionStorage, getSessionKey(config), "1");
      return;
    }
    if (freq === "once_per_user") {
      state.submittedInCurrentLoad = true;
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

  function create3DStarSvg(active) {
    var c = active
      ? {
          rimDeep: "#92400e",
          rimMid: "#b45309",
          outline: "#ca8a04",
          fTopLeft: "#fef9c3",
          fLeftTop: "#fef08a",
          fTopRight: "#fde047",
          fLeftMid: "#facc15",
          fRightTop: "#facc15",
          fBottomLeft: "#fbbf24",
          fRightMid: "#f59e0b",
          fBottomMidL: "#f59e0b",
          fBottomMidR: "#d97706",
          fShadow: "#b45309",
          specularMain: "#ffffff",
          specularSoft: "#fef08a",
        }
      : {
          rimDeep: "#0f172a",
          rimMid: "#1e293b",
          outline: "#3e4f6e",
          fTopLeft: "#7b8ea8",
          fLeftTop: "#687c97",
          fTopRight: "#5b6e89",
          fLeftMid: "#51637e",
          fRightTop: "#4a5c76",
          fBottomLeft: "#44556f",
          fRightMid: "#3b4b63",
          fBottomMidL: "#36455c",
          fBottomMidR: "#2c394e",
          fShadow: "#243043",
          specularMain: "#9db0cb",
          specularSoft: "#64748b",
        };

    var starPoints =
      "14,2.3 16.82,9.62 24.65,10.04 18.56,14.98 20.58,22.56 14,18.3 7.42,22.56 9.44,14.98 3.35,10.04 11.18,9.62";

    return createSvgElement(
      "svg",
      {
        viewBox: "0 0 28 28",
        width: "30",
        height: "30",
        class: "rh-star-svg",
        "aria-hidden": "true",
      },
      [
        createSvgElement("polygon", {
          points: starPoints,
          transform: "translate(0, 2.5)",
          fill: c.rimDeep,
        }),
        createSvgElement("polygon", {
          points: starPoints,
          transform: "translate(0, 1.3)",
          fill: c.rimMid,
        }),
        createSvgElement("polygon", { points: "14,13 14,2.3 11.18,9.62", fill: c.fTopLeft }),
        createSvgElement("polygon", { points: "14,13 3.35,10.04 11.18,9.62", fill: c.fLeftTop }),
        createSvgElement("polygon", { points: "14,13 14,2.3 16.82,9.62", fill: c.fTopRight }),
        createSvgElement("polygon", { points: "14,13 3.35,10.04 9.44,14.98", fill: c.fLeftMid }),
        createSvgElement("polygon", { points: "14,13 24.65,10.04 16.82,9.62", fill: c.fRightTop }),
        createSvgElement("polygon", { points: "14,13 7.42,22.56 9.44,14.98", fill: c.fBottomLeft }),
        createSvgElement("polygon", { points: "14,13 24.65,10.04 18.56,14.98", fill: c.fRightMid }),
        createSvgElement("polygon", { points: "14,13 7.42,22.56 14,18.3", fill: c.fBottomMidL }),
        createSvgElement("polygon", { points: "14,13 20.58,22.56 18.56,14.98", fill: c.fBottomMidR }),
        createSvgElement("polygon", { points: "14,13 20.58,22.56 14,18.3", fill: c.fShadow }),
        createSvgElement("polygon", {
          points: starPoints,
          fill: "none",
          stroke: c.outline,
          "stroke-width": "0.85",
          "stroke-linejoin": "round",
        }),
        createSvgElement("polyline", {
          points: "14,2.75 16.75,9.62 24.1,10.04",
          fill: "none",
          stroke: c.specularSoft,
          "stroke-width": "0.85",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
        createSvgElement("polyline", {
          points: "3.85,10.12 11.2,9.62 14,2.75",
          fill: "none",
          stroke: c.specularMain,
          "stroke-width": "1.05",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
      ]
    );
  }

  function createCloseIcon() {
    return createSvgElement(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: "15",
        height: "15",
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
        "stroke-width": "2.2",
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
    var accentGlow = hexToRgba(accent, "0.38");
    var accentHalo = hexToRgba(accent, "0.24");
    var isRounded =
      !config.appearance || config.appearance.borderRadius !== "normal";

    var cardBg = "#0f172a";
    var trayBg = "#15213b";
    var inputBg = "#0b1222";
    var closeBg = "#17233c";
    var closeHoverBg = "#223254";
    var fg = "#f8fafc";
    var labelFg = "#cbd5e1";
    var muted = "#8ca0c4";
    var cardBorder = "#233354";
    var cardTopBevel = "#364b77";
    var trayBorder = "#253659";
    var trayTopBevel = "#334873";
    var errBg = "#2a121c";
    var errFg = "#fda4af";
    var errBorder = "#7f1d32";

    var cardRadius = isRounded ? "22px" : "14px";
    var trayRadius = isRounded ? "14px" : "10px";
    var ctrlRadius = isRounded ? "12px" : "8px";

    return (
      ":host{all:initial;font-family:var(--font-geist-sans,var(--font-sans,'Plus Jakarta Sans','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif));color:" +
      fg +
      ";}" +
      "*,*::before,*::after{box-sizing:border-box;}" +
      ".rh-backdrop{position:fixed;inset:0;z-index:2147483000;background:rgba(5,9,20,0.68);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:18px;overflow:hidden;opacity:0;transition:opacity 240ms cubic-bezier(0.22,1,0.36,1);}" +
      ".rh-backdrop.rh-open{opacity:1;}" +
      ".rh-card{position:relative;width:100%;max-width:440px;max-height:calc(100vh - 36px);max-height:calc(100dvh - 36px);display:flex;flex-direction:column;background:" +
      cardBg +
      ";color:" +
      fg +
      ";border:1px solid " +
      cardBorder +
      ";border-top-color:" +
      cardTopBevel +
      ";border-radius:" +
      cardRadius +
      ";box-shadow:0 28px 60px -12px rgba(2,6,23,0.78),0 12px 24px -8px rgba(2,6,23,0.62),0 0 0 1px rgba(148,163,184,0.12),inset 0 1px 0 0 rgba(255,255,255,0.12),inset 0 -3px 0 0 rgba(4,8,20,0.55);overflow:hidden;opacity:0;transform:translateY(14px) scale(0.95);transition:opacity 240ms cubic-bezier(0.22,1,0.36,1),transform 280ms cubic-bezier(0.22,1,0.36,1);}" +
      ".rh-backdrop.rh-open .rh-card{opacity:1;transform:translateY(0) scale(1);}" +
      ".rh-inner{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:12px 20px 18px;scrollbar-width:thin;scrollbar-color:#2b3b5e transparent;}" +
      ".rh-inner::-webkit-scrollbar{width:5px;}" +
      ".rh-inner::-webkit-scrollbar-thumb{background:#2b3b5e;border-radius:999px;}" +
      ".rh-top-pill{width:42px;height:4px;margin:0 auto 10px;border-radius:999px;background:" +
      accent +
      ";box-shadow:0 2px 8px " +
      accentGlow +
      ",inset 0 1px 0 rgba(255,255,255,0.32);}" +
      ".rh-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px;}" +
      ".rh-title{margin:0;font-size:15.5px;font-weight:700;line-height:1.34;letter-spacing:-0.015em;color:" +
      fg +
      ";}" +
      ".rh-close{flex-shrink:0;width:30px;height:30px;margin-top:-2px;margin-right:-2px;border:1px solid " +
      trayBorder +
      ";border-top-color:" +
      trayTopBevel +
      ";border-radius:9999px;background:" +
      closeBg +
      ";color:" +
      muted +
      ";display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:0 3px 8px rgba(2,6,23,0.45),inset 0 1px 0 rgba(255,255,255,0.08);transition:background-color 150ms ease,color 150ms ease,border-color 150ms ease,transform 150ms ease;}" +
      ".rh-close:hover{background:" +
      closeHoverBg +
      ";color:" +
      fg +
      ";border-color:#3b5280;transform:translateY(-1px);}" +
      ".rh-close:active{transform:translateY(1px);}" +
      ".rh-close:focus-visible,.rh-star-btn:focus-visible,.rh-textarea:focus-visible,.rh-submit:focus-visible,.rh-done-btn:focus-visible{outline:2px solid " +
      accent +
      ";outline-offset:2px;}" +
      ".rh-form{display:flex;flex-direction:column;gap:9px;}" +
      ".rh-cat{display:flex;flex-direction:column;gap:4px;padding:7px 12px 8px;border-radius:" +
      trayRadius +
      ";background:" +
      trayBg +
      ";border:1px solid " +
      trayBorder +
      ";border-top-color:" +
      trayTopBevel +
      ";box-shadow:0 6px 14px -6px rgba(2,6,23,0.58),inset 0 1px 0 rgba(255,255,255,0.07),inset 0 -2px 0 rgba(4,8,20,0.35);}" +
      ".rh-cat-label{margin:0 0 0 2px;font-size:12px;font-weight:600;letter-spacing:0.01em;color:" +
      labelFg +
      ";}" +
      ".rh-star-tray{display:flex;align-items:center;justify-content:space-between;gap:6px;}" +
      ".rh-star-btn{flex:1;height:36px;min-width:38px;border:1px solid transparent;background:transparent;padding:0;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border-radius:10px;transition:transform 160ms cubic-bezier(0.22,1,0.36,1),background-color 160ms ease,border-color 160ms ease;-webkit-tap-highlight-color:transparent;}" +
      ".rh-star-btn:hover{background:rgba(148,163,184,0.09);transform:translateY(-2px) scale(1.12);}" +
      ".rh-star-btn.rh-star-on{background:rgba(250,204,21,0.07);}" +
      ".rh-star-btn.rh-star-on:hover{background:rgba(250,204,21,0.12);}" +
      ".rh-star-btn:active{transform:translateY(1px) scale(0.92);}" +
      ".rh-star-btn.rh-pop{animation:rh-star-pop 340ms cubic-bezier(0.22,1,0.36,1);}" +
      "@keyframes rh-star-pop{0%{transform:scale(0.92);}40%{transform:translateY(-4px) scale(1.25);}70%{transform:translateY(1px) scale(0.94);}86%{transform:translateY(-1px) scale(1.06);}100%{transform:translateY(0) scale(1);}}" +
      ".rh-star-svg{display:block;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(2,6,23,0.5));transition:filter 160ms ease;}" +
      ".rh-star-btn.rh-star-on .rh-star-svg{filter:drop-shadow(0 4px 8px rgba(250,204,21,0.34));}" +
      ".rh-comment-wrap{display:flex;flex-direction:column;gap:5px;margin-top:1px;}" +
      ".rh-comment-label{font-size:12px;font-weight:600;color:" +
      labelFg +
      ";}" +
      ".rh-comment-opt{font-weight:400;color:" +
      muted +
      ";}" +
      ".rh-textarea{width:100%;height:68px;min-height:66px;max-height:96px;resize:vertical;border:1px solid " +
      trayBorder +
      ";border-radius:" +
      ctrlRadius +
      ";background:" +
      inputBg +
      ";color:" +
      fg +
      ";padding:8px 11px;font-family:inherit;font-size:12.5px;line-height:1.42;box-shadow:inset 0 2px 5px rgba(2,6,23,0.55),0 1px 0 rgba(255,255,255,0.04);transition:border-color 160ms ease,box-shadow 160ms ease;}" +
      ".rh-textarea:focus{outline:none;border-color:" +
      accent +
      ";box-shadow:inset 0 2px 5px rgba(2,6,23,0.55),0 0 0 3px " +
      accentHalo +
      ";}" +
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
      ";padding:7px 11px;font-size:12px;line-height:1.4;}" +
      ".rh-submit{width:100%;height:42px;margin-top:2px;border:none;border-radius:" +
      ctrlRadius +
      ";background:" +
      accent +
      ";color:" +
      accentFg +
      ";font-family:inherit;font-size:13.5px;font-weight:700;letter-spacing:0.01em;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 8px 18px -4px " +
      accentGlow +
      ",0 3px 6px rgba(2,6,23,0.45),inset 0 1px 0 rgba(255,255,255,0.28),inset 0 -3px 0 rgba(2,6,23,0.26);transition:transform 140ms ease,filter 140ms ease,box-shadow 140ms ease,opacity 140ms ease;}" +
      ".rh-submit:hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.06);}" +
      ".rh-submit:active:not(:disabled){transform:translateY(1px);box-shadow:0 3px 8px rgba(2,6,23,0.45),inset 0 2px 4px rgba(2,6,23,0.28);}" +
      ".rh-submit:disabled{opacity:0.65;cursor:not-allowed;}" +
      ".rh-spinner{width:14px;height:14px;border:2px solid currentColor;border-top-color:transparent;border-radius:9999px;animation:rh-spin 700ms linear infinite;}" +
      "@keyframes rh-spin{to{transform:rotate(360deg);}}" +
      ".rh-success{padding:12px 6px 6px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;}" +
      ".rh-success-icon{width:46px;height:46px;border-radius:14px;background:" +
      accent +
      ";color:" +
      accentFg +
      ";display:inline-flex;align-items:center;justify-content:center;box-shadow:0 8px 18px -4px " +
      accentGlow +
      ",inset 0 1px 0 rgba(255,255,255,0.28),inset 0 -3px 0 rgba(2,6,23,0.25);}" +
      ".rh-success-msg{margin:0;font-size:13.5px;font-weight:500;line-height:1.45;color:" +
      fg +
      ";}" +
      ".rh-done-btn{margin-top:2px;height:36px;padding:0 18px;border:1px solid " +
      trayBorder +
      ";border-top-color:" +
      trayTopBevel +
      ";border-radius:" +
      ctrlRadius +
      ";background:" +
      closeBg +
      ";color:" +
      fg +
      ";font-family:inherit;font-size:12.5px;font-weight:600;cursor:pointer;box-shadow:0 4px 10px rgba(2,6,23,0.4),inset 0 1px 0 rgba(255,255,255,0.08);transition:background-color 140ms ease,transform 140ms ease;}" +
      ".rh-done-btn:hover{background:" +
      closeHoverBg +
      ";transform:translateY(-1px);}" +
      "@media(max-width:480px){.rh-backdrop{padding:18px;}.rh-inner{padding:11px 16px 16px;}.rh-cat{padding:7px 10px 8px;}.rh-star-tray{gap:4px;}.rh-star-btn{height:35px;min-width:34px;}}" +
      "@media(prefers-reduced-motion:reduce){.rh-backdrop,.rh-card,.rh-star-btn,.rh-submit,.rh-close,.rh-done-btn{transition:none;animation:none;}}"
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
    }, 260);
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

  function buildStarCategoryRow(options) {
    var wrap = document.createElement("div");
    wrap.className = "rh-cat";

    var label = document.createElement("p");
    label.className = "rh-cat-label";
    label.textContent = options.label;
    wrap.appendChild(label);

    var tray = document.createElement("div");
    tray.className = "rh-star-tray";
    tray.setAttribute("role", "group");
    tray.setAttribute("aria-label", options.ariaLabel);

    var buttons = [];

    function syncVisuals(popStarVal) {
      var activeVal = options.getHover() || options.getValue();
      buttons.forEach(function (entry) {
        var active = entry.val <= activeVal;
        if (active) {
          entry.btn.classList.add("rh-star-on");
        } else {
          entry.btn.classList.remove("rh-star-on");
        }
        entry.btn.setAttribute(
          "aria-pressed",
          entry.val === options.getValue() ? "true" : "false"
        );
        while (entry.btn.firstChild) {
          entry.btn.removeChild(entry.btn.firstChild);
        }
        entry.btn.appendChild(create3DStarSvg(active));

        if (popStarVal && entry.val === popStarVal) {
          entry.btn.classList.remove("rh-pop");
          void entry.btn.offsetWidth;
          entry.btn.classList.add("rh-pop");
        }
      });
    }

    for (var i = 1; i <= 5; i++) {
      (function (val) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "rh-star-btn";
        btn.setAttribute(
          "aria-label",
          options.ariaLabel + " " + val + " bintang"
        );
        btn.appendChild(create3DStarSvg(false));

        btn.addEventListener("mouseenter", function () {
          options.setHover(val);
          syncVisuals(0);
        });
        btn.addEventListener("mouseleave", function () {
          options.setHover(0);
          syncVisuals(0);
        });
        btn.addEventListener("click", function () {
          options.setValue(val);
          options.setHover(0);
          state.errorMessage = "";
          syncVisuals(val);
          var errBox = state.shadow && state.shadow.querySelector("[data-rh-err]");
          if (errBox && errBox.parentNode) {
            errBox.parentNode.removeChild(errBox);
          }
        });

        buttons.push({ val: val, btn: btn });
        tray.appendChild(btn);
      })(i);
    }

    syncVisuals(0);
    wrap.appendChild(tray);
    return wrap;
  }

  function renderWidgetContent() {
    if (!state.shadow || !state.config) return;
    var config = state.config;
    var commentEnabled = Boolean(config.comment && config.comment.enabled);
    var commentRequired =
      commentEnabled && Boolean(config.comment && config.comment.required);

    var container = state.shadow.querySelector("[data-rh-card]");
    if (!container) return;

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    var inner = document.createElement("div");
    inner.className = "rh-inner";

    var topPill = document.createElement("div");
    topPill.className = "rh-top-pill";
    topPill.setAttribute("aria-hidden", "true");
    inner.appendChild(topPill);

    // Header Ringkas: Judul Pertanyaan + Tombol Tutup
    var head = document.createElement("div");
    head.className = "rh-head";

    var titleEl = document.createElement("h2");
    titleEl.className = "rh-title";
    titleEl.id = "rh-dialog-title";
    titleEl.textContent =
      (config.question && config.question.title) ||
      "Bagaimana pengalaman kamu di Tata Riksa K-One?";

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "rh-close";
    closeBtn.setAttribute("aria-label", "Tutup popup rating");
    closeBtn.appendChild(createCloseIcon());
    closeBtn.addEventListener("click", function () {
      closePopup(!state.isSuccess);
    });

    head.appendChild(titleEl);
    head.appendChild(closeBtn);
    inner.appendChild(head);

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
        "Terima kasih! Penilaian kamu berhasil dikirim.";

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
      inner.appendChild(successWrap);
      container.appendChild(inner);
      return;
    }

    var form = document.createElement("form");
    form.className = "rh-form";
    form.noValidate = true;

    form.appendChild(
      buildStarCategoryRow({
        label: "Tampilan Web",
        ariaLabel: "Rating Tampilan Web",
        getValue: function () {
          return state.appearanceRating;
        },
        setValue: function (v) {
          state.appearanceRating = v;
        },
        getHover: function () {
          return state.appearanceHover;
        },
        setHover: function (v) {
          state.appearanceHover = v;
        },
      })
    );

    form.appendChild(
      buildStarCategoryRow({
        label: "Performa Web",
        ariaLabel: "Rating Performa Web",
        getValue: function () {
          return state.performanceRating;
        },
        setValue: function (v) {
          state.performanceRating = v;
        },
        getHover: function () {
          return state.performanceHover;
        },
        setHover: function (v) {
          state.performanceHover = v;
        },
      })
    );

    if (commentEnabled) {
      var commentWrap = document.createElement("div");
      commentWrap.className = "rh-comment-wrap";

      var commentLabel = document.createElement("label");
      commentLabel.className = "rh-comment-label";
      commentLabel.setAttribute("for", "rh-comment-input");

      var boldText = document.createTextNode("Komentar ");
      var optSpan = document.createElement("span");
      optSpan.className = "rh-comment-opt";
      optSpan.textContent = commentRequired ? "(wajib)" : "(opsional)";

      commentLabel.appendChild(boldText);
      commentLabel.appendChild(optSpan);

      var commentTextarea = document.createElement("textarea");
      commentTextarea.id = "rh-comment-input";
      commentTextarea.className = "rh-textarea";
      commentTextarea.maxLength = 1000;
      commentTextarea.placeholder = "Tulis komentar kamu di sini...";
      commentTextarea.value = state.commentValue;
      commentTextarea.disabled = state.isSubmitting;
      commentTextarea.addEventListener("input", function (ev) {
        state.commentValue = ev.target.value;
      });

      commentWrap.appendChild(commentLabel);
      commentWrap.appendChild(commentTextarea);
      form.appendChild(commentWrap);
    }

    if (state.errorMessage) {
      var errEl = document.createElement("div");
      errEl.className = "rh-error";
      errEl.setAttribute("role", "alert");
      errEl.setAttribute("data-rh-err", "1");
      errEl.textContent = state.errorMessage;
      form.appendChild(errEl);
    }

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
        (config.popup && config.popup.submitLabel) || "Kirim Penilaian";
    }

    form.appendChild(submitBtn);

    form.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      if (state.isSubmitting) return;

      if (
        !state.appearanceRating ||
        state.appearanceRating < 1 ||
        state.appearanceRating > 5 ||
        !state.performanceRating ||
        state.performanceRating < 1 ||
        state.performanceRating > 5
      ) {
        state.errorMessage =
          "Silakan berikan bintang untuk Tampilan Web dan Performa Web.";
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
        website_appearance_rating: state.appearanceRating,
        website_performance_rating: state.performanceRating,
        comment:
          commentEnabled && trimmedComment.length > 0 ? trimmedComment : null,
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
          (err && err.message) || "Terjadi kesalahan saat mengirim penilaian.";
        renderWidgetContent();
      }
    });

    inner.appendChild(form);
    container.appendChild(inner);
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

    var wrapper = document.createElement("div");
    wrapper.setAttribute("data-rh-wrapper", "1");
    wrapper.className = "rh-backdrop";

    var card = document.createElement("div");
    card.className = "rh-card";
    card.setAttribute("data-rh-card", "1");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("aria-labelledby", "rh-dialog-title");

    wrapper.appendChild(card);
    shadow.appendChild(wrapper);

    wrapper.addEventListener("click", function (ev) {
      if (ev.target === wrapper) {
        closePopup(!state.isSuccess);
      }
    });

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
    var userIdValue = resolveUserIdentifier(scriptEl);
    var csrfAttr = (scriptEl.getAttribute("data-csrf-token") || "").trim();

    state.clientId = clientAttr || "webpkl";
    state.apiBase = apiBaseAttr
      ? apiBaseAttr.replace(/\/+$/, "")
      : resolveOrigin(scriptEl.src);
    state.submitUrl = submitUrlAttr;
    state.userId = userIdValue;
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
      state.initialized = false;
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
