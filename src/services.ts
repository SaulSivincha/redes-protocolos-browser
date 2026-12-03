import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer, connect } from 'node:net';
import { once } from 'node:events';
import { randomBytes, createHash, X509Certificate } from 'node:crypto';
import { formatCommand, type Trace } from './trace.js';
const exec=promisify(execFile);
export const images={caddy:'caddy@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0',turn:'coturn/coturn@sha256:ccdbc51e6f072130b0fc9eebda21f8d026d0a25581746c52557e887818011a3f'};
async function freePort(){const server=createServer();server.listen(0,'127.0.0.1');await once(server,'listening');const port=(server.address() as {port:number}).port;await new Promise<void>(done=>server.close(()=>done()));return port;}
async function waitPort(port:number){for(let i=0;i<60;i++){const ok=await new Promise<boolean>(done=>{const socket=connect(port,'127.0.0.1');socket.once('connect',()=>{socket.destroy();done(true);});socket.once('error',()=>done(false));});if(ok)return;await new Promise(done=>setTimeout(done,100));}throw new Error('Servicio no disponible en puerto '+port);}
export async function startServices(id:string,output:string,trace?:Trace){
 const dir=resolve('.local/services',id);await mkdir(dir,{recursive:true});
 const cert=await readFile('.local/certs/cert.pem');const key=await readFile('.local/certs/key.pem');
 await writeFile(dir+'/cert.pem',cert);await writeFile(dir+'/key.pem',key);
 const spki=createHash('sha256').update(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
 const quicPort=await freePort(),turnPort=await freePort();
 await writeFile(dir+'/Caddyfile',`{\n admin off\n auto_https off\n servers {\n  protocols h1 h2 h3\n }\n}\nhttps://127.0.0.1:${quicPort} {\n bind 127.0.0.1\n tls /lab/cert.pem /lab/key.pem\n respond "redes-quic {http.request.uri}"\n}\n`);
 const username='redes',password=randomBytes(20).toString('hex');
 const names:string[]=[];
 async function run(name:string,args:string[]){trace?.('command',formatCommand('docker',['run','--detach','--rm','--network','host','--name',name,...args]));const result=await exec('docker',['run','--detach','--rm','--network','host','--name',name,...args],{timeout:120000});names.push(name);trace?.('stdout',result.stdout.trim());return result.stdout.trim();}
 async function close(){for(const name of names){try{const logs=await exec('docker',['logs',name],{timeout:15000,maxBuffer:2_000_000});await writeFile(`${output}/${name.includes('turn')?'turn':'quic'}-servidor.log`,logs.stdout+logs.stderr);}catch{}try{await exec('docker',['stop','--time','2',name],{timeout:15000});}catch{}}}
 try{
  await run('redes-quic-'+id,['--mount',`type=bind,source=${dir},target=/lab,readonly`,images.caddy,'caddy','run','--config','/lab/Caddyfile','--adapter','caddyfile']);
  await run('redes-turn-'+id,[images.turn,'-n','--listening-ip=127.0.0.1','--relay-ip=127.0.0.1',`--listening-port=${turnPort}`,'--min-port=55100','--max-port=55130','--realm=redes.local',`--user=${username}:${password}`,'--lt-cred-mech','--no-tls','--no-cli','--allow-loopback-peers','--no-multicast-peers','--fingerprint','--log-file=stdout','--relay-threads=1']);
  await Promise.all([waitPort(quicPort),waitPort(turnPort)]);
  return{quicPort,turnPort,spki,username,password,images,close};
 }catch(error){await close();throw error;}
}
