import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { protocols } from './protocols.js';
const out = '.local/iteration3/selection-review';
await mkdir(out, { recursive: true });
const browser = await chromium.launch(process.env.LAB_REVIEW_BROWSER ? { executablePath: process.env.LAB_REVIEW_BROWSER } : { channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
const page = await context.newPage();
const errors: string[] = [], posts: string[] = [];
const visited: object[] = [];
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => { if (request.method() === 'POST') posts.push(request.url()); });
const snapshot = () => page.evaluate(() => (window as any).protocolFlow.snapshot());
async function ready(id: string) {
  const state = await snapshot();
  assert.equal(state.id, id); assert.equal(state.time, 0); assert(state.paused);
  await page.waitForTimeout(80);
  const after = await snapshot();
  assert.equal(after.time, 0); assert(after.paused);
}
try {
  await page.goto('http://127.0.0.1:4173');
  await page.locator('#run-all:not([disabled])').waitFor();
  assert.equal(await page.getByRole('tab').allTextContents().then(values => values.map(value => value.trim())).then(values => values.join('/')), 'Animación/Consola/Wireshark');
  assert.equal(await page.getByRole('button', { name: /^Ejecutar / }).count(), 1);
  assert.equal(await page.locator('#command-form button[type="submit"]').count(), 0);
  for (const protocol of protocols) {
    await page.locator(`#protocol-navigation [data-protocol="${protocol.id}"]`).click(); await ready(protocol.id);
    assert.equal(await page.locator('#wireshark-protocol').inputValue(), protocol.id);
    visited.push({ source: 'catalog', id: protocol.id });
  }
  for (const protocol of protocols) {
    await page.locator('#flow-protocol').selectOption(protocol.id, { force: true }); await ready(protocol.id);
    visited.push({ source: 'legacy-select-contract', id: protocol.id });
  }
  await page.locator('#tab-wireshark').click();
  for (const protocol of protocols) {
    await page.locator('#wireshark-protocol').selectOption(protocol.id); await ready(protocol.id);
    visited.push({ source: 'prepared-select', id: protocol.id });
  }
  assert.deepEqual(posts, [], 'Seleccionar realizó un POST.');
  await page.locator('#tab-animation').click();
  await page.locator('#protocol-navigation [data-protocol="tcp"]').click();
  await page.locator('#flow-play').click(); await page.waitForTimeout(200);
  assert(!(await snapshot()).paused);
  await page.locator('#protocol-navigation [data-protocol="tcp"]').click(); await ready('tcp');
  await page.locator('#flow-play').click(); await page.waitForTimeout(200);
  await page.locator('#tab-console').click(); const paused = await snapshot();
  assert(paused.paused);
  const logs = await page.locator('#console-output').innerText();
  await page.locator('#tab-wireshark').click(); await page.locator('#tab-animation').click();
  assert.equal((await snapshot()).time, paused.time);
  assert((await snapshot()).paused, 'Cambiar de pestaña reanudó la reproducción sin pedirlo.');
  await page.locator('#tab-console').click(); assert.equal(await page.locator('#console-output').innerText(), logs);
  await page.locator('#tab-animation').click();
  // Incluso con el mapa visible, seleccionar deja todas las explicaciones pausadas.
  await page.locator('.auxiliary-map summary').click();
  await page.locator('#network-canvas').scrollIntoViewIfNeeded(); await page.waitForTimeout(150);
  assert.equal(await page.locator('[data-loop]').getAttribute('data-running'), 'false');
  await page.locator('.auxiliary-map summary').click();
  assert.deepEqual(posts, []);
  // Único botón de ejecución: se aísla el backend con un 503 de prueba, sin fabricar evidencia.
  await page.route('**/api/runs', route => route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Ejecutor no disponible en esta comprobación de interfaz.'})}));
  await page.locator('#run-all').click();
  await page.locator('#console-state').filter({hasText:'Error de ejecución'}).waitFor();
  assert.equal(posts.length, 1, 'El botón principal no creó exactamente una solicitud.');
  assert((await snapshot()).paused);
  assert.equal(await page.locator('#evidence-panel').isVisible(), false);
  // La exploración y las imágenes siguen disponibles sin API.
  await page.route('**/api/**', route => route.abort());
  await page.reload();
  await page.locator('#console-state').filter({hasText:'Ejecutor no disponible'}).waitFor();
  await page.locator('#protocol-navigation [data-protocol="dns"]').click(); await ready('dns');
  await page.locator('#tab-wireshark').click();
  await page.waitForFunction(() => (document.getElementById('prepared-image') as HTMLImageElement).naturalWidth === 1920);
  assert.equal(posts.length, 1);
  assert.deepEqual(errors, []);
  await writeFile(out+'/verification.json', JSON.stringify({date:new Date().toISOString(),visited,checks:['30 selecciones visibles y 15 selecciones de compatibilidad sin POST ni autoplay','seleccionar el mismo protocolo reinicia en pausa','tres pestañas conservan posición y consola','un único botón real produce un POST','mapa auxiliar estático hasta reproducción explícita','exploración y Wireshark sin API','sin errores JavaScript'],posts},null,2));
  console.log('OK: 45 selecciones pasivas, una acción principal, pestañas persistentes y funcionamiento sin API.');
} finally { await browser.close(); }
