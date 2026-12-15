function legacyCopy(text, host) {
  const prev = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  (host || document.body).append(field);
  field.select();
  try { return document.execCommand('copy'); }
  finally { field.remove(); prev?.focus?.({ preventScroll: true }); }
}
const copyTimers = new WeakMap();
let lastCopyMsg = '';
function reportCopy(button, ok, okMsg = 'Copied') {
  const wrap = button.closest('.copy-wrap');
  const status = wrap?.querySelector('[role="status"]');
  let msg = ok ? okMsg : 'Copy failed';
  if (msg === lastCopyMsg) msg += '\u00A0';
  lastCopyMsg = msg;
  if (status) {
    clearTimeout(copyTimers.get(button));
    status.textContent = msg;
    button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    copyTimers.set(button, setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      status.textContent = '';
    }, 2200));
  }
  window.toast?.(ok ? okMsg : 'Copy the value shown above.');
}
document.addEventListener('click', async event => {
  const print = event.target.closest('[data-print-page]');
  if (print) window.print();
  const copy = event.target.closest('[data-copy-code], [data-copy-target]');
  if (copy) {
    const target = copy.dataset.copyTarget ? document.getElementById(copy.dataset.copyTarget) : null;
    const text = target ? (target.matches('input, textarea') ? target.value : target.innerText.trim()) : copy.dataset.copyCode;
    if (!text) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no-clipboard');
      await navigator.clipboard.writeText(text);
      reportCopy(copy, true, copy.dataset.copyLabel || 'Copied');
    } catch {
      reportCopy(copy, legacyCopy(text, copy.closest('dialog')), copy.dataset.copyLabel || 'Copied');
    }
  }
});
document.addEventListener('submit', event => {
  if (event.target.matches('[data-store-search]')) event.preventDefault();
  const message = event.target.dataset.confirm;
  if (message && !window.confirm(message)) event.preventDefault();
}, true);
