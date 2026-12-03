import { chromium, type Browser } from 'playwright';
import { startLab } from './lab-server.js';
import { startServices } from './services.js';
import { startCapture } from './capture.js';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { validate } from './validate.js';
import { prepareDnsProfile } from './dns.js';
const id=Date.now().toString();const output=resolve('evidencias','verificacion-'+id);await mkdir(output,{recursive:true});
const result:any={id,date:new Date().toISOString(),cases:{},errors:[],observations:[],dnsMode:'DNS over HTTPS local'};
let lab:Awaited<ReturnType<typeof startLab>>|undefined,services:Awaited<ReturnType<typeof startServices>>|undefined,browser:Browser|undefined;
const captures:Awaited<ReturnType<typeof startCapture>>[]=[];
try{
 lab=await startLab();services=await startServices(id,output);
 result.config=lab.config;result.services={quicPort:services.quicPort,turnPort:services!.turnPort,images:services.images};
 const filter=`tcp port ${lab.p4} or tcp port ${lab.ps}${lab.p6?` or tcp port ${lab.p6}`:''} or udp`;
 for(const [file,iface,bpf] of [['trafico-local.pcapng','lo',filter],['trafico-dns.pcapng','lo',`tcp port ${lab.ps}`]]){
  try{captures.push(await startCapture(output+'/'+file,iface!,bpf!));}catch(error){result.errors.push(String(error));}
 }
 result.captures=captures.map(({path,iface,filter})=>({path,iface,filter}));
 browser=await chromium.launch({channel:'chrome',headless:!process.argv.includes('--headed'),env:{...process.env,SSLKEYLOGFILE:output+'/claves-tls.log'},args:['--no-proxy-server','--disable-features=WebRtcHideLocalIpsWithMdns,DnsOverHttps',`--ssl-key-log-file=${output}/claves-tls.log`,`--log-net-log=${output}/netlog.json`,`--ignore-certificate-errors-spki-list=${services.spki}`,`--origin-to-force-quic-on=127.0.0.1:${services.quicPort}`]});
 result.browser={name:'Google Chrome',version:browser.version()};
 const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1440,height:1000}});
 const page=await context.newPage();const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');
 cdp.on('Network.responseReceived',({response})=>result.observations.push({url:response.url,protocol:response.protocol,address:response.remoteIPAddress,port:response.remotePort,status:response.status,securityDetails:response.securityDetails}));
 page.on('pageerror',error=>result.errors.push('JavaScript: '+error.message));
 async function test(name:string,fn:()=>Promise<unknown>){const start=Date.now();try{const value=await fn();result.cases[name]={start,end:Date.now(),ok:true,value};console.log('OK navegador: '+name);}catch(error){result.cases[name]={start,end:Date.now(),ok:false,error:String(error)};result.errors.push(name+': '+error);console.log('FALLO: '+name);}}
 await test('http4',async()=>{await page.goto(String(lab!.config.http)+'/probe.html?prueba=http4-'+id);return await page.evaluate(async()=>await (window as any).lab.http());});
 await test('websocket',async()=>await page.evaluate(async()=>await (window as any).lab.websocket()));
 await test('webrtc',async()=>await page.evaluate(async()=>await (window as any).lab.webrtc()));
 await page.screenshot({path:output+'/navegador-core.png',fullPage:true});
 await test('turn',async()=>await page.evaluate(async(config)=>await (window as any).runRtc({config,duration:6000}),{iceTransportPolicy:'relay',iceServers:[{urls:`turn:127.0.0.1:${services!.turnPort}?transport=udp`,username:services!.username,credential:services!.password}]}));
 await page.screenshot({path:output+'/navegador-turn.png',fullPage:true});
 await test('ipv6',async()=>{if(!lab!.config.ipv6)throw new Error('IPv6 no disponible');await page.goto(String(lab!.config.ipv6)+'/probe.html?prueba=ipv6-'+id);return {url:page.url(),title:await page.title()};});
 await test('tls',async()=>{await page.goto(String(lab!.config.https)+'/probe.html?prueba=tls-'+id);return {url:page.url(),title:await page.title()};});
 await page.screenshot({path:output+'/navegador-tls.png',fullPage:true});
 await test('quic',async()=>{await page.goto(`https://127.0.0.1:${services!.quicPort}/?nonce=${id}`);return {url:page.url(),body:await page.locator('body').innerText()};});
 await browser.close(); browser=undefined;
 await test('dns',async()=>{
  const profile=resolve('.local/dns-profiles','suite-'+id);
  const pin=await prepareDnsProfile(profile,`${lab!.config.https}/dns-query`,lab!.certificate);
  const dnsContext=await chromium.launchPersistentContext(profile,{channel:'chrome',headless:!process.argv.includes('--headed'),ignoreHTTPSErrors:true,env:{...process.env,SSLKEYLOGFILE:output+'/claves-tls.log'},args:['--no-proxy-server',`--ignore-certificate-errors-spki-list=${pin}`,`--ssl-key-log-file=${output}/claves-tls.log`,`--log-net-log=${output}/netlog-dns.json`]});
  browser=dnsContext.browser()!;
  const dnsPage=await dnsContext.newPage();
  const dnsCdp=await dnsContext.newCDPSession(dnsPage);await dnsCdp.send('Network.enable');
  dnsCdp.on('Network.responseReceived',({response})=>result.observations.push({url:response.url,protocol:response.protocol,address:response.remoteIPAddress,port:response.remotePort,status:response.status,securityDetails:response.securityDetails}));
  const domain=`redes-${id}.redes.test`;
  await dnsPage.goto(`http://${domain}:${lab!.p4}/probe.html?prueba=dns-${id}`,{timeout:20000});
  await dnsPage.screenshot({path:output+'/navegador-dns.png',fullPage:true});
  return {domain,url:dnsPage.url(),title:await dnsPage.title()};
 });
}catch(error){result.errors.push(String(error));}
finally{
 await browser?.close();for(const capture of captures)await capture.close();await services?.close();if(lab){result.serverEvents=lab.events;await lab.close();}
 await writeFile(output+'/resultado.json',JSON.stringify(result,null,2));
 const manifest:Record<string,string>={};for(const file of ['resultado.json','trafico-local.pcapng','trafico-dns.pcapng','claves-tls.log','netlog.json']){try{manifest[file]=createHash('sha256').update(await readFile(output+'/'+file)).digest('hex');}catch{}}
 await writeFile(output+'/manifest.json',JSON.stringify(manifest,null,2));
 const report=await validate(output);console.log(`Verificación: ${report.passed}/15. Evidencias: ${output}`);if(report.passed!==15||result.errors.length)process.exitCode=1;
}
