import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { protocols } from './protocols.js';
const manifest = JSON.parse(await readFile('public/evidence/wireshark/manifest.json', 'utf8'));
assert.equal(manifest.evidenceKind, 'prepared'); assert.equal(manifest.records.length, 15);
for (const protocol of protocols) {
  const record = manifest.records.find((record: any) => record.id === protocol.id);
  assert.equal(record.protocol, protocol.name); assert.equal(record.verified, true);
  const png = await readFile('public/evidence/wireshark/' + record.image);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(createHash('sha256').update(png).digest('hex'), record.imageSha256);
  assert.equal(png.readUInt32BE(16), 1920); assert.equal(png.readUInt32BE(20), 1080);
  assert.deepEqual(record.packets.map((packet: any) => packet.frame).sort(), [...record.frames].sort());
  assert(record.validationFrames.every((frame: string) => record.frames.includes(frame)));
  assert(record.browserEvidence); assert(record.runId); assert(record.captureSha256);
}
const browser = await chromium.launch(process.env.LAB_REVIEW_BROWSER ? { executablePath: process.env.LAB_REVIEW_BROWSER } : { channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const errors: string[] = []; let runs = 0;
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => { if (request.method() === 'POST' && request.url().endsWith('/api/runs')) runs++; });
const out = '.local/prepared-review'; await mkdir(out, { recursive: true });
try {
  await page.goto('http://127.0.0.1:4173');
  await page.locator('#wireshark-protocol:not([disabled])').waitFor({ state: 'attached' });
  assert.equal(await page.locator('[role="tab"]').count(), 3);
  await page.locator('#tab-wireshark').click();
  for (const protocol of protocols) {
    await page.locator('#wireshark-protocol').selectOption(protocol.id);
    await page.waitForFunction(id => { const image = document.getElementById('prepared-image') as HTMLImageElement; return image.complete && image.naturalWidth === 1920 && image.src.endsWith('/' + id + '.png'); }, protocol.id);
    assert((await page.locator('#prepared-caption').innerText()).startsWith(protocol.name + ' ·'));
    assert.equal(await page.locator('#protocol-flow').getAttribute('data-protocol'), protocol.id, 'La selección preparada debe sincronizar la exploración.');
    assert((await page.locator('.prepared-notice').innerText()).includes('No corresponde'));
    if (['sctp', 'srtp', 'srtcp'].includes(protocol.id)) assert(await page.locator('#prepared-limitation').isVisible());
    console.log('OK Wireshark preparado: ' + protocol.name);
  }
  await page.locator('#wireshark-protocol').selectOption('tcp');
  await page.locator('#prepared-fullscreen').click();
  assert(await page.locator('#prepared-dialog').isVisible());
  await page.waitForTimeout(160);
  const opening = await page.locator('#prepared-dialog').evaluate(node => ({ opacity: Number(getComputedStyle(node).opacity), transform: getComputedStyle(node).transform }));
  assert(opening.opacity > 0 && opening.opacity < 1, 'La apertura debe tener una transición visible.');
  assert.notEqual(opening.transform, 'none');
  await page.screenshot({ path: out + '/modal-apertura.png', fullPage: true });
  await page.waitForFunction(() => !document.getElementById('prepared-dialog')!.classList.contains('prepared-dialog-motion'));
  assert((await page.locator('#prepared-dialog-title').innerText()).includes('TCP'));
  await page.screenshot({ path: out + '/ampliada.png', fullPage: true });
  await page.keyboard.press('Escape'); await page.locator('#prepared-dialog').waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'prepared-fullscreen');
  // Escape durante la apertura también debe cerrar sin dejar estilos o foco retenidos.
  await page.locator('#prepared-enlarge').click(); await page.keyboard.press('Escape');
  await page.locator('#prepared-dialog').waitFor({ state: 'hidden' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#prepared-fullscreen').click();
  assert.equal(await page.locator('#prepared-dialog').evaluate(node => getComputedStyle(node).opacity), '1');
  assert.equal(await page.locator('#prepared-dialog').evaluate(node => node.classList.contains('prepared-dialog-motion')), false);
  await page.screenshot({ path: out + '/modal-reducido.png', fullPage: true });
  await page.locator('#prepared-close').click(); await page.locator('#prepared-dialog').waitFor({ state: 'hidden' });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('#tab-animation').focus(); await page.keyboard.press('End');
  assert.equal(await page.locator('#tab-wireshark').getAttribute('aria-selected'), 'true');
  await page.keyboard.press('ArrowRight'); assert.equal(await page.locator('#tab-animation').getAttribute('aria-selected'), 'true');
  await page.locator('#flow-protocol').selectOption('dns', { force: true });
  await page.locator('#tab-wireshark').click(); assert.equal(await page.locator('#wireshark-protocol').inputValue(), 'dns');
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1100 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false);
    await page.screenshot({ path: out + '/width-' + width + '.png', fullPage: true });
  }
  // Ver las imágenes no necesita la API del ejecutor, Chrome de pruebas ni Wireshark instalado en el equipo visitante.
  await page.route('**/api/**', route => route.abort()); await page.reload();
  await page.locator('#wireshark-protocol:not([disabled])').waitFor({ state: 'attached' }); await page.locator('#tab-wireshark').click();
  await page.waitForFunction(() => (document.getElementById('prepared-image') as HTMLImageElement).naturalWidth === 1920);
  assert.equal(runs, 0); assert.deepEqual(errors, []);
  await writeFile(out + '/verificacion.json', JSON.stringify({ date: new Date().toISOString(), protocols: 15, checks: ['PNG reales 1920×1080 y hashes coincidentes', 'tramas y procedencia por protocolo', 'tres pestañas con teclado', 'botón de esquina, apertura GSAP y cierre con Escape', 'interrupción de apertura y retorno de foco', 'modal sin desplazamiento con movimiento reducido', 'selección sincronizada de protocolo', 'advertencia de evidencia preparada', 'límites de cifrado visibles', 'vistas 320/390/1440 px', 'visualización sin API de pruebas', 'sin iniciar capturas nuevas', 'sin errores JavaScript'] }, null, 2));
  console.log('OK: 15 imágenes, integridad y pestaña Wireshark.');
} finally { await browser.close(); }
