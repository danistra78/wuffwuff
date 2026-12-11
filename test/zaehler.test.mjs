import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../zaehler.php', import.meta.url), 'utf8');
const m = src.match(/preg_match\('\/(.+?)\/D?', \$e[,)]/);
const re = m && new RegExp(m[1]);

test('zaehler.php: Muster gefunden und als JS-RegExp kompilierbar', () => {
  assert.ok(re);
});

test('zaehler.php: akzeptiert Ereignisse mit und ohne Spiel-Praefix', () => {
  for (const ok of ['wuffwuff-neu', 'wuffwuff-start', 'wuffwuff-abschnitt-12', 'neu', 'start', 'abschnitt-3', 'napf-neu', 'napf-start', 'napf-abschnitt-3', 'ball-neu', 'ball-start', 'ball-abschnitt-3']) {
    assert.ok(re.test(ok), ok);
  }
});

test('zaehler.php: lehnt Unbekanntes und Fremdes ab', () => {
  for (const bad of ['katze-start', 'napf-abschnitt-123', 'ball-abschnitt-123', 'napf-', 'game2-start', 'wuffwuff-abschnitt-123', '../x', '', 'start\n..', 'wuffwuff-']) {
    assert.ok(!re.test(bad), JSON.stringify(bad));
  }
});

test('zaehler.php: eine Logdatei im Konto-Home, Pfad nie aus der Eingabe', () => {
  assert.ok(src.includes("dirname(__DIR__, 2) . '/zaehler'"));
  assert.ok(src.includes('zaehler.log'));
  assert.ok(!/\$log\s*=[^;]*\$(e|app|event)\b/.test(src));
});
