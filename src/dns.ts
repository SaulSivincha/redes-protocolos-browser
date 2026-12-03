import { mkdir, writeFile } from 'node:fs/promises';
import { createHash, X509Certificate } from 'node:crypto';

/** Resolvedor autoritativo mínimo del dominio reservado redes.test para el laboratorio. */
export function answerDns(query: Buffer) {
  if (query.length < 17 || query.readUInt16BE(4) !== 1) throw new Error('Consulta DNS no válida.');
  let offset = 12;
  const labels: string[] = [];
  while (query[offset]) {
    const length = query[offset++]!;
    if (length > 63 || offset + length >= query.length) throw new Error('Nombre DNS no válido.');
    labels.push(query.subarray(offset, offset + length).toString('ascii'));
    offset += length;
  }
  offset++;
  if (offset + 4 > query.length) throw new Error('Pregunta DNS incompleta.');
  const name = labels.join('.').toLowerCase();
  const type = query.readUInt16BE(offset);
  const local = name.endsWith('.redes.test');
  const answer = local && type === 1 && query.readUInt16BE(offset + 2) === 1;
  const header = Buffer.alloc(12);
  header.writeUInt16BE(query.readUInt16BE(0), 0);
  header.writeUInt16BE(0x8000 | (query.readUInt16BE(2) & 0x0100) | (local ? 0x0400 : 5), 2);
  header.writeUInt16BE(1, 4);
  header.writeUInt16BE(answer ? 1 : 0, 6);
  const record = Buffer.from('c00c000100010000000000047f000001', 'hex');
  return { name, type, body: Buffer.concat([header, query.subarray(12, offset + 4), ...(answer ? [record] : [])]) };
}

export async function prepareDnsProfile(path: string, resolver: string, certificate: Buffer) {
  await mkdir(path + '/Default', { recursive: true });
  const prefs = { dns_over_https: { mode: 'secure', templates: resolver }, async_dns: { enabled: true } };
  await writeFile(path + '/Local State', JSON.stringify(prefs));
  await writeFile(path + '/Default/Preferences', JSON.stringify(prefs));
  return createHash('sha256').update(new X509Certificate(certificate).publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
}
