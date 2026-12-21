/**
 * Límite de peticiones en memoria (ventana fija).
 * En serverless cada instancia lleva su propia cuenta: frena abusos simples,
 * pero la protección real frente a ataques distribuidos es el firewall de Vercel.
 */
const MAX_TRACKED = 5000;

export function createRateLimiter(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; start: number }>();

  return function isLimited(key: string, now = Date.now()): boolean {
    const entry = hits.get(key);
    if (entry && now - entry.start <= windowMs) {
      entry.count += 1;
      return entry.count > max;
    }

    // Purga para que la memoria no crezca sin límite.
    if (hits.size >= MAX_TRACKED) {
      for (const [k, v] of hits) if (now - v.start > windowMs) hits.delete(k);
      if (hits.size >= MAX_TRACKED) hits.delete(hits.keys().next().value!);
    }
    hits.delete(key);
    hits.set(key, { count: 1, start: now });
    return false;
  };
}
