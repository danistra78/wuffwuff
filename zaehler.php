<?php
// Anonymer Zähler: speichert pro Ereignis nur Datum und Namen, keine IP-Adresse, kein Cookie.
// Läuft nur auf dem PHP-Hosting (wuffwuff.online); ohne PHP scheitert der Aufruf still.
// Gemeinsam für alle Spiele: Body "<app>-<ereignis>", z. B. "wuffwuff-start".
// Spiele: wuffwuff, napf, ball. Alte Clients senden ohne Präfix ("neu", "start", "abschnitt-N"); das zählt als wuffwuff.
// Protokoll ausserhalb der Webseite: ~/zaehler/zaehler.log, auswerten mit zaehlen.sh im games-Stack.
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit; }
$e = (string) file_get_contents('php://input', false, null, 0, 32);
if (!preg_match('/^(?:(wuffwuff|napf|ball)-)?(neu|start|abschnitt-[0-9]{1,2})$/D', $e, $m)) { http_response_code(400); exit; }
$app = $m[1] !== '' ? $m[1] : 'wuffwuff';
$event = $m[2];
$dir = dirname(__DIR__, 2) . '/zaehler';
$log = "$dir/zaehler.log"; // Dateiname fest, nie aus der Eingabe gebildet
if (!is_dir($dir)) mkdir($dir, 0700);
// Deckel gegen Vollschreiben durch Fremdaufrufe
if (!is_file($log) || filesize($log) < 10000000) {
  $tag = (new DateTime('now', new DateTimeZone('Europe/Zurich')))->format('Y-m-d');
  file_put_contents($log, "$tag $app-$event\n", FILE_APPEND | LOCK_EX);
}
http_response_code(204);
