import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const out='.local/ui-review';await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
const page=await context.newPage();const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
try{
 await page.goto('http://127.0.0.1:4173');await page.evaluate(()=>document.fonts.ready);
 await page.locator('#run-all').click();await page.locator('#state-webrtc[data-state="success"]').waitFor({timeout:25000});
 for(const name of ['http','websocket','webrtc'])if(await page.locator('#state-'+name).getAttribute('data-state')!=='success')throw new Error('Falló '+name);
 await page.mouse.move(1400,100);const f1=await page.locator('#network-canvas').getAttribute('data-frame');await page.waitForTimeout(450);const f2=await page.locator('#network-canvas').getAttribute('data-frame');if(f1===f2)throw new Error('La animación no avanzó.');
 await page.screenshot({path:out+'/desktop.png',fullPage:true});
 await page.locator('#motion-toggle').click();const paused1=await page.locator('#network-canvas').getAttribute('data-frame');await page.waitForTimeout(300);const paused2=await page.locator('#network-canvas').getAttribute('data-frame');if(paused1!==paused2)throw new Error('El control de pausa no detiene el dibujo.');
 await page.emulateMedia({reducedMotion:'reduce'});await page.screenshot({path:out+'/reduced.png',fullPage:true});
 const reduced1=await page.locator('#network-canvas').getAttribute('data-frame');await page.waitForTimeout(300);if(reduced1!==await page.locator('#network-canvas').getAttribute('data-frame'))throw new Error('Se ignora el movimiento reducido.');
 const download=page.waitForEvent('download');await page.locator('#export-results').click();await (await download).saveAs(out+'/sesion.json');
 const sizes=[];for(const width of [1920,390,320]){await page.setViewportSize({width,height:1000});await page.screenshot({path:`${out}/width-${width}.png`,fullPage:true});const dimensions=await page.evaluate(()=>({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));sizes.push({width,...dimensions});if(dimensions.scroll>dimensions.client)throw new Error('Desbordamiento horizontal en '+width);}
 await page.locator('#command-input').fill('await lab.noExiste()');await page.locator('#command-input').press('Enter');if(!await page.locator('.console-result.error').count())throw new Error('Falta el estado de comando inválido.');
 if(errors.length)throw new Error(errors.join('\n'));
 await writeFile(out+'/verificacion.json',JSON.stringify({date:new Date().toISOString(),browser:browser.version(),checks:['HTTP, WebSocket y WebRTC correctos','animación avanza','pausa funciona','movimiento reducido estático','exportación JSON','comando inválido informado','sin errores JavaScript'],sizes},null,2));console.log('Revisión funcional y capturas: '+out);
}finally{await browser.close();}
