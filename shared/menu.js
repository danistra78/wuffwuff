// Elternmenü: <dialog> mit Text (Deutsch); kennt keine Spiel-Einstellungen, die App liefert die Zeilen
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e[k] = v;
  e.append(...kids);
  return e;
};

// rows: { type: 'toggle', label, checked, onChange(checked) } | { type: 'button', label, onClick, close? }
//     | { type: 'select', label, value, options: [[value, text]], onChange(value) }
//     | { type: 'reset', onConfirm } | { type: 'text', label }
export function openMenu({ version, rows }) {
  const dlg = el('dialog', { className: 'menu' });
  dlg.setAttribute('aria-label', 'Elternmenü');
  const body = el('div', { className: 'menu-body' });
  dlg.append(body);

  const close = () => { dlg.close(); };
  const btn = (label, fn, cls = '') => {
    const b = el('button', { type: 'button', className: `menu-btn ${cls}`.trim() }, label);
    b.addEventListener('click', fn);
    return b;
  };
  const build = (r) => {
    if (r.type === 'toggle') {
      const cb = el('input', { type: 'checkbox', checked: !!r.checked });
      // Safari 17.4+ zeigt einen iOS-Schalter, andere Browser die Checkbox
      cb.setAttribute('switch', '');
      cb.addEventListener('change', () => r.onChange(cb.checked));
      return [el('label', { className: 'menu-row' }, el('span', {}, r.label), cb)];
    }
    if (r.type === 'select') {
      const sel = el('select', {}, ...r.options.map(([value, text]) => el('option', { value, selected: value === r.value }, text)));
      sel.addEventListener('change', () => r.onChange(sel.value));
      return [el('label', { className: 'menu-row' }, el('span', {}, r.label), sel)];
    }
    if (r.type === 'button') return [btn(r.label, () => { r.onClick(); if (r.close) close(); })];
    if (r.type === 'reset') {
      const confirmBox = el('div', { className: 'menu-confirm', hidden: true },
        el('p', {}, 'Wirklich alles zurücksetzen?'),
        btn('Ja, zurücksetzen', () => { r.onConfirm(); close(); }, 'danger'),
        btn('Abbrechen', () => { confirmBox.hidden = true; }));
      return [btn('Fortschritt zurücksetzen', () => { confirmBox.hidden = false; }), confirmBox];
    }
    return [el('p', { className: 'menu-count' }, r.label)];
  };

  body.append(
    ...rows.flatMap(build),
    el('p', { className: 'menu-count' }, `Version ${version}`),
    btn('Schliessen', close),
  );

  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}
