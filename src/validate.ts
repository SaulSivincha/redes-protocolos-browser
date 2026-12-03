import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { analyze, type Packet } from './analyze.js';
import type { Trace } from './trace.js';

export async function validate(dir:string,options:{only?:string[];trace?:Trace}={}){
 const data=JSON.parse(await readFile(dir+'/resultado.json','utf8'));
 const manifest=JSON.parse(await readFile(dir+'/manifest.json','utf8'));const issues:string[]=[];
 for(const [file,expected] of Object.entries(manifest)){
  try{const actual=createHash('sha256').update(await readFile(dir+'/'+file)).digest('hex');if(actual!==expected)issues.push('Integridad no coincide: '+file);}catch{issues.push('Falta archivo del manifiesto: '+file);}
 }
 let packets:Packet[]=[],dnsPackets:Packet[]=[];
 if(!options.only || options.only.some(name=>name!=='DNS')) try{packets=await analyze(dir+'/trafico-local.pcapng',dir+'/claves-tls.log',[`tcp.port==${data.config.ports.p4},http`,...(data.config.ports.p6?[`tcp.port==${data.config.ports.p6},http`]:[]),`tcp.port==${data.config.ports.ps},tls`,`udp.port==${data.services.quicPort},quic`],options.trace);}catch(error){issues.push(String(error));}
 if(!options.only || options.only.includes('DNS')) try{dnsPackets=await analyze(dir+'/trafico-dns.pcapng',dir+'/claves-tls.log',data.dnsMode?[`tcp.port==${data.config.ports.ps},tls`]:[],options.trace);}catch(error){issues.push(String(error));}
 const required=['resultado.json',...(!options.only||options.only.some(name=>name!=='DNS')?['trafico-local.pcapng']:[]),...(!options.only||options.only.includes('DNS')?['trafico-dns.pcapng']:[])];
 const integrity=issues.length===0&&required.every(file=>!!manifest[file]);
 const c=data.cases||{},obs=data.observations||[];
 const rtc=c.webrtc?.value,turn=c.turn?.value;
 const flag=(value:string|undefined,expected:boolean)=>expected?['1','true'].includes(value?.toLowerCase()||''):['0','false'].includes(value?.toLowerCase()||'');
 const protocol=(p:Packet,name:string)=>p['frame.protocols']?.split(':').includes(name);
 const port=(p:Packet,name:string,value:number)=>p[name]===String(value);
 const inCase=(p:Packet,name:string)=>Number(p['frame.time_epoch'])*1000>=c[name]?.start-300&&Number(p['frame.time_epoch'])*1000<=c[name]?.end+300;
 const localPort=(p:Packet,n:number)=>port(p,'tcp.srcport',n)||port(p,'tcp.dstport',n);
 const httpRequest=packets.find(p=>p['http.request.uri']?.includes(c.http4?.value?.nonce)&&p['http.request.method']==='GET');
 const httpStream=httpRequest?.['tcp.stream'];
 const stream=packets.filter(p=>httpStream!==undefined&&p['tcp.stream']===httpStream);
 const httpResponses=stream.filter(p=>p['http.request_in']===httpRequest?.['frame.number']&&p['http.response.code']==='200');
 const ip6=packets.filter(p=>p['http.request.uri']?.includes('ipv6-'+data.id)&&!!p['ipv6.src']);
 const tls=packets.filter(p=>localPort(p,data.config?.ports?.ps)&&protocol(p,'tls'));
 const ws=packets.filter(p=>localPort(p,data.config?.ports?.p4)&&protocol(p,'websocket'));
 const candidates=rtc?.statsA?.filter((s:any)=>s.type==='local-candidate'||s.type==='remote-candidate')||[];
 const ports=new Set(candidates.map((s:any)=>String(s.port)));
 const rtcPackets=packets.filter(p=>inCase(p,'webrtc')&&ports.has(p['udp.srcport'])&&ports.has(p['udp.dstport']));
 const dtls=rtcPackets.filter(p=>protocol(p,'dtls'));
 const stun=rtcPackets.filter(p=>Number(p['stun.type.method'])===1);
 const udp=rtcPackets.filter(p=>protocol(p,'udp'));
 const transport=rtc?.statsA?.find((s:any)=>s.type==='transport');
 const outbound=rtc?.statsA?.filter((s:any)=>s.type==='outbound-rtp'&&s.packetsSent>0)||[];
 const mediaSSRC=new Set(outbound.map((s:any)=>s.ssrc));
 const payload=(p:Packet)=>Buffer.from((p['udp.payload']||'').replaceAll(':',''),'hex');
 const srtp=rtcPackets.filter(p=>{const b=payload(p);return b.length>22&&(b[0]!>>6)===2&&mediaSSRC.has(b.readUInt32BE(8));});
 const srtcp=rtcPackets.filter(p=>{const b=payload(p);return b.length>22&&(b[0]!>>6)===2&&[200,201,205,206].includes(b[1]!)&&(b.readUInt32BE(b.length-14)>>>31)===1;});
 const turnPackets=packets.filter(p=>port(p,'udp.srcport',data.services?.turnPort)||port(p,'udp.dstport',data.services?.turnPort));
 const alloc=turnPackets.filter(p=>Number(p['stun.type.method'])===3);
 const quic=packets.filter(p=>(port(p,'udp.srcport',data.services?.quicPort)||port(p,'udp.dstport',data.services?.quicPort))&&protocol(p,'quic'));
 const dns=dnsPackets.filter(p=>p['dns.qry.name']===c.dns?.value?.domain);
 const selectedTransport=turn?.statsA?.find((s:any)=>s.type==='transport');
 const selectedPair=turn?.statsA?.find((s:any)=>s.id===selectedTransport?.selectedCandidatePairId);
 const selectedLocal=turn?.statsA?.find((s:any)=>s.id===selectedPair?.localCandidateId);
 const selectedRemote=turn?.statsA?.find((s:any)=>s.id===selectedPair?.remoteCandidateId);
 type Row={protocol:string;verified:boolean;browser:boolean;packets:boolean;criteria:string;evidence:string;frames:string[];limitation?:string};
 const rows:Row[]=[];
 function add(name:string,browser:boolean,traffic:boolean,criteria:string,items:Packet[],evidence:string,limitation?:string){rows.push({protocol:name,verified:integrity&&browser&&traffic,browser:!!browser,packets:!!traffic,criteria,evidence,frames:items.slice(0,6).map(p=>p['frame.number']!),limitation});}
 add('HTTP',c.http4?.ok&&c.http4.value.status===200,!!httpRequest&&httpResponses.length>0,'GET con nonce y respuesta 200 en el mismo flujo TCP',httpRequest?[httpRequest,...httpResponses]:[],'cases.http4; trafico-local.pcapng');
 add('DNS',c.dns?.ok&&obs.some((o:any)=>o.url===c.dns.value.url&&o.address==='127.0.0.1'),dns.some(p=>flag(p['dns.flags.response'],false))&&dns.some(p=>flag(p['dns.flags.response'],true)&&p['dns.a']==='127.0.0.1'),'Consulta y respuesta A del nombre único solicitado por Chrome',dns,'cases.dns; trafico-dns.pcapng',data.dnsMode?'DNS viaja por HTTPS hacia el resolvedor local; TShark usa únicamente las claves del perfil temporal para leer la consulta.':'La resolución usa la pila DNS del navegador/sistema. Se documenta su asociación con la navegación, no una API DNS de JavaScript.');
 add('TCP',!!c.http4?.ok,stream.some(p=>flag(p['tcp.flags.syn'],true)&&flag(p['tcp.flags.ack'],false))&&stream.some(p=>flag(p['tcp.flags.syn'],true)&&flag(p['tcp.flags.ack'],true)),'SYN y SYN/ACK del flujo HTTP correlacionado',stream.filter(p=>flag(p['tcp.flags.syn'],true)),'cases.http4; trafico-local.pcapng');
 add('UDP',!!c.webrtc?.ok&&candidates.some((s:any)=>s.protocol==='udp'),udp.length>0,'Candidatos WebRTC sobre UDP y datagramas en sus puertos',udp,'cases.webrtc.value.statsA; trafico-local.pcapng');
 add('IPv4',c.http4?.ok&&c.http4.value.direccion==='127.0.0.1',!!httpRequest?.['ip.src'],'Dirección del navegador/servidor y cabecera IPv4 de la solicitud',[...(httpRequest?[httpRequest]:[])],'cases.http4; trafico-local.pcapng');
 add('IPv6',c.ipv6?.ok&&obs.some((o:any)=>o.url===c.ipv6.value.url&&/::1/.test(o.address)),ip6.length>0,'Navegación a ::1 y cabecera IPv6 de esa solicitud',ip6,'cases.ipv6; trafico-local.pcapng','Prueba sobre loopback IPv6; no demuestra acceso IPv6 a Internet.');
 add('TLS',c.tls?.ok&&obs.some((o:any)=>o.url===c.tls.value.url&&o.securityDetails?.protocol?.startsWith('TLS')),tls.some(p=>p['tls.handshake.type']==='1'),'Negociación TLS observada por Chrome y ClientHello en su puerto',tls.filter(p=>p['tls.handshake.type']),'cases.tls; observations; trafico-local.pcapng','Certificado autofirmado aceptado sólo por el Chrome temporal del laboratorio.');
 add('WebSocket',c.websocket?.ok&&c.websocket.value.sent===c.websocket.value.received,ws.length>0,'Eco exacto de mensaje único y tramas WebSocket del servidor local',ws,'cases.websocket; trafico-local.pcapng');
 add('QUIC',c.quic?.ok&&c.quic.value.body.includes(data.id)&&obs.some((o:any)=>o.url===c.quic.value.url&&o.protocol==='h3'),quic.some(p=>!!p['quic.version']),'Chrome negocia h3; captura contiene QUIC en el puerto de Caddy',quic,'cases.quic; observations; trafico-local.pcapng','HTTP/3 complementa la evidencia de QUIC; no se suma como otro HTTP al conteo de 15.');
 add('STUN',rtc?.connectionState==='connected',stun.some(p=>Number(p['stun.type'])===1)&&stun.some(p=>Number(p['stun.type'])===0x101),'Binding Request y Success Response en la sesión ICE del navegador',stun,'cases.webrtc.value.statsA; trafico-local.pcapng');
 add('TURN',c.turn?.ok&&turn.sent===turn.received&&selectedLocal?.candidateType==='relay'&&selectedRemote?.candidateType==='relay',alloc.some(p=>Number(p['stun.type'])===3)&&alloc.some(p=>Number(p['stun.type'])===0x103),'Asignación TURN y transporte seleccionado con relay en ambos extremos',alloc,'cases.turn.value.statsA; trafico-local.pcapng','TURN usa formato STUN para Allocate; una etiqueta STUN sola no se cuenta como TURN.');
 add('DTLS',rtc?.dtlsState==='connected',dtls.some(p=>!!p['dtls.handshake.type']),'DTLS conectado en Chrome y mensajes de negociación en sus puertos',dtls.filter(p=>p['dtls.handshake.type']),'cases.webrtc.value; trafico-local.pcapng');
 add('SCTP',rtc?.sctpState==='connected'&&rtc.sent===rtc.received&&/a=sctp-port:/m.test(rtc.localSdp),dtls.length>0,'RTCSctpTransport conectado y mensaje entregado sobre el transporte DTLS capturado',dtls,'cases.webrtc.value.sctpState/sent/received/localSdp; trafico-local.pcapng','La presencia de SCTP se verifica en la API del navegador y la entrega real; no se afirma haber descifrado SCTP en Wireshark.');
 add('SRTP',transport?.srtpCipher==='SRTP_AES128_CM_HMAC_SHA1_80'&&rtc?.statsB?.some((s:any)=>s.type==='inbound-rtp'&&mediaSSRC.has(s.ssrc)&&s.packetsReceived>0),srtp.length>0,'Cifrado SRTP negociado, recepción de vídeo y SSRC coincidente en cabecera RTP visible',srtp,'cases.webrtc.value.statsA/statsB; trafico-local.pcapng','El contenido multimedia permanece cifrado; no se confunde el perfil SRTP con un segundo protocolo RTP.');
 add('SRTCP',transport?.srtpCipher==='SRTP_AES128_CM_HMAC_SHA1_80'&&rtc?.statsA?.some((s:any)=>s.type==='remote-inbound-rtp'&&s.roundTripTimeMeasurements>0),srtcp.length>0,'Informes RTCP recibidos y paquetes de control con índice SRTCP y bit E activo',srtcp,'cases.webrtc.value.statsA; trafico-local.pcapng','Se valida la estructura protegida con etiqueta HMAC-SHA1 de 80 bits del perfil negociado; no se descifra el informe.');
 const selected=options.only?rows.filter(row=>options.only!.includes(row.protocol)):rows;
 const report={date:new Date().toISOString(),browser:data.browser,passed:selected.filter(row=>row.verified).length,total:selected.length,integrity,issues,executionErrors:data.errors,rows:selected};
 await writeFile(dir+'/validacion.json',JSON.stringify(report,null,2));
 const md=['# Validación de protocolos','',`Resultado: **${report.passed}/${report.total}**. Integridad de los archivos: **${integrity?'correcta':'pendiente o incorrecta'}**.`,'',`Navegador: ${data.browser?.name||'sin ejecutar'} ${data.browser?.version||''}.`,'','| Protocolo | Resultado | Criterio | Evidencia |','|---|---|---|---|',...selected.map(row=>`| ${row.protocol} | ${row.verified?'Verificado':'Pendiente'} | ${row.criteria} | ${row.evidence}; tramas ${row.frames.join(', ')||'no disponibles'} |`),'','## Límites de la evidencia','',...selected.filter(row=>row.limitation).map(row=>`- **${row.protocol}:** ${row.limitation}`),'','## Incidencias','',...[...issues,...(data.errors||[])].map(error=>'- '+error),'','La validación exige evidencias del navegador y del tráfico. Las tramas se refieren al archivo indicado en cada fila. Los hashes detectan cambios respecto del manifiesto de esta ejecución; no son una firma de autoría.',''];
 await writeFile(dir+'/VALIDACION.md',md.join('\n'));
 return report;
}
