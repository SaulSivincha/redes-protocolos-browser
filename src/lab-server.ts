import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createSecureServer, type Http2ServerRequest, type Http2ServerResponse } from 'node:http2';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { WebSocketServer } from 'ws';

export async function startLab(preferredPort=0) {
  const root=resolve('public');
  const events: object[]=[];
  let config:Record<string, unknown>={};
  const handler=async(req:IncomingMessage|Http2ServerRequest,res:{writeHead(code:number,headers?:Record<string,string>):unknown;end(body?:string|Uint8Array):unknown})=>{
    const url=new URL(req.url || '/', 'http://localhost');
    const headers:Record<string,string>={'cache-control':'no-store','access-control-allow-origin':'*','timing-allow-origin':'*'};
    events.push({date:new Date().toISOString(),url:req.url,method:req.method,httpVersion:req.httpVersion,remoteAddress:req.socket.remoteAddress});
    try {
      if(url.pathname==='/api/config'){res.writeHead(200,{...headers,'content-type':'application/json'});res.end(JSON.stringify(config));return;}
      if(url.pathname==='/api/echo'){res.writeHead(200,{...headers,'content-type':'application/json'});res.end(JSON.stringify({nonce:url.searchParams.get('nonce'),httpVersion:req.httpVersion,remoteAddress:req.socket.remoteAddress,date:new Date().toISOString()}));return;}
      const file=resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
      if(!file.startsWith(root+sep)){res.writeHead(403);res.end('Ruta no permitida');return;}
      const type:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
      const body=await readFile(file);res.writeHead(200,{...headers,'content-type':type[extname(file)] || 'application/octet-stream'});res.end(body);
    }catch{res.writeHead(404,{'content-type':'text/plain; charset=utf-8'});res.end('Recurso no encontrado');}
  };
  await mkdir('.local/certs',{recursive:true});
  const cert=spawnSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout','.local/certs/key.pem','-out','.local/certs/cert.pem','-days','2','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1'],{encoding:'utf8'});
  if(cert.status!==0)throw new Error('No se pudo generar certificado: '+cert.stderr);
  const http4=createServer(handler),http6=createServer(handler);
  const https=createSecureServer({key:await readFile('.local/certs/key.pem'),cert:await readFile('.local/certs/cert.pem'),allowHTTP1:true},handler);
  const socket=new WebSocketServer({server:http4});
  socket.on('connection',client=>client.on('message',message=>client.send(message.toString())));
  async function listen(server:typeof http4|typeof https,host:string,port=0){server.listen(port,host);await once(server,'listening');return (server.address() as AddressInfo).port;}
  try {
    const p4=await listen(http4,'127.0.0.1',preferredPort);
    let p6:number|undefined;try{p6=await listen(http6,'::1');}catch{ /* IPv6 se informa como no disponible. */ }
    const ps=await listen(https,'127.0.0.1');
    config={http:`http://127.0.0.1:${p4}`,ipv6:p6?`http://[::1]:${p6}`:null,https:`https://127.0.0.1:${ps}`,websocket:`ws://127.0.0.1:${p4}`,ports:{p4,p6,ps}};
    return {config,events,http4,http6,https,p4,p6,ps,async close(){
      for(const client of socket.clients)client.terminate();socket.close();
      for(const server of [http4,http6,https]){if('closeAllConnections' in server)server.closeAllConnections();if(server.listening)await new Promise<void>(done=>server.close(()=>done()));}
    }};
  }catch(error){socket.close();http4.close();http6.close();https.close();throw error;}
}
