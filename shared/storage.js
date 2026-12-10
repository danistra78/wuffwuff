// Robuster Zugriff auf localStorage; schon der Zugriff auf die Eigenschaft kann werfen (Safari, Speicher gesperrt)

// Bittet einmal um dauerhaften Speicher (iOS: v.a. installierte Web-App), still und ohne Folgen bei Ablehnung
globalThis.navigator?.storage?.persist?.().catch(() => {});

// Gespeichertes Objekt oder null (fehlt, kaputtes JSON, kein Speicher)
export function read(key) {
  try {
    const raw = globalThis.localStorage.getItem(key);
    return raw == null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

// Speichert obj als JSON; false bei Fehler (Quota, Privatmodus)
export function write(key, obj) {
  try {
    globalThis.localStorage.setItem(key, JSON.stringify(obj));
    return true;
  } catch {
    return false;
  }
}
