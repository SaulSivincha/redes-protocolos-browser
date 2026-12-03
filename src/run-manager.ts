import { randomBytes } from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
const execute = promisify(execFile);
import { readFile, writeFile } from 'node:fs/promises';
import { protocols, findProtocol } from './protocols.js';
import { runIndividual } from './individual.js';
import { type LabApiHandler, type LabRequest, type LabResponse } from './lab-server.js';
import { formatCommand, type Trace } from './trace.js';

type Event = { sequence: number; time: string; kind: Parameters<Trace>[0]; text: string };
type Job = {
  id: string; protocol: string; state: 'running' | 'verified' | 'incomplete' | 'failed';
  stage: string; events: Event[]; started: string; ended?: string;
  evidence?: Awaited<ReturnType<typeof runIndividual>>;
};
export function createRunManager(origin: string) {
  const token = randomBytes(32).toString('hex');
  const jobs = new Map<string, Job>();
  const allowedOrigins = new Set([origin, origin.replace('127.0.0.1', 'localhost')]);
  const allowedHosts = new Set([...allowedOrigins].map(value => new URL(value).host));
  let active: Job | undefined;
  let pending: Promise<void> | undefined;
  let closing = false;
  function json(res: LabResponse, code: number, value: unknown) {
    res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
    res.end(JSON.stringify(value));
  }
  async function body(req: LabRequest) {
    let data = '';
    for await (const chunk of req) {
      data += chunk.toString();
      if (data.length > 8192) throw new Error('Solicitud demasiado grande.');
    }
    return data ? JSON.parse(data) : {};
  }
  function emit(job: Job, kind: Event['kind'], text: string) {
    job.events.push({ sequence: job.events.length, time: new Date().toISOString(), kind, text: text.length > 12000 ? text.slice(0, 12000) + '\n[Salida recortada; los datos completos están en la evidencia.]' : text });
    if (kind === 'stage') job.stage = text;
  }
  function view(job: Job) {
    return {
      id: job.id, protocol: job.protocol, state: job.state, stage: job.stage,
      events: job.events, started: job.started, ended: job.ended,
      result: job.evidence?.result,
      artifacts: job.evidence ? {
        capture: `/api/runs/${job.id}/files/captura.pcapng`,
        screenshot: `/api/runs/${job.id}/files/navegador.png`,
        report: `/api/runs/${job.id}/files/validacion.json`,
        fields: `/api/runs/${job.id}/files/campos-tshark.tsv`,
      } : undefined,
    };
  }
  const handle: LabApiHandler = async (req, res, url) => {
    if (url.pathname !== '/api/session' && !url.pathname.startsWith('/api/runs')) return false;
    if (!allowedHosts.has(req.headers.host || '') || (req.headers.origin && !allowedOrigins.has(req.headers.origin))) {
      json(res, 403, { error: 'Esta operación sólo está disponible desde la página local del laboratorio.' }); return true;
    }
    if (url.pathname === '/api/session' && req.method === 'GET') {
      json(res, 200, { token, protocols, active: active?.id || null }); return true;
    }
    if (req.method !== 'GET' && req.headers['x-lab-token'] !== token) {
      json(res, 403, { error: 'La sesión del laboratorio cambió. Recarga la página.' }); return true;
    }
    try {
      if (url.pathname === '/api/runs' && req.method === 'POST') {
        const input = await body(req);
        const protocol = findProtocol(input.protocol);
        if (!protocol) { json(res, 400, { error: 'Elige uno de los 15 protocolos disponibles.' }); return true; }
        if (closing) { json(res, 503, { error: 'El laboratorio se está cerrando.' }); return true; }
        if (active) { json(res, 409, { error: 'Ya hay una prueba en ejecución. Espera su resultado.', active: active.id }); return true; }
        const id = Date.now() + '-' + randomBytes(5).toString('hex');
        const job: Job = { id, protocol: protocol.name, state: 'running', stage: 'Preparando la prueba', events: [], started: new Date().toISOString() };
        active = job; jobs.set(id, job);
        pending = (async () => {
          try {
            job.evidence = await runIndividual(protocol, id, input.visible !== false, (kind, text) => emit(job, kind, text));
            job.state = job.evidence.result.verified ? 'verified' : job.evidence.result.errors.length ? 'failed' : 'incomplete';
          } catch (error) {
            job.state = 'failed'; emit(job, 'stderr', String(error));
          } finally {
            job.ended = new Date().toISOString(); job.stage = job.state === 'verified' ? 'Verificación completa' : 'Prueba finalizada con incidencias';
            try { if (job.evidence) await writeFile(job.evidence.output + '/comandos.json', JSON.stringify(job.events, null, 2)); }
            catch(error) { emit(job,'stderr','No se pudo guardar el registro de comandos: '+String(error)); }
            finally { active = undefined; }
          }
        })();
        json(res, 202, view(job)); return true;
      }
      const match = /^\/api\/runs\/([0-9]+-[a-f0-9]+)(?:\/(.*))?$/.exec(url.pathname);
      const job = match ? jobs.get(match[1]!) : undefined;
      if (!job) { json(res, 404, { error: 'No existe esa ejecución en esta sesión del laboratorio.' }); return true; }
      if (!match![2] && req.method === 'GET') { json(res, 200, view(job)); return true; }
      if (match![2] === 'wireshark' && req.method === 'POST') {
        if (!job.evidence || job.state === 'running') { json(res, 409, { error: 'Espera a que termine la captura.' }); return true; }
        await readFile(job.evidence.capturePath);
        const args = ['-r', job.evidence.capturePath, ...job.evidence.wiresharkArgs, ...(job.evidence.result.filter ? ['-Y', job.evidence.result.filter] : [])];
        if(job.evidence.result.filter) await execute('tshark',['-r',job.evidence.capturePath,'-Y',job.evidence.result.filter,'-T','fields','-e','frame.number'],{timeout:15000});
        emit(job, 'command', formatCommand('wireshark', args));
        await new Promise<void>((done, reject) => {
          const process = spawn('wireshark', args, { detached: true, stdio: 'ignore' });
          process.once('error', reject); process.once('spawn', () => { process.unref(); done(); });
        });
        json(res, 200, { message: 'Se inició Wireshark con la captura y las tramas de esta prueba.' }); return true;
      }
      const file = /^files\/(captura\.pcapng|navegador\.png|validacion\.json|campos-tshark\.tsv)$/.exec(match![2] || '');
      if (file && req.method === 'GET' && job.evidence) {
        const name = file[1]!;
        const path = name === 'captura.pcapng' ? job.evidence.capturePath : name === 'campos-tshark.tsv' ? job.evidence.capturePath + '.tsv' : job.evidence.output + '/' + name;
        const content = await readFile(path);
        res.writeHead(200, {
          'content-type': name.endsWith('.png') ? 'image/png' : name.endsWith('.json') ? 'application/json' : 'application/octet-stream',
          'cache-control': 'no-store',
          ...(name.endsWith('.png') ? {} : { 'content-disposition': `attachment; filename="${job.protocol}-${name}"` }),
        });
        res.end(content); return true;
      }
      json(res, 405, { error: 'Operación no disponible.' }); return true;
    } catch (error) { json(res, 400, { error: error instanceof Error ? error.message : String(error) }); return true; }
  };
  return { handle, async close() { closing = true; await pending; } };
}
