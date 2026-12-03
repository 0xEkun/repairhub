

// Shared helpers: price format, query string, HTML escaping, toasts.
const formatNaira = (n) => '₦' + Number(n).toLocaleString('en-NG');
const getParam = (k) => new URLSearchParams(location.search).get(k);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.setAttribute('role', 'status');
  el.className = 'fixed left-1/2 top-4 z-[60] -translate-x-1/2 rounded-full px-4 py-2 text-sm text-white shadow-lg ' +
    (type === 'error' ? 'bg-red-600' : 'bg-slate-800');
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);}