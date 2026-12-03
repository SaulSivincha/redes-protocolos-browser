import { startLab } from './lab-server.js';
const port=Number(process.env.LAB_PORT || 4173);
const lab=await startLab(port);
console.log(`Laboratorio: ${lab.config.http}`);
console.log(`IPv6: ${lab.config.ipv6}`);
console.log(`HTTPS / HTTP2: ${lab.config.https}`);
let closing=false;
for(const signal of ['SIGINT','SIGTERM'] as const)process.on(signal,async()=>{if(closing)return;closing=true;await lab.close();process.exit(0);});
