import { spawnSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { formatCommand, type Trace } from './trace.js';
export const fields=['frame.number','frame.time_epoch','frame.protocols','ip.src','ip.dst','ipv6.src','ipv6.dst','tcp.srcport','tcp.dstport','tcp.flags.syn','tcp.flags.ack','udp.srcport','udp.dstport','http.request.uri','http.request_in','http.response.code','http.request.method','tls.handshake.type','dtls.handshake.type','stun.type','stun.type.method','stun.type.class','quic.version','websocket.opcode','dns.qry.name','dns.flags.response','dns.a','dns.aaaa','udp.payload','tcp.stream','udp.stream'];
export type Packet=Record<string,string>;
export async function analyze(path:string,keylog:string,decodeAs:string[]=[],trace?:Trace){
 const args=['-r',path,'-o',`tls.keylog_file:${keylog}`,...decodeAs.flatMap(value=>['-d',value]),'-T','fields','-E','header=y','-E','occurrence=f',...fields.flatMap(field=>['-e',field])];
 trace?.('command',formatCommand('tshark',args));
 const result=spawnSync('tshark',args,{encoding:'utf8',timeout:60000,maxBuffer:32_000_000});
 if(result.stderr.trim()) trace?.('stderr',result.stderr.trim());
 trace?.('stdout',result.stdout.split('\n').slice(0,7).join('\n'));
 if(result.status!==0)throw new Error('TShark: '+result.stderr);
 await writeFile(path+'.tsv',result.stdout);
 const lines=result.stdout.trimEnd().split('\n');const header=lines.shift()!.split('\t');
 return lines.filter(Boolean).map(line=>Object.fromEntries(line.split('\t').map((value,i)=>[header[i]!,value]))) as Packet[];
}
