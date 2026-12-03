import { spawnSync } from 'node:child_process';
import { captureSpec } from './capture.js';
import { mkdir, writeFile } from 'node:fs/promises';

const checks = [
  ['node', ['--version']],
  ['npm', ['--version']],
  ['git', ['--version']],
  ['google-chrome-stable', ['--version']],
  ['openssl', ['version']],
  ['tshark', ['--version']],
  ['dumpcap', ['-D']],
  ['wireshark', ['--version']],
] as const;
const results = checks.map(([command, args]) => {
  let spec;
  try { spec = command === 'dumpcap' ? captureSpec([...args]) : {command, args: [...args]}; }
  catch (error) { return {command, ok: false, status: null, output: '', error: String(error)}; }
  const result = spawnSync(spec.command, spec.args, { encoding: 'utf8', timeout: 15_000 });
  return {
    command,
    ok: !result.error && result.status === 0,
    status: result.status,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`.trim(),
    error: result.error?.message,
  };
});
await mkdir('.local', { recursive: true });
await writeFile('.local/doctor.json', JSON.stringify({ date: new Date().toISOString(), results }, null, 2));
for (const check of results) console.log(`${check.ok ? 'OK' : 'PENDIENTE'} ${check.command}: ${check.output.split('\n')[0] || check.error}`);
console.log('Detalle: .local/doctor.json');
if (results.some(result => !result.ok)) process.exitCode = 1;
