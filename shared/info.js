// ℹ️-Dialog für alle Spiele: Texte (de/en/zh) kommen vom Spiel

const SOURCE = 'https://github.com/danistra78/wuffwuff';

// Erste Sprache aus der Browserliste, die es gibt (de, zh); sonst Englisch
export function defaultLang(languages = (typeof navigator !== 'undefined' && (navigator.languages || [navigator.language])) || []) {
  const hit = languages.find((l) => /^(de|zh)\b/i.test(l || ''));
  return hit ? hit.slice(0, 2).toLowerCase() : 'en';
}

// Knopf-Symbol aus shared/icons.svg (externes <use>, relativ zur Seite)
const ICONS = '../shared/icons.svg#';
export function icon(name) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'ico');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(NS, 'use');
  use.setAttribute('href', ICONS + 'i-' + name);
  svg.append(use);
  return svg;
}

const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  Object.assign(e, props);
  e.append(...kids);
  return e;
};

export function openInfo({ texts, lang = defaultLang() }) {
  const dlg = el('dialog', { className: 'menu info' });
  dlg.setAttribute('aria-labelledby', 'info-title');
  const body = el('div', { className: 'menu-body info-body' });
  dlg.append(body);
  // Antippen ausserhalb schliesst; Drücken und Loslassen müssen beide ausserhalb liegen,
  // sonst schliesst ein Markieren von Text, das auf dem Hintergrund endet
  const outside = (e) => {
    const r = dlg.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let downOutside = false;
  dlg.addEventListener('pointerdown', (e) => { downOutside = outside(e); });
  dlg.addEventListener('pointerup', (e) => { if (downOutside && outside(e)) dlg.close(); downOutside = false; });

  const button = (cls, label, fn) => {
    const b = el('button', { type: 'button', className: cls }, label);
    b.addEventListener('click', fn);
    return b;
  };

  const render = (l, fromSwitch = false) => {
    const t = texts[l];
    dlg.lang = l;
    // kurze Beschriftung, damit drei Sprachen und ❌ auch auf schmalen Handys in eine Zeile passen
    const langBtn = (code, label, name) => {
      const b = button('menu-btn lang' + (code === l ? ' on' : ''), label, () => render(code, true));
      b.setAttribute('aria-pressed', String(code === l));
      b.setAttribute('aria-label', name);
      b.lang = code;
      return b;
    };
    // ❌ oben immer sichtbar, damit auch ein Kind ohne Lesen und Scrollen hinausfindet
    const x = button('btn info-x', icon('no'), () => dlg.close());
    x.setAttribute('aria-label', t.close);
    body.replaceChildren(
      el('div', { className: 'info-lang' }, langBtn('de', 'DE', 'Deutsch'), langBtn('en', 'EN', 'English'), langBtn('zh', '中文', '中文'), x),
      el('h2', { className: 'info-title', id: 'info-title' }, `🐶 ${t.title}`),
      el('p', { className: 'info-sub' }, t.subtitle),
      ...t.sections.flatMap((s) => [
        el('h3', {}, s.h),
        el('ul', {}, ...s.items.map((i) => el('li', {}, i))),
      ]),
      el('p', { className: 'info-foot' }, `${t.footer} · `, el('a', { href: SOURCE, target: '_blank', rel: 'noopener' }, t.source)),
      button('menu-btn', t.close, () => dlg.close()),
    );
    body.scrollTop = 0;
    if (fromSwitch) body.querySelector('.lang.on')?.focus();
  };

  render(lang);
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}
