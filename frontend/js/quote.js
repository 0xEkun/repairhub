// Fills the Quote Details page with real data when the backend is available.
// The page's built-in content always stays as the fallback, so nothing here
// can blank or block the preview: every step is guarded.
(function () {
  'use strict';

  try { start(); } catch (e) { console.warn('[quote-data] skipped:', e); }

  function start() {
    var api = window.RepairHubAPI;
    if (!api || !api.config.USE_BACKEND) return;                 // backend switched off: keep preview
    var id = new URLSearchParams(location.search).get('quote');
    if (!id) return;                                             // no ?quote=ID: keep preview

    api.getQuote(id).then(function (res) {
      if (!res.ok) { console.info('[quote-data] backend unavailable, showing preview:', res.error); return; }
      var quote = normalize(res.data);
      if (!quote) { console.info('[quote-data] unexpected response shape, showing preview'); return; }
      render(quote);
    }).catch(function (e) { console.warn('[quote-data] failed, showing preview:', e); });
  }

  // The ONLY place that knows backend field names. These are guesses until the
  // endpoint document confirms them. Returns null when the data isn't usable.
  function normalize(raw) {
    var r = raw && (raw.quote || raw);
    if (!r) return null;
    var tech = r.technician || r.provider || {};
    var items = r.items || r.lineItems || r.lines || [];
    var lines = [];
    for (var i = 0; i < items.length; i++) {
      var label = items[i].label || items[i].name || items[i].description;
      var amount = Number(items[i].amount != null ? items[i].amount : items[i].price);
      if (label && isFinite(amount)) lines.push({ label: String(label), amount: amount });
    }
    var name = tech.fullName || tech.name || r.technicianName;
    if (!name || !lines.length) return null;

    var sum = lines.reduce(function (s, l) { return s + l.amount; }, 0);
    var total = Number(r.total != null ? r.total : r.totalAmount);
    var warranty = r.warranty || {};
    return {
      name: String(name),
      verified: tech.verified != null ? tech.verified : tech.isVerified,
      jobs: tech.completedJobs != null ? tech.completedJobs : tech.jobsCompleted,
      days: r.estimatedDays != null ? r.estimatedDays : (r.durationDays != null ? r.durationDays : r.readyInDays),
      warrantyDays: r.warrantyDays != null ? r.warrantyDays : warranty.days,
      warrantyNote: r.warrantyNote || warranty.terms,
      lines: lines,
      total: isFinite(total) ? total : sum,
    };
  }
var naira = function (n) { return '\u20A6' + Number(n).toLocaleString('en-NG'); };
  var all = function (name) { return document.querySelectorAll('[data-bind="' + name + '"]'); };

  // Replaces only the text, so icons and styling stay in place.
  function setText(name, text) {
    all(name).forEach(function (el) {
      var node = el.lastChild;
      while (node && !(node.nodeType === 3 && node.textContent.trim())) node = node.previousSibling;
      if (node) node.textContent = text; else el.textContent = text;
    });
  }

  function render(q) {
    step(function () { setText('name', q.name); });
    step(function () { if (q.verified === false) all('verified').forEach(function (el) { el.hidden = true; }); });
    step(function () { setText('total', naira(q.total)); });
    step(function () { if (q.jobs != null) setText('jobs', q.jobs + ' completed jobs'); });
    step(function () { if (q.days != null) setText('duration', 'Ready in ' + q.days + ' days'); });
    step(function () {
      if (q.warrantyDays == null) return;
      setText('warranty-short', q.warrantyDays + '-day warranty');
      setText('warranty-days', q.warrantyDays + ' days');
    });
    step(function () { if (q.warrantyNote) setText('warranty-note', q.warrantyNote); });

    step(function () {   // short list on the provider card
      all('summary').forEach(function (ul) {
        ul.replaceChildren.apply(ul, q.lines.map(function (l) {
          var li = document.createElement('li');
          li.textContent = '\u00B7 ' + l.label + ' ' + naira(l.amount);
          return li;
        }));
      });
    });
    step(function () {   // itemised rows
      all('lines').forEach(function (dl) {
        dl.replaceChildren.apply(dl, q.lines.map(function (l) {
          var row = document.createElement('div'); row.className = 'flex justify-between';
          var dt = document.createElement('dt'); dt.className = 'font-medium'; dt.textContent = l.label;
          var dd = document.createElement('dd'); dd.textContent = naira(l.amount);
          row.append(dt, dd);
          return row;
        }));
      });
    });
  }

  function step(fn) { try { fn(); } catch (e) { console.warn('[quote-data] step skipped:', e); } }
})();


// Quote Details (preview): opens and closes the dialogs. N


