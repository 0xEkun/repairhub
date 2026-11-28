// Shared API helper for ALL pages (one file).
// Safe by design: it never throws, never redirects and never touches the page,
// so a missing or broken backend can't stop a page from previewing.
(function () {
  'use strict';

  var config = {
    USE_BACKEND: false, // flip to true when the backend is running
    BASE_URL: 'http://localhost:5000/api/v1', // from the backend README
    TIMEOUT_MS: 5000,
    // UNCONFIRMED: the README says quotes are not built yet, and lists the field
    // definitions in RepairHub_API_Endpoints_v2.docx. Fix these paths once confirmed.
    ENDPOINTS: {
      quote: function (id) { return '/quotes/' + encodeURIComponent(id); },
    },
  };

  // Always resolves to { ok: true, data } or { ok: false, error }.
  async function get(path) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, config.TIMEOUT_MS);
    try {
      var headers = { 'Content-Type': 'application/json' };
      var token = null;
      try { token = localStorage.getItem('accessToken'); } catch (e) { /* storage blocked */ }
      if (token) headers.Authorization = 'Bearer ' + token;

      var res = await fetch(config.BASE_URL + path, { headers: headers, signal: controller.signal });
      var json = await res.json().catch(function () { return null; });
      if (!res.ok || !json || json.success === false) {
        // Backend shape: { success:false, error:{ code, message } }. 401 is NOT redirected here.
        return { ok: false, error: (json && json.error) || { code: 'HTTP_' + res.status } };
      }
      return { ok: true, data: json.data }; // backend shape: { success:true, data }
    } catch (e) {
      return { ok: false, error: { code: e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK', message: String(e.message || e) } };
    } finally {
      clearTimeout(timer);
    }
  }

  window.RepairHubAPI = {
    config: config,
    getQuote: function (id) { return get(config.ENDPOINTS.quote(id)); },
  };
})();

