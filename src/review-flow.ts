import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { protocols } from './protocols.js';
const base = 'http://127.0.0.1:4173', out = '.local/flow-review';
await mkdir(out, { recursive: true });
const browser = await chromium.launch(process.env.LAB_REVIEW_BROWSER ? { executablePath: process.env.LAB_REVIEW_BROWSER } : { channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const errors: string[] = [], visited: object[] = [];
let runs = 0;
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => { if (request.method() === 'POST' && request.url() === base + '/api/runs') runs++; });
const snapshot = () => page.evaluate(() => (window as any).protocolFlow.snapshot());
const scrub = async (time: number) => { await page.locator('#flow-progress').fill(String(time)); };
const transform = () => page.locator('#flow-packet').evaluate(node => getComputedStyle(node).transform);
try {
  await page.goto(base);
  await page.locator('#run-all:not([disabled])').waitFor();
  assert.equal(await page.locator('#protocol-flow').getAttribute('data-engine'), 'gsap');
  assert.equal(await page.locator('#flow-speed').count(), 0, 'La guía descarta el selector de velocidad.');
  assert.equal(await page.locator('.flow-sequence').getAttribute('open'), null);
  for (const protocol of protocols) {
    await page.locator('#flow-protocol').selectOption(protocol.id, { force: true });
    const root = page.locator('#protocol-flow');
    assert.equal(await root.getAttribute('data-protocol'), protocol.id);
    assert((await page.locator('#run-all').innerText()).includes(protocol.name));
    const count = await page.locator('#flow-steps button').count(), messages: string[] = [];
    for (let step = 0; step < count; step++) {
      await page.locator('#flow-steps button').nth(step).click();
      messages.push(await page.locator('#flow-message').innerText());
      assert((await page.locator('#flow-explanation').innerText()).length >= 30);
      assert.equal(await root.getAttribute('data-step'), String(step));
    }
    assert.equal(new Set(messages).size, count);
    // Recorrer hacia atrás debe retirar historial futuro y restituir estados iniciales.
    await page.locator('.flow-sequence summary').click();
    assert.equal(await page.locator('#flow-sequence li:visible').count(), count - 1);
    await page.locator('#flow-restart').click();
    assert.equal(await page.locator('#flow-sequence li:visible').count(), 0);
    assert.equal((await snapshot()).index, 0);
    await page.locator('.flow-sequence summary').click();
    // Reproducción completa real de la timeline GSAP, acelerada sólo desde el entorno de pruebas.
    await page.evaluate(() => (window as any).gsap.globalTimeline.timeScale(35));
    await page.locator('#flow-play').click();
    await page.waitForFunction(() => { const s = (window as any).protocolFlow.snapshot(); return s.time >= s.duration && s.paused; });
    assert.equal((await snapshot()).index, count - 1);
    await page.evaluate(() => (window as any).gsap.globalTimeline.timeScale(1));
    assert.equal(await page.locator('#evidence-panel').isVisible(), false, 'Terminar una ilustración no verifica una prueba.');
    assert((await snapshot()).activeTimelines <= 1, 'Se acumulan timelines de protocolos anteriores.');
    visited.push({ protocol: protocol.name, steps: count, messages, fullPlayback: true });
    console.log('OK GSAP: ' + protocol.name + ', ' + count + ' etapas, reproducción completa y retroceso');
  }
  assert.equal(runs, 0, 'Explorar no puede iniciar capturas.');
  // Estados TCP según los eventos de llegada de la muestra aprobada.
  await page.locator('#flow-protocol').selectOption('tcp', { force: true });
  for (const [time, expected] of [[3, ['SYN-SENT','LISTEN']], [4.1,['SYN-SENT','SYN-RECEIVED']], [8,['SYN-SENT','SYN-RECEIVED']], [9.1,['ESTABLISHED','SYN-RECEIVED']], [14.1,['ESTABLISHED','ESTABLISHED']], [0,['CLOSED','LISTEN']]] as const) {
    await scrub(time); assert.deepEqual((await snapshot()).states, [...expected]);
  }
  await scrub(3); assert.equal(await page.locator('#flow-sequence li:not([hidden])').count(), 0);
  await scrub(4.1); assert.equal(await page.locator('#flow-sequence li:not([hidden])').count(), 1);
  await scrub(8); await page.screenshot({path:out+'/tcp-en-vuelo.png',fullPage:true});
  // Pausa y pestaña oculta: se comprueba el transform real, no WAAPI (el motor ahora es GSAP).
  await page.locator('#flow-protocol').selectOption('http', { force: true }); await scrub(1.6);
  await page.locator('#flow-play').click();
  const a = await transform(); await page.waitForTimeout(180); assert.notEqual(a, await transform());
  await page.locator('#flow-play').click();
  const paused = await transform(); await page.waitForTimeout(200); assert.equal(paused, await transform());
  assert((await snapshot()).paused);
  await page.locator('#flow-play').click(); await page.locator('#tab-console').click();
  const hidden = await transform(); await page.waitForTimeout(200); assert.equal(hidden, await transform());
  assert((await snapshot()).paused);
  await page.locator('#tab-console').focus(); await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('#tab-animation').getAttribute('aria-selected'), 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#flow-steps button').nth(2).click();
  assert((await page.locator('#flow-message').innerText()).includes('identificador'));
  const reduced = await transform(); await page.waitForTimeout(200); assert.equal(reduced, await transform());
  assert((await snapshot()).paused);
  await page.locator('#flow-play').click(); assert.equal((await snapshot()).index, 3);
  await page.locator('#flow-protocol').selectOption('turn', { force: true }); await page.locator('#flow-steps button').nth(5).click();
  for (const width of [1920,1440,1280,1024,768,390,320]) {
    await page.setViewportSize({width,height:1100});
    await page.screenshot({path:`${out}/turn-${width}.png`,fullPage:true});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false, 'Desbordamiento en '+width);
  }
  // Especificidad técnica y dirección real de los recorridos SVG.
  await page.locator('#flow-protocol').selectOption('tcp', { force: true });
  assert(await page.locator('#flow-route-2').evaluate((node: any) => node.getPointAtLength(0).x > node.getPointAtLength(node.getTotalLength()).x));
  await page.locator('#flow-protocol').selectOption('dns', { force: true });
  assert.equal(await page.locator('.flow-actor').count(), 3);
  assert((await page.locator('#flow-route-3').getAttribute('d'))?.includes('Q'));
  await page.locator('#flow-protocol').selectOption('udp', { force: true });
  assert.equal(await page.locator('.flow-packet[data-kind="datagram"]').count(), 2);
  assert(!(await page.locator('#flow-steps').innerText()).includes('SYN'));
  await page.locator('#flow-protocol').selectOption('stun', { force: true });
  assert.equal(await page.locator('.flow-actor').count(), 2);
  await page.locator('#flow-protocol').selectOption('srtp', { force: true });
  assert.equal(await page.locator('.flow-packet[data-kind="media"]').count(), 1);
  await page.locator('#flow-protocol').selectOption('srtcp', { force: true });
  assert.equal(await page.locator('.flow-packet[data-kind="report"]').count(), 2);
  assert(await page.locator('#flow-route-2').evaluate((node: any) => node.getPointAtLength(0).x > node.getPointAtLength(node.getTotalLength()).x));
  await page.route('**/api/runs', route => route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Ejecutor no disponible durante la comprobación de errores.'})}));
  await page.locator('#run-all').click();
  await page.locator('#flow-mode').filter({hasText:'Prueba con incidencias'}).waitFor();
  assert.equal(await page.locator('#evidence-panel').isVisible(),false);
  // La muestra aprobada independiente conserva sus controles y campos técnicos.
  await page.goto(base+'/tcp-gsap.html');
  await page.locator('#tcp-play:not([disabled])').waitFor();
  await page.locator('[data-chapter="2"]').click();
  assert.equal(await page.locator('#tcp-client-state').innerText(), 'ESTABLISHED');
  assert.equal(await page.locator('#tcp-server-state').innerText(), 'SYN-RECEIVED');
  await page.locator('#tcp-progress').fill('8');
  assert.equal(await page.locator('#tcp-client-state').innerText(), 'SYN-SENT');
  await page.locator('#tcp-reset').click();
  assert.equal(await page.locator('#tcp-client-state').innerText(), 'CLOSED');
  assert.equal(await page.locator('#tcp-field-a').count(), 1);
  assert.equal(await page.locator('#tcp-history-count').count(), 1);
  assert.deepEqual(errors,[]);
  await writeFile(out+'/verificacion.json',JSON.stringify({date:new Date().toISOString(),visited,checks:['15 timelines GSAP completas','exploración sin POST','historial al llegar y retroceso','SYN/SYN-ACK/ACK con estados de llegada','pausa del transform real','pausa en pestaña oculta','teclado','movimiento reducido estático con avance','7 resoluciones','fallo del ejecutor sin evidencia anterior','sin errores JavaScript']},null,2));
  console.log('OK: 15 timelines GSAP, controles, estados, accesibilidad y fallo del ejecutor.');
} finally { await browser.close(); }
