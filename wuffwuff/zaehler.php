<?php
// Anonymer Zähler: speichert pro Ereignis nur Datum und Namen, keine IP-Adresse, kein Cookie.
// Läuft nur auf dem PHP-Hosting (wuffwuff.online); ohne PHP (GitHub Pages, Homelab) scheitert der Aufruf still.
// Protokoll ausserhalb der Webseite: ~/zaehler/wuffwuff.log, auswerten mit zaehlen.sh im games-Stack.
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit; }
$e = (string) file_get_contents('php://input', false, null, 0, 32);
if (!preg_match('/^(neu|start|abschnitt-[0-9])$/', $e)) { http_response_code(400); exit; }
$dir = dirname(__DIR__, 3) . '/zaehler';
$log = "$dir/wuffwuff.log";
if (!is_dir($dir)) mkdir($dir, 0700);
// Deckel gegen Vollschreiben durch Fremdaufrufe
if (!is_file($log) || filesize($log) < 10000000) {
  $tag = (new DateTime('now', new DateTimeZone('Europe/Zurich')))->format('Y-m-d');
  file_put_contents($log, "$tag $e\n", FILE_APPEND | LOCK_EX);
}
http_response_code(204);
