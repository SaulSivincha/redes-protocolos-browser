import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { protocols } from './protocols.js';
const base = 'http://127.0.0.1:4173';
const out = '.local/flow-review';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const errors: string[] = [], visited: object[] = [];
let runs = 0;
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => { if (request.method() === 'POST' && request.url() === base + '/api/runs') runs++; });
try {
  await page.goto(base);
  await page.locator('#run-all:not([disabled])').waitFor();
  for (const protocol of protocols) {
    await page.locator('#flow-protocol').selectOption(protocol.id);
    const root = page.locator('#protocol-flow');
    if (await root.getAttribute('data-protocol') !== protocol.id) throw Error('Secuencia incorrecta: ' + protocol.name);
    if (!(await page.locator('#run-all').innerText()).includes(protocol.name)) throw Error('La selección no coincide con el botón de ejecución.');
    const count = await page.locator('#flow-steps button').count(), messages: string[] = [];
    for (let step = 0; step < count; step++) {
      await page.locator('#flow-steps button').nth(step).click();
      messages.push(await page.locator('#flow-message').innerText());
      if ((await page.locator('#flow-explanation').innerText()).length < 30) throw Error('Explicación vacía');
      if (await root.getAttribute('data-step') !== String(step)) throw Error('Paso incorrecto');
    }
    if (new Set(messages).size !== count) throw Error('Pasos repetidos');
    visited.push({ protocol: protocol.name, steps: count, messages });
    console.log('OK explicación: ' + protocol.name + ', ' + count + ' pasos');
  }
  if (runs !== 0) throw Error('Explorar inició pruebas reales.');
  await page.locator('#flow-protocol').selectOption('http');
  await page.locator('#flow-next').click();
  await page.locator('#flow-play').click();
  const transform = () => page.locator('#flow-packet').evaluate(node => getComputedStyle(node).transform);
  const a = await transform(); await page.waitForTimeout(180); const b = await transform();
  if (a === b) throw Error('El mensaje no se mueve.');
  await page.locator('#flow-play').click();
  await page.locator('#flow-packet').evaluate(async node => { await Promise.all(node.getAnimations().map(animation => animation.ready)); });
  const paused = await transform(); await page.waitForTimeout(200);
  if (paused !== await transform()) throw Error('Pausa ineficaz');
  await page.locator('#flow-play').click();
  await page.locator('#tab-console').click();
  await page.locator('#flow-packet').evaluate(async node => { await Promise.all(node.getAnimations().map(animation => animation.ready)); });
  const hidden = await transform(); await page.waitForTimeout(200);
  if (hidden !== await transform()) throw Error('La animación sigue activa en la otra pestaña.');
  await page.locator('#tab-console').focus(); await page.keyboard.press('ArrowLeft');
  if (await page.locator('#tab-animation').getAttribute('aria-selected') !== 'true') throw Error('Navegación por teclado incorrecta');
  await page.locator('#flow-play').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#flow-steps button').nth(2).click();
  if (await page.locator('#flow-packet').evaluate(node => node.getAnimations().length) !== 0) throw Error('Se conserva el movimiento espacial con reducción de movimiento.');
  if (!(await page.locator('#flow-message').innerText()).includes('respuesta')) throw Error('El modo reducido perdió la explicación.');
  await page.locator('#flow-protocol').selectOption('turn'); await page.locator('#flow-steps button').nth(5).click();
  for (const width of [1920, 1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1100 });
    await page.screenshot({ path: `${out}/turn-${width}.png`, fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    if (overflow) throw Error('Desbordamiento en ' + width);
  }
  // Una respuesta fallida del ejecutor debe conservar la distinción entre explicación y evidencia.
  await page.route('**/api/runs', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Ejecutor no disponible durante la comprobación de errores.' }) }));
  await page.locator('#run-all').click();
  await page.locator('#flow-mode').filter({ hasText: 'Prueba con incidencias' }).waitFor();
  if (await page.locator('#evidence-panel').isVisible()) throw Error('Se muestra evidencia anterior tras el fallo.');
  if (errors.length) throw Error(errors.join('\n'));
  await writeFile(out + '/verificacion.json', JSON.stringify({ date: new Date().toISOString(), visited, checks: ['15 secuencias independientes', 'exploración sin ejecutar protocolos', 'avance manual', 'animación y pausa', 'pausa al ocultar pestaña', 'pestañas por teclado', 'movimiento reducido estático', '320/390/1440/1920 px sin desbordamiento', 'fallo del ejecutor sin evidencia anterior', 'sin errores JavaScript'] }, null, 2));
  console.log('OK: 15 secuencias, controles, movimiento reducido y fallo del ejecutor.');
} finally { await browser.close(); }
