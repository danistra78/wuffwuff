// Titel, Anleitung und Hinweise (Deutsch/Englisch/Chinesisch) für den ℹ️-Dialog
import { APP_VERSION } from './version.js';

export const TEXTS = {
  de: {
    title: 'Ball',
    subtitle: 'Spiegel drehen, damit jeder Doggy seinen Ball fängt',
    close: 'Schliessen',
    sections: [
      {
        h: 'So wird gespielt',
        items: [
          'Ziel: Jeder 🐶 fängt den 🎾 in seiner Farbe und seinem Muster. Die Bälle werden vom Rand des Bretts geworfen.',
          'Ein Ball fliegt geradeaus. Trifft er einen Spiegel (ein dunkles, schräges Brettchen), biegt er im rechten Winkel ab. Büsche halten ihn auf.',
          'Tippen auf einen Spiegel kippt ihn von / nach \\ und zurück. Andere Felder reagieren nicht.',
          '▶️ wirft alle Bälle nacheinander. Danach bleibt der Weg jedes Balls blass sichtbar, bis ein Spiegel gekippt wird. Werfen ist so oft erlaubt, wie man will. Tippen aufs Brett während des Flugs spult vor.',
          '↩️ nimmt das letzte Kippen zurück, ↪️ holt es wieder. 🧹 stellt alle Spiegel wie am Anfang (↩️ holt alles zurück). 💡 lässt den nächsten Spiegel blinken, zeigt den Weg blass und kippt ihn dann selbst; stimmt schon alles, blinkt ▶️.',
          'Gelöst: Fangen alle Doggys im selben Wurf ihren Ball, freuen sie sich und ▶️ startet das nächste Rätsel. Das Brett wächst nach und nach von 4×4 bis 9×9, ab 6×6 mit mehreren Bällen.',
          'Jedes Paar hat zusätzlich ein eigenes Muster und eine eigene Strichart für den Weg, damit man es auch bei Farbsehschwäche erkennt.',
        ],
      },
      {
        h: 'Für Eltern',
        items: [
          '🏠 im Spiel: zurück zum Start. ⚙️ am Start oder 🏠 im Spiel 1 Sekunde halten: Elternmenü (Ton; Übung wiederholen (danach geht es beim bisherigen Rätsel weiter); eine Grösse zurück: zum Anfang der vorherigen Brettgrösse; grösste Grösse: weiter geht es nicht, stattdessen immer neue Rätsel dieser Grösse; Fortschritt zurücksetzen). Das Elternmenü ist auf Deutsch.',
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
          'Das Spielprinzip ist ein allgemein bekanntes Spiegelrätsel; Grafik, Name und Rätsel sind eigene Arbeit.',
        ],
      },
    ],
    footer: `Version ${APP_VERSION}`,
    source: 'Quellcode auf GitHub (GPL 3.0)',
  },
  en: {
    title: 'Ball',
    subtitle: 'Turn the mirrors so every doggy catches its ball',
    close: 'Close',
    sections: [
      {
        h: 'How to play',
        items: [
          'Goal: every 🐶 catches the 🎾 of its own colour and pattern. The balls are thrown from the edge of the board.',
          'A ball flies straight ahead. When it hits a mirror (a dark, slanted plank), it turns at a right angle. Bushes stop it.',
          'Tap a mirror to tilt it from / to \\ and back. Other squares do nothing.',
          '▶️ throws all balls one after another. Afterwards the path of every ball stays faintly visible until a mirror is tilted. You may throw as often as you like. Tapping the board during a throw fast-forwards it.',
          '↩️ undoes the last tilt, ↪️ redoes it. 🧹 puts all mirrors back to the start (↩️ brings it all back). 💡 makes the next mirror blink, shows the path faintly and then tilts it for you; if everything is already right, ▶️ blinks.',
          'Solved: when all doggies catch their ball in the same throw, they celebrate and ▶️ starts the next puzzle. The board grows step by step from 4×4 to 9×9, with several balls from 6×6.',
          'Every pair also has its own pattern and its own line style for the path, so pairs can still be told apart with red-green colour vision deficiency.',
        ],
      },
      {
        h: 'For parents',
        items: [
          '🏠 during a game: back to the start screen. Hold ⚙️ on the start screen or 🏠 during a game for 1 second: parent menu (sound; repeat the tutorial (afterwards you continue where you left off); one size back: to the start of the previous board size; largest size: progress stops there and keeps giving new puzzles of that size; reset progress). The parent menu is in German.',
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
          'The game principle is a generally known mirror puzzle; artwork, name and puzzles are our own work.',
        ],
      },
    ],
    footer: `Version ${APP_VERSION}`,
    source: 'Source code on GitHub (GPL 3.0)',
  },
  zh: {
    title: 'Ball 小狗接球',
    subtitle: '转动镜子，让每只小狗接住自己的球',
    close: '关闭',
    sections: [
      {
        h: '玩法',
        items: [
          '目标：每只 🐶 都要接住颜色和图案相同的 🎾。球从棋盘边上扔出来。',
          '球沿直线飞。碰到镜子（深色的斜木板）时，会拐一个直角。灌木会挡住球。',
          '点一下镜子，它就在 / 和 \\ 之间翻转。点别的格子没有反应。',
          '▶️ 把所有的球一个接一个扔出去。扔完后，每个球的路线会淡淡地留着，直到再翻转一面镜子。想扔几次都可以。球飞的时候点一下棋盘可以快进。',
          '↩️ 撤销上一次翻转，↪️ 恢复。🧹 把所有镜子恢复到开始的样子（↩️ 可以全部恢复）。💡 让下一面镜子闪一下，淡淡地显示路线，然后自动翻转；如果已经全部正确，▶️ 会闪。',
          '所有小狗在同一次投掷中都接住自己的球，就算解开了，小狗们会欢呼，▶️ 开始下一题。棋盘会从 4×4 逐步变大到 9×9，从 6×6 开始有好几个球。',
          '每一对还有自己的图案和自己的路线线型，色弱的人也能分清。',
        ],
      },
      {
        h: '给家长',
        items: [
          '游戏中按 🏠：回到开始画面。在开始画面按住 ⚙️ 或在游戏中按住 🏠 1 秒：家长菜单（声音；重做练习（之后回到原来的进度）；退回一个尺寸：回到上一个棋盘尺寸的开头；最大尺寸：不再升级，一直出这个尺寸的新谜题；重置进度）。家长菜单只有德语。',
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
          '游戏玩法是一种常见的镜子谜题；画面、名称和谜题都是我们自己的作品。',
        ],
      },
    ],
    footer: `版本 ${APP_VERSION}`,
    source: 'GitHub 上的源代码（GPL 3.0）',
  },
};
