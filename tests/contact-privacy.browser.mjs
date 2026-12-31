import assert from 'node:assert/strict';
// Optional browser regression; no additional application dependency.
// Start a local synthetic build with NEXT_PUBLIC_GA_ID=G-TEST123 and no real channels.
// npm install playwright in a separate directory and install its Chromium.
// PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/contact-privacy.browser.mjs
// Optional CHROMIUM_MODULE points to a compatible packaged Chromium, e.g. @sparticuz/chromium.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.SMOKE_ORIGIN || 'http://127.0.0.1:39187';
const url = new URL(origin);
assert.equal(url.hostname, '127.0.0.1', 'Only local loopback previews are permitted');
assert.equal(url.origin, origin);
const chromiumBin = process.env.CHROMIUM_MODULE ? (await import(process.env.CHROMIUM_MODULE)).default : null;
const browser = await chromium.launch({
  ...(chromiumBin ? { executablePath: await chromiumBin.executablePath(), args: chromiumBin.args } : {}),
  headless: true,
});
try {
  const context = await browser.newContext({ viewport: { width: 950, height: 900 } });
  await context.route('**/*', async (route) => {
    const request = route.request();
    if (request.url() === origin + '/api/contact') {
      // All delivery effects are simulated; never reach the delivery API.
      assert.equal(request.method(), 'POST');
      return route.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false,"error":"not_configured"}' });
    }
    return request.url().startsWith(origin + '/') ? route.continue() : route.abort();
  });
  await context.addInitScript(() => {
    window.__opened = [];
    window.open = (...args) => { window.__opened.push(args); return null; };
  });

  const page = await context.newPage();
  await page.goto(origin + '/es/contacto');
  await page.getByRole('button', { name: 'Aceptar todas' }).click();
  await page.waitForFunction(() => typeof window.gtag === 'function');
  await page.locator('#cf-name').fill('Persona Sintetica');
  await page.locator('#cf-company').fill('Empresa Sintetica');
  await page.locator('#cf-email').fill('person@example.invalid');
  await page.locator('#cf-service').selectOption({ label: 'Ciberseguridad' });
  await page.locator('#cf-message').fill('Consulta de prueba aislada sin contacto real');
  await page.locator('#cf-privacy').check();
  const waiting = page.waitForResponse((response) => response.url().endsWith('/api/contact'));
  await page.getByRole('button', { name: 'Enviar solicitud' }).click();
  assert.equal((await waiting).status(), 503);

  const fallback = page.getByRole('button', { name: 'Enviar por WhatsApp' });
  const email = page.getByRole('button', { name: 'Enviar por email' });
  await fallback.waitFor();
  await email.waitFor();
  assert.equal(await page.locator('a[href*="person%40example.invalid"], a[href*="person@example.invalid"]').count(), 0);
  assert.equal(await page.evaluate(() => window.__opened.length), 0);
  await fallback.click();
  const events = () => page.evaluate(() => window.dataLayer?.map((value) => Array.from(value)) ?? []);
  assert.equal((await page.evaluate(() => window.__opened)).length, 1);
  assert.ok((await page.evaluate(() => window.__opened[0][0])).includes('person%40example.invalid'));
  const before = await events();
  assert.ok(before.some((entry) => entry[0] === 'event' && entry[1] === 'contact_click'));
  assert.ok(!JSON.stringify(before).includes('example.invalid'));

  const second = await context.newPage();
  await second.goto(origin + '/es/contacto');
  await second.waitForFunction(() => typeof window.gtag === 'function');
  await second.evaluate(() => window.dispatchEvent(new Event('open-cookie-settings')));
  await second.getByRole('button', { name: 'Rechazar no esenciales' }).click();
  await page.waitForFunction(() => window.dataLayer?.some((entry) =>
    entry[0] === 'consent' && entry[1] === 'update' &&
    entry[2]?.analytics_storage === 'denied' && entry[2]?.ad_storage === 'denied'
  ));
  await fallback.click();
  assert.equal((await events()).filter((entry) => entry[0] === 'event' && entry[1] === 'contact_click').length, 1);
  assert.equal(await page.evaluate(() => window.__opened.length), 2);

  await second.evaluate(() => window.dispatchEvent(new Event('open-cookie-settings')));
  await second.getByRole('button', { name: 'Aceptar todas' }).click();
  await page.waitForFunction(() => {
    const updates = window.dataLayer?.filter((entry) => entry[0] === 'consent' && entry[1] === 'update');
    return updates?.at(-1)?.[2]?.analytics_storage === 'granted';
  });
  await fallback.click();
  assert.equal((await events()).filter((entry) => entry[0] === 'event' && entry[1] === 'contact_click').length, 2);

  await second.evaluate(() => localStorage.clear());
  await page.waitForFunction(() => {
    const updates = window.dataLayer?.filter((entry) => entry[0] === 'consent' && entry[1] === 'update');
    return updates?.at(-1)?.[2]?.analytics_storage === 'denied';
  });
  await fallback.click();
  assert.equal((await events()).filter((entry) => entry[0] === 'event' && entry[1] === 'contact_click').length, 2);
  assert.equal(await page.evaluate(() => window.__opened.length), 4);
  console.log('Browser regression passed: fallback DOM and click, consent withdrawal, reacceptance and storage clear across tabs.');
} finally {
  await browser.close();
}
