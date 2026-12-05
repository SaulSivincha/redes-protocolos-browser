import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { protocols } from './protocols.js';
const all = process.argv.includes('--all');
const openWireshark = process.argv.includes('--open-wireshark');
const portIndex = process.argv.indexOf('--port');
const base = `http://127.0.0.1:${portIndex >= 0 ? process.argv[portIndex + 1] : '4173'}`;
const out = all ? '.local/individual-review' : '.local/ui-review';
await mkdir(out, { recursive: true });
const browser = await chromium.launch(process.env.LAB_REVIEW_BROWSER ? { executablePath: process.env.LAB_REVIEW_BROWSER } : { channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
const page = await context.newPage();
const errors: string[] = [];
page.on('pageerror', error => errors.push(error.message));
const records: object[] = [];
try {
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#run-all:not([disabled])').waitFor();
  if (await page.locator('[data-test]').count() !== 15) throw new Error('La interfaz no ofrece los 15 protocolos.');
  await page.locator('#show-browser').uncheck();
  const session = await (await page.request.get(base + '/api/session')).json();
  const headers = { 'x-lab-token': session.token, origin: base };
  const invalid = await page.request.post(base + '/api/runs', { headers, data: { protocol: 'comando-no-permitido' } });
  if (invalid.status() !== 400) throw new Error('El servidor no rechaza protocolos ajenos al catálogo.');
  const unauthorized = await page.request.post(base + '/api/runs', { data: { protocol: 'http' } });
  if (unauthorized.status() !== 403) throw new Error('El servidor permite acciones sin sesión.');
  const chosen = all ? protocols : protocols.filter(protocol => ['http', 'websocket', 'srtp'].includes(protocol.id));
  for (const protocol of chosen) {
    const created = page.waitForResponse(response => response.url() === base + '/api/runs' && response.request().method() === 'POST' && response.status() === 202);
    await page.locator(`[data-test="${protocol.id}"]`).click();
    await page.locator('#run-all').click();
    const { id } = await (await created).json();
    if (protocol.id === 'srtp') {
      const busy = await page.request.post(base + '/api/runs', { headers, data: { protocol: 'http', visible: false } });
      if (busy.status() !== 409) throw new Error('El servidor permite capturas simultáneas no coordinadas.');
    }
    await page.waitForFunction(id => {
      const value = document.querySelector('#state-' + id)?.getAttribute('data-state');
      return value === 'success' || value === 'error';
    }, protocol.id, { timeout: 90000 });
    const job = await (await page.request.get(base + '/api/runs/' + id)).json();
    if (job.state !== 'verified' || !job.result?.verified || job.result.protocol !== protocol.name) throw new Error(protocol.name + ': ' + JSON.stringify(job.result?.errors || job.events.at(-1)));
    if (!job.result.validation.browser || !job.result.validation.packets || !job.result.packets.length) throw new Error(protocol.name + ': falta evidencia correlacionada.');
    if (await page.locator('#evidence-verdict').innerText() !== 'Verificado') throw new Error('El veredicto de la interfaz no coincide.');
    if (await page.locator('#packet-rows tr').count() !== job.result.packets.length) throw new Error('La tabla no muestra los paquetes devueltos por TShark.');
    await page.locator('#packet-rows button').first().click();
    const detail = JSON.parse(await page.locator('#packet-detail').innerText());
    if (detail['frame.number'] !== job.result.packets[0]['frame.number']) throw new Error('El detalle de trama no corresponde a la selección.');
    records.push({ id, protocol: protocol.name, verified: true, frames: job.result.validation.frames, limitation: job.result.validation.limitation });
    console.log(`OK interfaz: ${protocol.name}; tramas ${job.result.validation.frames.join(', ')}`);
    if (protocol.id === 'http') {
      await page.screenshot({ path: out + '/http.png', fullPage: true });
      const pendingDownload = page.waitForEvent('download');
      await page.locator('#download-capture').click();
      await (await pendingDownload).saveAs(out + '/HTTP.pcapng');
      const bytes = await readFile(out + '/HTTP.pcapng');
      if (bytes.readUInt32LE(0) !== 0x0a0d0d0a) throw new Error('La descarga no es una captura pcapng.');
      if (openWireshark) {
        await page.locator('#open-wireshark').click();
        await page.locator('#wireshark-feedback').filter({ hasText: 'Se inició Wireshark' }).waitFor();
      }
    }
    if (protocol.id === 'sctp') await page.screenshot({ path: out + '/sctp.png', fullPage: true });
  }
  await page.mouse.move(1400, 100);
  await page.evaluate(() => window.scrollTo(0, 0));
  // El mapa auxiliar está debajo de la mesa: observarlo antes de comprobar su reproducción.
  await page.locator('.auxiliary-map').evaluate(node => (node as HTMLDetailsElement).open = true);
  await page.locator('#network-canvas').scrollIntoViewIfNeeded();
  await page.locator('#motion-toggle').click();
  await page.locator('#motion-toggle').evaluate(node => (node as HTMLElement).blur());
  await page.mouse.move(1400, 100);
  const before = await page.locator('#network-canvas').getAttribute('data-frame');
  await page.waitForTimeout(450);
  if (before === await page.locator('#network-canvas').getAttribute('data-frame')) throw new Error('La animación no avanza.');
  await page.screenshot({ path: out + '/desktop.png', fullPage: true });
  await page.locator('#motion-toggle').click();
  const paused = await page.locator('#network-canvas').getAttribute('data-frame');
  await page.waitForTimeout(300);
  if (paused !== await page.locator('#network-canvas').getAttribute('data-frame')) throw new Error('La pausa no detiene la animación.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.screenshot({ path: out + '/reduced.png', fullPage: true });
  const reduced = await page.locator('#network-canvas').getAttribute('data-frame');
  await page.waitForTimeout(300);
  if (reduced !== await page.locator('#network-canvas').getAttribute('data-frame')) throw new Error('No se respeta el movimiento reducido.');
  const pendingExport = page.waitForEvent('download');
  await page.locator('#export-results').click();
  await (await pendingExport).saveAs(out + '/sesion.json');
  const sizes = [];
  for (const width of [1920, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.screenshot({ path: `${out}/width-${width}.png`, fullPage: true });
    const dimensions = await page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
    sizes.push({ width, ...dimensions });
    if (dimensions.scroll > dimensions.client) throw new Error('Desbordamiento horizontal en ' + width);
  }
  await page.locator('#tab-console').click();
  await page.locator('#command-input').fill('await lab.noExiste()');
  await page.locator('#command-input').press('Enter');
  if (!await page.locator('.console-result.error').count()) throw new Error('Falta el estado de comando inválido.');
  if (errors.length) throw new Error(errors.join('\n'));
  await writeFile(out + '/verificacion.json', JSON.stringify({ date: new Date().toISOString(), browser: browser.version(), records, sizes, checks: ['catálogo de 15', 'tramas y navegador correlacionados por protocolo', 'descarga pcapng', 'detalle de trama', 'rechazo de acciones sin sesión', 'rechazo de protocolo inválido', 'exclusión de capturas concurrentes', 'animación, pausa y movimiento reducido', 'exportación JSON', 'sin errores JavaScript'], wiresharkRequested: openWireshark }, null, 2));
  console.log(`Revisión completa: ${records.length}/${chosen.length}; evidencias: ${out}`);
} finally { await browser.close(); }
