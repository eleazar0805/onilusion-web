/**
 * Límite de peticiones en memoria, por clave (IP) y ventana fija.
 * Es por instancia: frena abusos sencillos, no sustituye a un WAF.
 */
export function createRateLimiter({
  windowMs,
  max,
  maxKeys = 5000,
}: {
  windowMs: number;
  max: number;
  maxKeys?: number;
}) {
  const hits = new Map<string, { count: number; start: number }>();

  /** Hace sitio para una clave nueva: primero las caducadas; si no hay, la más antigua. */
  function evict(now: number) {
    hits.forEach((entry, key) => {
      if (now - entry.start > windowMs) hits.delete(key);
    });
    if (hits.size >= maxKeys) hits.delete(hits.keys().next().value!);
  }

  return function isLimited(key: string, now: number = Date.now()): boolean {
    const entry = hits.get(key);
    if (!entry || now - entry.start > windowMs) {
      hits.delete(key);
      if (hits.size >= maxKeys) evict(now);
      hits.set(key, { count: 1, start: now });
      return false;
    }
    entry.count += 1;
    return entry.count > max;
  };
}
