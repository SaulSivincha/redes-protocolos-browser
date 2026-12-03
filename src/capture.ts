import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { userInfo } from 'node:os';
import { once } from 'node:events';
import { writeFile } from 'node:fs/promises';
import { formatCommand, type Trace } from './trace.js';
export function captureSpec(args:string[]){
 const direct=spawnSync('dumpcap',['--version'],{encoding:'utf8'});
 if(!direct.error)return{command:'dumpcap',args};
 const group=spawnSync('getent',['group','wireshark'],{encoding:'utf8'}).stdout?.trim().split(':')[3]?.split(',')||[];
 if(group.includes(userInfo().username)){
  const quote=(value:string)=>"'"+value.replaceAll("'","'\\''")+"'";
  return{command:'newgrp',args:['wireshark','-c',['dumpcap',...args].map(quote).join(' ')]};
 }
 throw new Error('Tu usuario no tiene acceso a dumpcap. Ejecuta sudo usermod -aG wireshark '+userInfo().username+'. El ejecutor puede usar el grupo nuevo sin reiniciar Chrome ni ejecutar Node como root.');
}
export async function startCapture(path:string,iface:string,filter:string,trace?:Trace){
 const spec=captureSpec(['-i',iface,'-f',filter,'-a','duration:90','-w',path]);
 trace?.('command',formatCommand(spec.command,spec.args));
 const process:ChildProcess=spawn(spec.command,spec.args,{detached:true});let log='';
 process.stderr?.on('data',chunk=>{log+=chunk.toString();trace?.('stderr',chunk.toString().trim());});let error:Error|undefined;process.on('error',value=>{error=value;});
 const deadline=Date.now()+10000;
 while(!log.includes('Capturing on')&&process.exitCode===null&&!error&&Date.now()<deadline)await new Promise(done=>setTimeout(done,100));
 if(!log.includes('Capturing on')){if(process.pid){try{globalThis.process.kill(-process.pid,'SIGTERM');}catch{}}throw new Error('Captura no iniciada: '+(error?.message||log));}
 return{path,iface,filter,async close(){if(process.exitCode===null&&process.signalCode===null){const exit=once(process,'exit');if(process.pid){try{globalThis.process.kill(-process.pid,'SIGINT');}catch{}}await Promise.race([exit,new Promise(done=>setTimeout(done,4000))]);if(process.exitCode===null&&process.signalCode===null)if(process.pid){try{globalThis.process.kill(-process.pid,'SIGTERM');}catch{}}}await writeFile(path+'.log',log);}};
}
