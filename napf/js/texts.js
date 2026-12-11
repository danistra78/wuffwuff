// Titel, Anleitung und Hinweise (Deutsch/Englisch/Chinesisch) für den ℹ️-Dialog
import { APP_VERSION } from './version.js';

export const TEXTS = {
  de: {
    title: 'Napf',
    subtitle: 'Hunde zum Napf führen',
    close: 'Schliessen',
    sections: [
      {
        h: 'So wird gespielt',
        items: [
          'Ziel: Jeder 🐶 findet seinen 🥣 in derselben Farbe und demselben Muster.',
          'Mit dem Finger beim 🐶 anfangen und Feld für Feld zum 🥣 wischen. Der Weg geht nur nach oben, unten, links oder rechts, nie schräg.',
          'Wege kreuzen sich nie. Wischt man in einen anderen Weg hinein, wird dieser an der Stelle gekürzt. Fremde Hunde und Näpfe sind im Weg.',
          'Je nach Einstellung müssen am Ende auch alle leeren Felder belegt sein.',
          '↩️ nimmt den letzten Zug zurück, ↪️ holt ihn wieder. 🧹 leert das ganze Brett (↩️ holt alles zurück). 💡 lässt die Felder des nächsten Schritts kurz blinken und zeichnet ihn dann selbst, oder kürzt einen falschen Weg.',
          'Gelöst: Die Hunde freuen sich, ▶️ startet das nächste Rätsel. Das Brett wächst nach und nach von 4×4 bis 9×9.',
          'Jedes Paar hat zusätzlich ein eigenes Muster, damit man es auch bei Farbsehschwäche erkennt.',
        ],
      },
      {
        h: 'Für Eltern',
        items: [
          '🏠 im Spiel: zurück zum Start. ⚙️ am Start oder 🏠 im Spiel 1 Sekunde halten: Elternmenü (Ton; alle Felder füllen: das Rätsel gilt erst als gelöst, wenn kein Feld leer bleibt; Übung wiederholen (danach geht es beim bisherigen Rätsel weiter); eine Grösse zurück: zum Anfang der vorherigen Brettgrösse; grösste Grösse: weiter geht es nicht, stattdessen immer neue Rätsel dieser Grösse; Fortschritt zurücksetzen). Das Elternmenü ist auf Deutsch.',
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
          'Das Spielprinzip folgt dem bekannten Rätseltyp «Flow» (Verbindungsrätsel); keine Verbindung zu dessen Urhebern oder Verlagen.',
        ],
      },
    ],
    footer: `Version ${APP_VERSION}`,
    source: 'Quellcode auf GitHub (GPL 3.0)',
  },
  en: {
    title: 'Napf',
    subtitle: 'Lead the dogs to their bowls',
    close: 'Close',
    sections: [
      {
        h: 'How to play',
        items: [
          'Goal: every 🐶 finds its 🥣 of the same colour and pattern.',
          'Start at the 🐶 and swipe square by square to the 🥣. A path only goes up, down, left or right, never diagonally.',
          'Paths never cross. If you swipe into another path, that path is shortened at that point. Other dogs and bowls are in the way.',
          'Depending on the setting, all empty squares must also be filled at the end.',
          '↩️ undoes the last move, ↪️ redoes it. 🧹 clears the whole board (↩️ brings it all back). 💡 briefly highlights the squares of the next step and then draws it for you, or shortens a wrong path.',
          'Solved: the dogs celebrate and ▶️ starts the next puzzle. The board grows step by step from 4×4 to 9×9.',
          'Every pair also has its own pattern, so pairs can still be told apart with red-green colour vision deficiency.',
        ],
      },
      {
        h: 'For parents',
        items: [
          '🏠 during a game: back to the start screen. Hold ⚙️ on the start screen or 🏠 during a game for 1 second: parent menu (sound; fill all squares: a puzzle only counts as solved when no square stays empty; repeat the tutorial (afterwards you continue where you left off); one size back: to the start of the previous board size; largest size: progress stops there and keeps giving new puzzles of that size; reset progress). The parent menu is in German.',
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
          'The game follows the well-known “Flow” type of connection puzzle; it is not affiliated with its creators or publishers.',
        ],
      },
    ],
    footer: `Version ${APP_VERSION}`,
    source: 'Source code on GitHub (GPL 3.0)',
  },
  zh: {
    title: 'Napf 小狗找碗',
    subtitle: '带小狗找到它的碗',
    close: '关闭',
    sections: [
      {
        h: '玩法',
        items: [
          '目标：每只 🐶 都要找到颜色和图案相同的 🥣。',
          '手指从 🐶 开始，一格一格划到 🥣。路线只能向上、向下、向左、向右，不能斜着走。',
          '路线不能交叉。划进别的路线时，那条路线会在这一格被缩短。别的小狗和碗会挡路。',
          '根据设置，最后可能还要把所有空格都填满。',
          '↩️ 撤销上一步，↪️ 恢复。🧹 清空整个棋盘（↩️ 可以全部恢复）。💡 让下一步的格子闪一下，然后自动画出来，或者缩短画错的路线。',
          '解开后小狗们会欢呼，▶️ 开始下一题。棋盘会从 4×4 逐步变大到 9×9。',
          '每一对还有自己的图案，色弱的人也能分清。',
        ],
      },
      {
        h: '给家长',
        items: [
          '游戏中按 🏠：回到开始画面。在开始画面按住 ⚙️ 或在游戏中按住 🏠 1 秒：家长菜单（声音；填满所有格子：只有没有空格时才算解开；重做练习（之后回到原来的进度）；退回一个尺寸：回到上一个棋盘尺寸的开头；最大尺寸：不再升级，一直出这个尺寸的新谜题；重置进度）。家长菜单只有德语。',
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
          '游戏规则来自常见的“连线”（Flow）类谜题，与其作者或出版商没有关系。',
        ],
      },
    ],
    footer: `版本 ${APP_VERSION}`,
    source: 'GitHub 上的源代码（GPL 3.0）',
  },
};
