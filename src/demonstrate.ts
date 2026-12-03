import { randomBytes } from 'node:crypto';
import { findProtocol } from './protocols.js';
import { runIndividual } from './individual.js';
const protocol=findProtocol((process.argv[2] || '').toLowerCase());
if(!protocol)throw new Error('Indica un protocolo del catálogo, por ejemplo: npm run demonstrate -- dns');
const id=Date.now()+'-'+randomBytes(5).toString('hex');
const result=await runIndividual(protocol,id,process.argv.includes('--headed'),(kind,text)=>console.log(`[${kind}] ${text}`));
console.log(JSON.stringify({protocol:result.result.protocol,verified:result.result.verified,errors:result.result.errors,output:result.output},null,2));
if(!result.result.verified)process.exitCode=1;
