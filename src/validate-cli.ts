import { validate } from './validate.js';
import { readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const last=(await readdir('evidencias')).filter(name=>name.startsWith('verificacion-')).sort().at(-1);
const dir=process.argv[2]||(last?'evidencias/'+last:undefined);
if(!dir)throw new Error('Ejecuta primero npm run verify, o indica la carpeta de evidencias.');
const report=await validate(resolve(dir));console.log(`${report.passed}/15 verificados. ${resolve(dir)}/VALIDACION.md`);
if(report.passed!==15||report.executionErrors?.length)process.exitCode=1;
