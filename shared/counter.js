// Anonymer Zähler: nur "app-ereignis" geht an zaehler.php im Website-Root; offline oder ohne PHP scheitert er still
export function count(app, event) {
  try { navigator.sendBeacon?.(new URL('../zaehler.php', import.meta.url), `${app}-${event}`); } catch { /* egal */ }
}
