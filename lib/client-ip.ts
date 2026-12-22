/**
 * IP del cliente para el rate limit.
 *
 * `cf-connecting-ip` la puede falsificar cualquiera si la petición no pasa por
 * Cloudflare, así que solo se usa cuando TRUST_CLOUDFLARE=true. En Vercel,
 * `x-real-ip` y `x-forwarded-for` los fija la plataforma y son de fiar.
 */
export function clientIp(headers: Headers, trustCloudflare = process.env.TRUST_CLOUDFLARE === 'true'): string {
  if (trustCloudflare) {
    const cf = headers.get('cf-connecting-ip')?.trim();
    if (cf) return cf;
  }
  return (
    headers.get('x-real-ip')?.trim() ||
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}
