import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const base='http://127.0.0.1:4173', out='.local/iteration4/results-review';
await mkdir(out,{recursive:true});
const browser=await chromium.launch(process.env.LAB_REVIEW_BROWSER?{executablePath:process.env.LAB_REVIEW_BROWSER}:{channel:'chrome'});
const page=await browser.newPage({viewport:{width:1440,height:1100}});
const errors:string[]=[];
page.on('pageerror',error=>errors.push(error.message));
try {
  await page.goto(base); await page.locator('#run-all:not([disabled])').waitFor();
  assert(await page.locator('#results-empty').isVisible());
  assert.equal(await page.locator('#flow-protocol').isVisible(),false,'La selección interna no debe duplicar el índice visible.');
  await page.locator('[data-test="http"]').click(); await page.locator('#show-browser').uncheck();
  const created=page.waitForResponse(r=>r.url()===base+'/api/runs'&&r.request().method()==='POST'&&r.status()===202);
  await page.locator('#run-all').click(); const {id}=await(await created).json();
  await page.waitForFunction(()=>['success','error'].includes(document.querySelector('#state-http')?.getAttribute('data-state')||''));
  await page.waitForFunction(()=>!document.querySelector('#artifact-state')!.textContent!.includes('Comprobando'));
  const job=await(await page.request.get(base+'/api/runs/'+id)).json();
  assert((await page.locator('#evidence-title').innerText()).includes('HTTP'));
  assert.equal(await page.locator('#check-browser').getAttribute('data-state'),job.result?.validation?.browser?'success':'pending');
  assert.equal(await page.locator('#check-packets').getAttribute('data-state'),job.result?.validation?.packets?'success':'pending');
  assert.equal(await page.locator('#check-integrity').getAttribute('data-state'),job.result?.integrity?'success':'pending');
  assert.equal(await page.locator('#packet-rows tr').count(),job.result?.packets?.length||0);
  const files:Record<string,boolean>={};
  for(const [kind,selector]of [['capture','download-capture'],['fields','download-fields'],['report','download-report']]){
    const path=job.artifacts?.[kind];
    const exists=path?(await page.request.get(base+path)).ok():false; files[kind!]=exists;
    assert.equal(await page.locator('#'+selector).getAttribute('aria-disabled'),String(!exists));
    assert.equal(await page.locator('#'+selector).getAttribute('href'),exists?path:null);
  }
  if(files.report){
    const pending=page.waitForEvent('download'); await page.locator('#download-report').click();
    await(await pending).saveAs(out+'/validation.json');
    const downloaded=JSON.parse(await readFile(out+'/validation.json','utf8'));
    assert(downloaded.rows?.some((row:any)=>row.protocol==='HTTP') || downloaded.protocol==='HTTP');
  }
  assert.equal(await page.locator('#open-wireshark').isDisabled(),!files.capture);
  assert.equal(await page.locator('.browser-evidence-region .technical-data').getAttribute('open'),null);
  if(job.result?.errors?.length){
    assert(await page.locator('#evidence-incident').isVisible());
    const raw=await page.locator('#evidence-errors').textContent();
    assert.equal(raw,job.result.errors.join('\n'));
    assert.equal(await page.locator('#evidence-errors').isVisible(),false);
    if(raw?.includes('dumpcap')) assert((await page.locator('#incident-title').innerText()).includes('entorno de captura'));
    await page.locator('#evidence-incident summary').click(); assert(await page.locator('#evidence-errors').isVisible());
    await page.screenshot({path:out+'/error-details.png',fullPage:true}); await page.locator('#evidence-incident summary').click();
  }
  if(job.result?.packets?.length){
    await page.locator('#packet-rows button').first().click();
    assert.deepEqual(JSON.parse(await page.locator('#packet-detail').innerText()),job.result.packets[0]);
  }
  await page.locator('[data-test="dns"]').click();
  assert.equal(await page.locator('#title').innerText(),'DNS');
  assert((await page.locator('#evidence-context').innerText()).includes('Última prueba realizada: HTTP'));
  assert((await page.locator('#evidence-context').innerText()).includes('explorando DNS'));
  assert.equal(await page.locator('#evidence-panel').getAttribute('data-historical'),'true');
  await page.locator('#evidence-panel').screenshot({path:out+'/historical-evidence.png'});
  // Usar el mismo resultado real y cortar sólo la red comprueba que un enlace no se habilita por la mera existencia de su ruta.
  await page.route('**/api/runs/*/files/**',route=>route.abort());
  await page.evaluate(value=>(window as any).labEvidence.show(value),job);
  await page.waitForFunction(()=>!document.querySelector('#artifact-state')!.textContent!.includes('Comprobando'));
  for(const selector of ['download-capture','download-fields','download-report']) assert.equal(await page.locator('#'+selector).getAttribute('aria-disabled'),'true');
  assert(await page.locator('#open-wireshark').isDisabled());
  for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:1100});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
    await page.screenshot({path:`${out}/results-${width}.png`,fullPage:true});
  }
  assert.deepEqual(errors,[]);
  await writeFile(out+'/verification.json',JSON.stringify({date:new Date().toISOString(),job:id,actualState:job.state,files,checks:['resumen coincide con datos reales','error completo plegado','problema dumpcap identificado como entorno','archivos habilitados sólo tras GET satisfactorio','descarga del JSON original cuando existe','evidencia HTTP conservada al explorar DNS','fallo de red desactiva los archivos','320/390/1440 sin desbordamiento','sin errores JavaScript'],errors},null,2));
  console.log('OK: resultados reales, error contextual, historial y disponibilidad de archivos. Estado real: '+job.state);
}finally{await browser.close();}
