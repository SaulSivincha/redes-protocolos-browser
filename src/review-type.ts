import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const out='.local/iteration4/typography-review';await mkdir(out,{recursive:true});
const browser=await chromium.launch(process.env.LAB_REVIEW_BROWSER?{executablePath:process.env.LAB_REVIEW_BROWSER}:{channel:'chrome'});
const page=await browser.newPage({deviceScaleFactor:1});const errors:string[]=[], violations:any[]=[], samples:any[]=[], renders:any[]=[];
page.on('pageerror',e=>errors.push(e.message));let posts=0;page.on('request',r=>{if(r.method()==='POST')posts++;});
const protocols=['http','dns','tcp','udp','ipv4','ipv6','tls','websocket','quic','stun','turn','dtls','sctp','srtp','srtcp'];
// La comprobación ampliada usa una ejecución auténtica conservada; nunca fabrica un resultado.
const actualJob=await readFile(process.env.LAB_TYPOGRAPHY_JOB||'.local/iteration4/actual-job.json','utf8').then(JSON.parse).catch(error=>{if(error.code==='ENOENT')return undefined;throw error;});
async function audit(context:string){
 const scan=await page.evaluate(()=>{
  const small:any[]=[],svg:any[]=[];let count=0;
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
   const text=walker.currentNode.textContent?.trim(),el=walker.currentNode.parentElement;
   if(!text||!el||el.closest('script,style,title,desc,.visually-hidden,#flow-playback-status,#tcp-motion-status,.test-result'))continue;
   const css=getComputedStyle(el),rect=el.getBoundingClientRect();
   if(!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})||rect.width<=1||rect.height<=1)continue;
   let size=parseFloat(css.fontSize);
   if(el instanceof SVGGraphicsElement){const m=el.getScreenCTM();if(m)size*=Math.hypot(m.a,m.b);svg.push({text,size});}
   count++;if(size<12.95)small.push({text:text.slice(0,100),selector:el.id||el.getAttribute('class'),size});
  }
  const actors=[...document.querySelectorAll('.flow-actor')].filter(el=>el.checkVisibility()).map(el=>el.getBoundingClientRect());
  const actorOverlap=actors.some((a,i)=>actors.some((b,j)=>i<j&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)));
  return {small,svg,count,actorOverlap,zoom:visualViewport?.scale,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth};
 });
 violations.push(...scan.small.map(v=>({context,...v})));assert.equal(scan.overflow,false,'Desbordamiento: '+context);assert.equal(scan.actorOverlap,false,'Participantes solapados: '+context);assert.equal(scan.zoom,1);
 renders.push({context,count:scan.count,svg:scan.svg});
}
async function role(selector:string,min:number,max=Infinity){const size=await page.locator(selector).first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize));samples.push({selector,size,min,max:Number.isFinite(max)?max:undefined});assert(size>=min&&size<=max,`${selector}: ${size}px; esperado ${min}–${max}`);}
try{
 for(const [width,height]of[[1920,1080],[1440,900],[1366,768],[390,900],[320,900]]){
  await page.setViewportSize({width,height});await page.goto('http://127.0.0.1:4173');await page.locator('#run-all:not([disabled])').waitFor();
  assert.equal(await page.locator('body').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)),16);
  for(const id of protocols){
   await page.locator(`[data-test="${id}"]`).click();const state=await page.evaluate(()=>(window as any).protocolFlow.snapshot());
   await page.locator('#flow-progress').fill(String(state.frames[2].start+1.5));
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await audit(`${width}/${id}`);
  }
  await role('#title',40,44);await role('#protocol-navigation button',15,16);await role('.flow-actor strong',16,18);await role('#flow-play',15,16);await role('#flow-explanation',15,16);await role('#flow-message',24,28);
  await page.locator('.flow-sequence summary').click();await audit(`${width}/detalle`);
  for(const tab of['console','wireshark']){await page.locator('#tab-'+tab).click();if(tab==='wireshark')await page.locator('#prepared-details summary').click();await audit(`${width}/${tab}`);await page.screenshot({path:`${out}/${tab}-${width}.png`,fullPage:true});}
  await page.locator('#prepared-fullscreen').click();await page.locator('#prepared-dialog').waitFor();await audit(`${width}/modal`);await page.keyboard.press('Escape');
  await page.locator('#tab-animation').click();
  if(actualJob){
  await page.evaluate(value=>(window as any).labEvidence.show(value),actualJob);
  await page.waitForFunction(()=>!document.querySelector('#artifact-state')!.textContent!.includes('Comprobando'));
  await page.locator('#evidence-incident summary').click();await page.locator('.browser-evidence-region .technical-data summary').click();await page.locator('.packet-evidence-region .technical-data summary').click();await page.locator('.raw-details summary').click();
  await audit(`${width}/resultados-reales`);await role('.packet-table th',14,15);await role('#result',13,14);await page.screenshot({path:`${out}/results-${width}.png`,fullPage:true});
  }
 }
 await page.goto('http://127.0.0.1:4173/tcp-gsap.html');await page.locator('#tcp-play:not([disabled])').waitFor();
 for(const [width,height]of[[1920,1080],[1440,900],[1366,768],[390,900],[320,900]]){await page.setViewportSize({width,height});await page.locator('#tcp-progress').fill('8');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await page.locator('.tcp-technical').evaluate((e:any)=>e.open=true);await audit(`${width}/muestra-tcp`);await page.screenshot({path:`${out}/tcp-reference-${width}.png`,fullPage:true});}
 await writeFile(out+'/verification.json',JSON.stringify({date:new Date().toISOString(),browser:browser.version(),zoom:1,actualResultChecked:!!actualJob,posts,errors,violations,samples,renders},null,2));
 assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);assert.equal(posts,0);console.log('OK: escala rem, 75 escenas, tres vistas y muestra TCP; zoom 100 %, sin textos visibles inferiores a 13 px. Resultado real revisado: '+!!actualJob);
}finally{await browser.close();}
