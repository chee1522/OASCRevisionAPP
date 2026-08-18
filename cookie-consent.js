/* OASC Revision — shared cookie consent module
   Used on every static page of the site (about/contact/privacy/cookie-policy/terms).
   Provides:
     OASC.storageGet(key) / OASC.storageSet(key, value)
       - uses Claude's window.storage when previewed inside a Claude
         artifact, and falls back to standard localStorage once the
         site is deployed on its own domain. Every window.storage call
         is time-boxed at 1.2s so a slow/unresponsive backend (seen on
         some desktop sessions) can never hang the page's cookie banner.
     OASC.hasFunctionalConsent()
     OASC.hasAdvertisingConsent()
       - Controls PERSONALISED ads only. Ads themselves should still be
         shown to every visitor once AdSense is enabled — declining just
         means non-personalised ads get requested instead. Never use
         this to decide whether to show ads at all.
     OASC.onConsentChange(fn)  - fn(consentState) called whenever consent changes
     OASC.initCookieConsent()  - wires up the banner + preferences modal
                                  (call once per page, after DOM is ready)
*/
(function () {
  window.OASC = window.OASC || {};
  let consentState = null; // null = not yet decided by the user
  const listeners = [];

  // Races a promise against a timeout so a hanging/slow window.storage
  // call can never block the banner or its buttons from working.
  function withTimeout(promise, ms, fallback) {
    return new Promise((resolve) => {
      let settled = false;
      const timer = setTimeout(() => { if (!settled) { settled = true; resolve(fallback); } }, ms);
      promise.then(
        (val) => { if (!settled) { settled = true; clearTimeout(timer); resolve(val); } },
        () => { if (!settled) { settled = true; clearTimeout(timer); resolve(fallback); } }
      );
    });
  }

  const _memoryStorage = {}; // last-resort, session-only fallback

  async function storageGet(key) {
    if (typeof window.storage !== "undefined") {
      try {
        const res = await withTimeout(window.storage.get(key, false), 1200, null);
        if (res && res.value !== undefined) return res.value;
      } catch (e) { /* key doesn't exist yet, or storage unavailable this session */ }
      return (key in _memoryStorage) ? _memoryStorage[key] : null;
    }
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  async function storageSet(key, value) {
    if (typeof window.storage !== "undefined") {
      try { await withTimeout(window.storage.set(key, value, false), 1200, null); } catch (e) { /* ignore */ }
      _memoryStorage[key] = value;
      return true;
    }
    try { localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }

  function hasFunctionalConsent() { return !!(consentState && consentState.functional); }
  // See file header: this only governs ad PERSONALISATION, not whether ads show.
  function hasAdvertisingConsent() { return !!(consentState && consentState.advertising); }
  function onConsentChange(fn) { listeners.push(fn); }
  function notify() { listeners.forEach((fn) => { try { fn(consentState); } catch (e) { /* ignore */ } }); }

  async function loadConsent() {
    try {
      const raw = await storageGet("oasc-consent");
      if (raw) consentState = JSON.parse(raw);
    } catch (e) { consentState = null; }
  }

  async function persistConsent(next) {
    consentState = next;
    try { await storageSet("oasc-consent", JSON.stringify(next)); } catch (e) { /* ignore */ }
    notify();
  }

  function showBanner(show) {
    const el = document.getElementById("cookieBanner");
    if (el) el.classList.toggle("visible", show);
  }
  function showModal(show) {
    const el = document.getElementById("cookieModalOverlay");
    if (el) el.classList.toggle("visible", show);
    if (show) {
      const f = document.getElementById("toggleFunctional");
      const a = document.getElementById("toggleAdvertising");
      if (f) f.checked = hasFunctionalConsent();
      if (a) a.checked = hasAdvertisingConsent();
    }
  }

  // Only attaches a handler if the element actually exists, so one
  // missing/renamed element can never stop the rest from being wired up.
  function on(id, evt, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener(evt, fn);
  }

  function wireButtons() {
    on("cookieAcceptBtn", "click", async () => {
      await persistConsent({ functional: true, advertising: true, ts: Date.now() });
      showBanner(false);
    });
    on("cookieRejectBtn", "click", async () => {
      // Opts out of functional storage + ad personalisation only —
      // does not stop ads from showing once AdSense is enabled.
      await persistConsent({ functional: false, advertising: false, ts: Date.now() });
      showBanner(false);
    });
    on("cookieManageBtn", "click", () => showModal(true));
    on("cookieSettingsLink", "click", () => showModal(true));
    on("cookieModalClose", "click", () => showModal(false));
    on("cookieModalOverlay", "click", (e) => { if (e.target.id === "cookieModalOverlay") showModal(false); });
    on("cookieModalSave", "click", async () => {
      const fEl = document.getElementById("toggleFunctional");
      const aEl = document.getElementById("toggleAdvertising");
      const functional = fEl ? fEl.checked : false;
      const advertising = aEl ? aEl.checked : false;
      await persistConsent({ functional, advertising, ts: Date.now() });
      showModal(false);
      showBanner(false);
    });
  }

  async function initCookieConsent() {
    // Buttons are wired immediately and unconditionally — this must never
    // wait on the storage check below, or the banner becomes unusable
    // whenever storage is slow (as seen on some desktop sessions).
    wireButtons();

    // Hard safety net: guarantee the banner shows within 1.5s no matter
    // what happens below.
    const safetyNet = setTimeout(() => { if (consentState === null) showBanner(true); }, 1500);

    try {
      await loadConsent(); // time-boxed at 1.2s inside storageGet — never hangs
    } catch (e) { consentState = null; }
    clearTimeout(safetyNet);

    showBanner(consentState === null);
    notify();

    return consentState;
  }

  window.OASC.storageGet = storageGet;
  window.OASC.storageSet = storageSet;
  window.OASC.hasFunctionalConsent = hasFunctionalConsent;
  window.OASC.hasAdvertisingConsent = hasAdvertisingConsent;
  window.OASC.onConsentChange = onConsentChange;
  window.OASC.initCookieConsent = initCookieConsent;
})();
