export function uid(prefix) {
  return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

export function today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

export function nowStamp() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return today() + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}

export function daysBetween(dateStr, fromStr) {
  if (!dateStr) return null;
  const to = new Date(dateStr + 'T00:00:00');
  const from = new Date((fromStr || today()) + 'T00:00:00');
  return Math.round((to - from) / 86400000);
}

export function consecutiveDays(dateStrings, reference) {
  const set = new Set(dateStrings || []);
  const ref = reference ? new Date(reference + 'T00:00:00') : new Date(today() + 'T00:00:00');
  const shift = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  let cursor = set.has(shift(ref, 0)) ? shift(ref, 0) : shift(ref, -1);
  if (!set.has(cursor)) return 0;
  let count = 0;
  while (set.has(cursor)) { count++; cursor = shift(cursor, -1); }
  return count;
}

export function money(n) {
  const value = Number(n) || 0;
  return '¥' + value.toLocaleString('zh-CN');
}

export function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function confirmDialog(message) {
  return new Promise(resolve => {
    const root = document.getElementById('modal-root');
    root.innerHTML = '<div class="modal-backdrop"><div class="modal"><h3>请确认</h3><p>' + escapeHtml(message) + '</p><div class="modal-actions"><button class="btn" data-act="cancel">取消</button><button class="btn danger" data-act="ok">确定</button></div></div></div>';
    const done = v => { root.innerHTML = ''; resolve(v); };
    root.querySelector('[data-act="cancel"]').onclick = () => done(false);
    root.querySelector('[data-act="ok"]').onclick = () => done(true);
  });
}
