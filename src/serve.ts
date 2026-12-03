import { startLab, type LabApiHandler } from './lab-server.js';
import { createRunManager } from './run-manager.js';
const index = process.argv.indexOf('--port');
const port = Number(index >= 0 ? process.argv[index + 1] : process.env.LAB_PORT || 4173);
let handler: LabApiHandler | undefined;
const lab = await startLab(port, async (req, res, url) => handler ? handler(req, res, url) : false);
const manager = createRunManager(String(lab.config.http));
handler = manager.handle;
console.log(`Laboratorio: ${lab.config.http}`);
console.log('Pruebas individuales: 15 protocolos, captura real y apertura en Wireshark.');
let closing = false;
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, async () => {
  if (closing) return;
  closing = true;
  await manager.close();
  await lab.close();
  process.exit(0);
});
