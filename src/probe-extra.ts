import { startLab } from './lab-server.js';
import { startServices } from './services.js';
import { chromium } from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const id=Date.now().toString();const output=resolve('evidencias','extra-'+id);await mkdir(output,{recursive:true});
const lab=await startLab();const services=await startServices(id,output);
const browser=await chromium.launch({channel:'chrome',args:['--no-proxy-server',`--ignore-certificate-errors-spki-list=${services.spki}`,`--origin-to-force-quic-on=127.0.0.1:${services.quicPort}`,`--log-net-log=${output}/netlog.json`,'--disable-features=WebRtcHideLocalIpsWithMdns,DnsOverHttps']});
const context=await browser.newContext({ignoreHTTPSErrors:true});const page=await context.newPage();const observations:object[]=[];
const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');cdp.on('Network.responseReceived',({response})=>observations.push({url:response.url,protocol:response.protocol,address:response.remoteIPAddress,status:response.status}));
const result:Record<string,unknown>={date:new Date().toISOString(),browser:browser.version()};
try{
 await page.goto(String(lab.config.http));
 try{result.turn=await page.evaluate(async(config)=>await (window as any).runRtc({config,duration:5000}),{iceTransportPolicy:'relay',iceServers:[{urls:`turn:127.0.0.1:${services.turnPort}?transport=udp`,username:services.username,credential:services.password}]});}catch(error){result.turnError=String(error);}
 try{await page.goto(`https://127.0.0.1:${services.quicPort}/?nonce=${id}`,{timeout:15000});result.quicBody=await page.locator('body').innerText();}catch(error){result.quicError=String(error);}
 const domain=`redes-${id}.127.0.0.1.sslip.io`;
 try{await page.goto(`http://${domain}:${lab.p4}/?prueba=dns-${id}`,{timeout:20000});result.dns={domain,url:page.url(),title:await page.title()};}catch(error){result.dnsError=String(error);}
}finally{await browser.close();await services.close();await lab.close();await writeFile(output+'/resultado.json',JSON.stringify({...result,observations,serverEvents:lab.events},null,2));console.log(output);console.log(JSON.stringify({...result,turn:result.turn?'Ver estadísticas en resultado.json':undefined,observations},null,2));}
