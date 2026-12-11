// Titel, Anleitung und Hinweise (Deutsch/Englisch/Chinesisch) für den ℹ️-Dialog
import { APP_VERSION } from './version.js';

const SOURCE = 'https://github.com/danistra78/wuffwuff';

export const TEXTS = {
  de: {
    title: 'WuffWuff',
    subtitle: 'Logikrätsel mit Hunden',
    close: 'Schliessen',
    sections: [
      {
        h: 'So wird gespielt',
        items: [
          'Ziel: In jeder Zeile, jeder Spalte und jedem Farbbereich sitzt genau ein 🐶.',
          'Zwei Doggys berühren sich nie, auch nicht schräg an der Ecke.',
          'Antippen: leer → 🐾 (hier ist sicher kein Doggy) → 🐶 → leer.',
          'Mit dem Finger über mehrere leere Felder wischen setzt dort überall 🐾.',
          '↩️ nimmt den letzten Zug zurück, ↪️ holt ihn wieder. 🧹 leert das ganze Brett (↩️ holt alles zurück). 💡 zeigt einen Fehler an oder lässt den nächsten logischen Schritt kurz blinken und setzt ihn dann selbst.',
          'Verstösst ein Doggy gegen eine Regel, wackelt er und knurrt.',
          'Gelöst: Die Doggys freuen sich, ▶️ startet das nächste Rätsel. Das Gitter wächst nach und nach von 4×4 bis 12×12.',
          'Jeder Farbbereich hat zusätzlich ein eigenes Muster, damit man ihn auch bei Farbsehschwäche erkennt.',
        ],
      },
      {
        h: 'Für Eltern',
        items: [
          '🏠 im Spiel: zurück zum Start. ⚙️ am Start oder 🏠 im Spiel 1 Sekunde halten: Elternmenü (Ton; automatische Pfoten: Felder, die ein Doggy ausschliesst, bekommen selbst 🐾, das macht es leichter; Übung wiederholen (danach geht es beim bisherigen Rätsel weiter); eine Grösse zurück: zum Anfang der vorherigen Gittergrösse; grösste Grösse: weiter geht es nicht, stattdessen immer neue Rätsel dieser Grösse; Fortschritt zurücksetzen). Das Elternmenü ist auf Deutsch.',
          '🔄 auf dem Startbildschirm: ganz von vorne beginnen (mit Rückfrage).',
          'Installieren: Seite in Safari öffnen, Teilen → «Zum Home-Bildschirm». Danach läuft das Spiel im Vollbild und auch offline.',
          'Das Spiel hat keine Zeitbegrenzung; wann Pause ist, bestimmen Sie.',
        ],
      },
      {
        h: 'Hinweise',
        items: [
          'Privates, kostenloses Hobbyprojekt: keine Werbung, keine Käufe, kein Konto.',
          'Freie Software unter der GNU GPL 3.0: weiterverwenden und verändern erlaubt; veränderte Versionen nur unter derselben Lizenz mit offenem Quellcode.',
          'Der Spielstand liegt nur auf diesem Gerät; wer die Browserdaten löscht, setzt ihn zurück.',
          'Anonyme Zählung: Die App meldet, wenn sie zum ersten Mal oder erneut gestartet wird und wenn ein Abschnitt geschafft ist. Gespeichert werden nur Datum und Ereignis, keine IP-Adresse, kein Cookie, nichts, was ein Gerät oder Kind erkennbar macht.',
          'Beim Abrufen der Seite und ihrer Updates verarbeitet der Hosting-Dienst (1aHosting) technisch nötige Zugriffsdaten (z.B. die IP-Adresse).',
          'Ohne Gewähr: keine Garantie für Fehlerfreiheit oder Verfügbarkeit, Nutzung auf eigene Verantwortung.',
          'Das Spielprinzip folgt dem bekannten Rätseltyp «Star Battle»; keine Verbindung zu dessen Urhebern oder Verlagen.',
        ],
      },
    ],
    footer: `Version ${APP_VERSION}`,
    source: 'Quellcode auf GitHub (GPL 3.0)',
  },
  en: {
    title: 'WuffWuff',
    subtitle: 'A logic puzzle with dogs',
    close: 'Close',
    sections: [
      {
        h: 'How to play',
        items: [
          'Goal: every row, every column and every colour region holds exactly one 🐶.',
          'Two doggies never touch, not even diagonally at a corner.',
          'Tap a square: empty → 🐾 (definitely no doggy here) → 🐶 → empty.',
          'Swipe across several empty squares to put 🐾 on all of them.',
          '↩️ undoes the last move, ↪️ redoes it. 🧹 clears the whole board (↩️ brings it all back). 💡 points out a mistake, or briefly highlights the next logical step and then makes it for you.',
          'A doggy that breaks a rule wiggles and growls.',
          'Solved: the doggies celebrate and ▶️ starts the next puzzle. The grid grows step by step from 4×4 to 12×12.',
          'Every colour region also has its own pattern, so regions can still be told apart with red-green colour vision deficiency.',
        ],
      },
      {
        h: 'For parents',
        items: [
          '🏠 during a game: back to the start screen. Hold ⚙️ on the start screen or 🏠 during a game for 1 second: parent menu (sound; automatic paws: squares a doggy rules out get 🐾 automatically, which makes it easier; repeat the tutorial (afterwards you continue where you left off); one size back: to the start of the previous grid size; largest size: progress stops there and keeps giving new puzzles of that size; reset progress). The parent menu is in German.',
          '🔄 on the start screen: start over from the very beginning (asks first).',
          'Install: open the page in Safari, Share → “Add to Home Screen”. The game then runs full screen and offline.',
          'The game has no time limit; you decide when to take a break.',
        ],
      },
      {
        h: 'Disclaimer',
        items: [
          'Private, free hobby project: no ads, no purchases, no account.',
          'Free software under the GNU GPL 3.0: reuse and modification allowed; modified versions only under the same licence, with the source code.',
          'Progress is stored on this device only; clearing the browser data resets it.',
          'Anonymous counting: the app reports when it is started for the first time or again and when a section is completed. Only the date and the event are stored: no IP address, no cookie, nothing that identifies a device or child.',
          'When the page and its updates are fetched, the hosting service (1aHosting) processes technically necessary access data (such as the IP address).',
          'Provided “as is”, without any warranty of correctness or availability; use at your own risk.',
          'The game follows the well-known puzzle type “Star Battle”; it is not affiliated with its creators or publishers.',
        ],
      },
    ],
    footer: `Version ${APP_VERSION}`,
    source: 'Source code on GitHub (GPL 3.0)',
  },
  zh: {
    title: '汪汪 WuffWuff',
    subtitle: '小狗逻辑谜题',
    close: '关闭',
    sections: [
      {
        h: '玩法',
        items: [
          '目标：每一行、每一列和每个颜色区域里都正好有一只 🐶。',
          '两只小狗不能相邻，斜对角也不行。',
          '点一下格子：空 → 🐾（这里肯定没有小狗）→ 🐶 → 空。',
          '手指划过几个空格，就会在这些格子里都放上 🐾。',
          '↩️ 撤销上一步，↪️ 恢复。🧹 清空整个棋盘（↩️ 可以全部恢复）。💡 指出错误，或者让下一个逻辑步骤闪一下，然后自动完成。',
          '违反规则的小狗会摇晃并低声吼叫。',
          '解开后小狗们会欢呼，▶️ 开始下一题。棋盘会从 4×4 逐步变大到 12×12。',
          '每个颜色区域还有自己的图案，色弱的人也能分清。',
        ],
      },
      {
        h: '给家长',
        items: [
          '游戏中按 🏠：回到开始画面。在开始画面按住 ⚙️ 或在游戏中按住 🏠 1 秒：家长菜单（声音；自动爪印：被小狗排除的格子自动放上 🐾，会更简单；重做练习（之后回到原来的进度）；退回一个尺寸：回到上一个棋盘尺寸的开头；最大尺寸：不再升级，一直出这个尺寸的新谜题；重置进度）。家长菜单只有德语。',
          '开始画面上的 🔄：从头开始（会先确认）。',
          '安装：在 Safari 中打开页面，点“分享”→“添加到主屏幕”。之后游戏可以全屏和离线运行。',
          '游戏没有时间限制，什么时候休息由您决定。',
        ],
      },
      {
        h: '说明',
        items: [
          '私人免费业余项目：没有广告，没有购买，不需要账号。',
          '基于 GNU GPL 3.0 的自由软件：允许使用和修改；修改后的版本只能以相同许可证并公开源代码发布。',
          '游戏进度只保存在这台设备上；清除浏览器数据会将其重置。',
          '匿名计数：应用会在首次或再次启动以及完成一个阶段时发出通知。只保存日期和事件，不保存 IP 地址，不使用 Cookie，无法识别任何设备或儿童。',
          '加载页面及其更新时，托管服务（1aHosting）会处理技术上必要的访问数据（例如 IP 地址）。',
          '不提供任何保证：不保证没有错误或随时可用，使用风险自负。',
          '游戏规则来自著名的谜题类型“Star Battle”（星战谜题），与其作者或出版商没有关系。',
        ],
      },
    ],
    footer: `版本 ${APP_VERSION}`,
    source: 'GitHub 上的源代码（GPL 3.0）',
  },
};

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

export function openInfo(lang = defaultLang()) {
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
    const t = TEXTS[l];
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
