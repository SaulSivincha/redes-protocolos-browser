import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const out = '.local/iteration4/lab-review';
await mkdir(out, { recursive: true });
const browser = await chromium.launch(process.env.LAB_REVIEW_BROWSER ? { executablePath: process.env.LAB_REVIEW_BROWSER } : { channel: 'chrome' });
const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
const page = await context.newPage();
const errors: string[] = [];
page.on('pageerror', error => errors.push(error.message));
const checks: string[] = [];
try {
  await page.goto('http://127.0.0.1:4173');
  await page.locator('#run-all:not([disabled])').waitFor();
  const nav = page.locator('#protocol-navigation');
  assert.equal(await nav.locator('button').count(), 15);
  for (const button of await nav.locator('button').all()) {
    await button.click();
    const id = await button.getAttribute('data-protocol');
    assert.equal(await page.locator('#protocol-flow').getAttribute('data-protocol'), id);
    assert.equal(await page.locator('#wireshark-protocol').inputValue(), id);
    assert((await page.locator('#run-all').innerText()).includes(await button.locator('span').first().innerText()));
  }
  await page.locator('#protocol-search').fill('dns');
  assert.equal(await nav.locator('button:visible').count(), 1);
  await nav.locator('button:visible').click();
  await page.locator('#protocol-search').fill('sin coincidencia');
  assert(await page.locator('#search-empty').isVisible());
  await page.locator('#protocol-search').fill('');
  await nav.locator('button').first().focus(); await page.keyboard.press('End');
  assert.equal(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.protocol), 'srtcp');
  await page.keyboard.press('Home'); await page.keyboard.press('Enter');
  checks.push('15 selecciones sincronizadas; búsqueda, vacío, Home/End/Enter');
  await page.locator('#flow-play').click(); await page.waitForTimeout(1700);
  assert(Number(await page.locator('#protocol-flow').getAttribute('data-step')) >= 1);
  await page.locator('#flow-restart').click();
  assert.equal(await page.locator('#protocol-flow').getAttribute('data-step'), '0');
  assert.equal(await page.locator('#flow-play').getAttribute('aria-pressed'), 'false');
  await page.locator('#flow-progress').fill('12');
  await page.locator('.flow-sequence summary').click();
  await page.locator('#flow-sequence button').first().click();
  assert.equal(await page.locator('#protocol-flow').getAttribute('data-step'), '1');
  await page.locator('.flow-sequence summary').click();
  checks.push('reproducción GSAP, reinicio, línea temporal y selección de mensajes recibidos');
  await page.locator('#tab-console').click();
  await page.locator('#copy-command').click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await page.locator('#command-input').inputValue());
  await page.locator('#command-input').fill('comando inválido');
  for (let i = 0; i < 18; i++) await page.locator('#command-input').press('Enter');
  await page.locator('#console-output').evaluate(node => node.scrollTop = 0);
  await page.locator('#command-input').press('Enter');
  assert.equal(await page.locator('#console-output').evaluate(node => node.scrollTop), 0);
  await page.locator('#clear-console').click(); assert.equal(await page.locator('.console-entry').count(), 1);
  checks.push('copia exacta, errores de comando, consola sin scroll forzado y limpieza');
  const sizes = [];
  for (const width of [1920, 1440, 1280, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const tab of ['animation', 'console', 'wireshark']) {
      await page.locator('#tab-' + tab).click();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false, width + ': ' + tab);
    }
    await page.locator('#tab-animation').click();
    await page.locator('#flow-protocol').selectOption('tcp', { force: true });
    await page.locator('#flow-steps button').nth(2).click();
    await page.screenshot({ path: `${out}/after-${width}.png`, fullPage: true });
    sizes.push(width);
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('#tab-wireshark').click(); await page.screenshot({path:out+'/after-wireshark.png',fullPage:true});
  checks.push('7 anchuras × 3 pestañas sin desbordamiento horizontal');
  // Carga fría y lenta: medición de desplazamientos sin ocultar el contenido.
  const shifts = [];
  for (const width of [1440, 390]) {
    await page.setViewportSize({width,height:1000});
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', {cacheDisabled:true});
    await cdp.send('Network.emulateNetworkConditions', {offline:false,latency:150,downloadThroughput:200000,uploadThroughput:100000});
    await page.addInitScript(() => {
      (window as any).labShifts = [];
      new PerformanceObserver(list => { for (const entry of list.getEntries()) if (!(entry as any).hadRecentInput) (window as any).labShifts.push((entry as any).value); }).observe({type:'layout-shift',buffered:true});
    });
    await page.reload(); await page.waitForTimeout(2500);
    shifts.push({width, cls: await page.evaluate(() => (window as any).labShifts.reduce((a:number,b:number)=>a+b,0))});
    await page.screenshot({path:`${out}/cold-${width}.png`,fullPage:true});
    await cdp.detach();
  }
  assert.deepEqual(errors, []);
  await writeFile(out+'/review.json', JSON.stringify({date:new Date().toISOString(),browser:browser.version(),checks,sizes,shifts,errors},null,2));
  console.log('OK laboratorio: navegación, reproducción, consola, 21 vistas responsive, carga fría.');
} finally { await browser.close(); }
