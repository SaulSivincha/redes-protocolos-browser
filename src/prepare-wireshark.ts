import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { protocols } from './protocols.js';
const execute = promisify(execFile);
const root = process.cwd();
const argument = (name: string) => { const index = process.argv.indexOf(name); return index < 0 ? undefined : process.argv[index + 1]; };
const source = argument('--index') || '.local/individual-review/verificacion.json';
const only = argument('--only');
if (only && !protocols.some(protocol => protocol.id === only)) throw Error('Protocolo desconocido.');
const review = JSON.parse(await readFile(source, 'utf8'));
const output = resolve(argument('--output') || 'public/evidence/wireshark');
const config = resolve('.local/wireshark-prepared-profile');
await mkdir(output, { recursive: true }); await mkdir(config, { recursive: true });
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const records: object[] = [];
const workspaceName = 'redes-evidencias';
const previousWorkspace = JSON.parse((await execute('hyprctl', ['activeworkspace', '-j'])).stdout).id;
const existingWindows = JSON.parse((await execute('hyprctl', ['clients', '-j'])).stdout);
if (existingWindows.some((window: any) => window.workspace?.name === workspaceName)) throw Error('El escritorio redes-evidencias debe estar vacío.');
await execute('hyprctl', ['dispatch', 'hl.dsp.focus({workspace="name:redes-evidencias"})']);
const wiresharkVersion = (await execute('wireshark', ['--version'])).stdout.split('\n')[0];
try {
for (const protocol of protocols.filter(protocol => !only || protocol.id === only)) {
  const reference = review.records.find((record: any) => record.protocol === protocol.name && record.verified);
  if (!reference || !/^\d+-[a-f0-9]+$/.test(reference.id)) throw Error('Falta una ejecución verificada de ' + protocol.name);
  const folder = resolve('evidencias', 'individual-' + reference.id);
  const data = JSON.parse(await readFile(folder + '/resultado.json', 'utf8'));
  const report = JSON.parse(await readFile(folder + '/validacion.json', 'utf8'));
  const row = report.rows.find((row: any) => row.protocol === protocol.name);
  if (!row?.verified || !report.integrity || data.errors?.length) throw Error('Evidencia incompleta: ' + protocol.name);
  const manifest = JSON.parse(await readFile(folder + '/manifest.json', 'utf8'));
  // Verificar todos los originales antes de preparar una imagen derivada.
  for (const [file, expected] of Object.entries(manifest)) {
    if (file.includes('/') || file.includes('\\')) throw Error('Ruta de manifiesto no permitida.');
    if (hash(await readFile(folder + '/' + file)) !== expected) throw Error('Integridad incorrecta: ' + file);
  }
  const filename = protocol.id === 'dns' ? 'trafico-dns.pcapng' : 'trafico-local.pcapng';
  const capture = folder + '/' + filename;
  const ports = data.config.ports;
  const decode = protocol.id === 'dns' ? [`tcp.port==${ports.ps},tls`] : [
    `tcp.port==${ports.p4},http`, ...(ports.p6 ? [`tcp.port==${ports.p6},http`] : []), `tcp.port==${ports.ps},tls`,
    ...(data.services.quicPort ? [`udp.port==${data.services.quicPort},quic`] : []),
  ];
  const analysisArgs = ['-r', capture, '-o', 'tls.keylog_file:' + folder + '/claves-tls.log', ...decode.flatMap(value => ['-d', value])];
  const frames: string[] = [...row.frames];
  if (protocol.id === 'tcp') {
    const handshake = (await execute('tshark', [...analysisArgs, '-Y', `frame.number == ${frames[0]}`, '-T', 'fields', '-e', 'tcp.stream', '-e', 'tcp.srcport'])).stdout.trim().split('\t');
    const acknowledgments = (await execute('tshark', [...analysisArgs, '-Y', `tcp.stream == ${handshake[0]} && tcp.srcport == ${handshake[1]} && frame.number > ${Math.max(...frames.map(Number))} && tcp.flags.syn == 0 && tcp.flags.ack == 1 && tcp.len == 0`, '-T', 'fields', '-e', 'frame.number'])).stdout.trim().split('\n');
    if (acknowledgments[0]) frames.push(acknowledgments[0]);
  }
  const filter = `frame.number in {${frames.join(', ')}}`;
  const packetRows = (await execute('tshark', [...analysisArgs, '-Y', filter, '-T', 'fields', '-e', 'frame.number', '-e', '_ws.col.Protocol', '-e', '_ws.col.Info'], { timeout: 30000 })).stdout.trim().split('\n').map(line => {
    const [frame, name, ...info] = line.split('\t'); return { frame, protocol: name, info: info.join(' ') };
  });
  if (packetRows.length !== frames.length || packetRows.some(packet => !frames.includes(packet.frame!))) throw Error('Las tramas no coinciden: ' + protocol.name);
  // Perfil propio: no modificar preferencias ni sesiones personales de Wireshark.
  await writeFile(config + '/recent', 'gui.packet_list_show: true\ngui.tree_view_show: true\ngui.byte_view_show: true\ngui.packet_diagram_show: false\ngui.geometry_main_upper_pane: 390\ngui.geometry_main_lower_pane: 550\n');
  const args = ['--fullscreen', ...analysisArgs, '-Y', filter, '-g', frames[0]!, '-o', `gui.window_title:Laboratorio ${protocol.name} — evidencia preparada`, '-o', 'gui.qt.font_name:DejaVu Sans Mono,12,-1,5,50,0,0,0,0,0', '-o', 'gui.column.format:"No.","%m","Time","%t","Source","%s","Destination","%d","Protocol","%p","Length","%L","Info","%i"'];
  const gui = spawn('wireshark', args, { detached: true, env: { ...process.env, WIRESHARK_CONFIG_DIR: config, QT_STYLE_OVERRIDE: 'Fusion' }, stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = ''; let startupError: Error | undefined;
  gui.stderr.on('data', chunk => { stderr += chunk.toString(); }); gui.on('error', error => { startupError = error; });
  try {
    let window: any;
    for (let attempt = 0; attempt < 60; attempt++) {
      if (startupError || gui.exitCode !== null) throw Error('No se pudo abrir Wireshark: ' + (startupError?.message || stderr));
      const clients = JSON.parse((await execute('hyprctl', ['clients', '-j'])).stdout);
      window = clients.find((client: any) => client.pid === gui.pid && client.mapped && client.title.includes(filename));
      if (window) break;
      await sleep(200);
    }
    if (!window) throw Error('No apareció la ventana de Wireshark.');
    await execute('hyprctl', ['dispatch', `hl.dsp.window.fullscreen({window="address:${window.address}",mode="fullscreen",action="set"})`]);
    await sleep(1200);
    const active = JSON.parse((await execute('hyprctl', ['activewindow', '-j'])).stdout);
    if (active.pid !== gui.pid || !active.visible || active.size[0] < 1200 || active.size[1] < 700) throw Error('Wireshark debe estar visible, enfocado y ocupar al menos 1200×700. No se capturó otra aplicación.');
    if (active.workspace?.name !== workspaceName || active.fullscreen === 0) throw Error('Wireshark debe ocupar solo el escritorio de evidencias, en pantalla completa.');
    const workspaceWindows = JSON.parse((await execute('hyprctl', ['clients', '-j'])).stdout).filter((window: any) => window.workspace?.name === workspaceName);
    if (workspaceWindows.length !== 1 || workspaceWindows[0].pid !== gui.pid) throw Error('Hay otra ventana en el escritorio de captura.');
    if (!active.title.includes(filename)) throw Error('Archivo de ventana inesperado.');
    const image = protocol.id + '.png';
    await execute('grim', ['-g', `${active.at[0]},${active.at[1]} ${active.size[0]}x${active.size[1]}`, output + '/' + image]);
    const after = JSON.parse((await execute('hyprctl', ['activewindow', '-j'])).stdout);
    if (after.pid !== gui.pid) throw Error('La ventana activa cambió durante la captura. Repite esta preparación.');
    const scenario = data.cases[protocol.scenario]?.value;
    const rtc = ['webrtc', 'turn'].includes(protocol.scenario) ? scenario : undefined;
    const transport = rtc?.statsA?.find((stat: any) => stat.type === 'transport');
    const pair = rtc?.statsA?.find((stat: any) => stat.id === transport?.selectedCandidatePairId);
    const candidate = (id: string) => rtc?.statsA?.find((stat: any) => stat.id === id)?.candidateType;
    const browserEvidence = rtc ? {
      connectionState: rtc.connectionState, sctpState: rtc.sctpState, dtlsState: rtc.dtlsState,
      messageDelivered: rtc.sent === rtc.received, srtpCipher: transport?.srtpCipher,
      selectedLocalCandidate: candidate(pair?.localCandidateId), selectedRemoteCandidate: candidate(pair?.remoteCandidateId),
      receivedMedia: rtc.statsB.some((stat: any) => stat.type === 'inbound-rtp' && stat.packetsReceived > 0),
      receivedRemoteReports: rtc.statsA.some((stat: any) => stat.type === 'remote-inbound-rtp' && stat.roundTripTimeMeasurements > 0),
    } : scenario;
    const note = ['srtp', 'srtcp'].includes(protocol.id) ? 'Wireshark muestra el transporte UDP cifrado. La identificación del perfil protegido requiere además las estadísticas de Chrome y la estructura de los paquetes; no se afirma descifrar el contenido.' : protocol.id === 'sctp' ? 'La imagen muestra DTLS. SCTP se confirma mediante el transporte conectado y el mensaje entregado en Chrome; su contenido no se descifra en esta imagen.' : row.limitation || '';
    records.push({
      id: protocol.id, protocol: protocol.name, runId: reference.id, evidenceKind: 'prepared',
      executionDate: data.date, screenshotDate: new Date().toISOString(), wiresharkVersion, browser: report.browser,
      image, width: active.size[0], height: active.size[1], imageSha256: hash(await readFile(output + '/' + image)),
      captureFile: filename, captureSha256: manifest[filename], resultSha256: manifest['resultado.json'],
      filter, frames, validationFrames: row.frames, packets: packetRows, criteria: row.criteria, limitation: note,
      browserEvidence, verified: true,
    });
    console.log(`OK imagen Wireshark: ${protocol.name}; tramas ${frames.join(', ')}`);
  } finally {
    if (gui.exitCode === null && gui.pid) {
      const ended = new Promise<void>(done => gui.once('exit', () => done()));
      gui.kill('SIGTERM'); await Promise.race([ended, sleep(3000)]);
      if (gui.exitCode === null) gui.kill('SIGKILL');
    }
    await writeFile(resolve('.local', 'wireshark-' + protocol.id + '.log'), stderr);
  }
}
} finally {
  await execute('hyprctl', ['dispatch', `hl.dsp.focus({workspace=${Number(previousWorkspace)}})`]).catch(() => undefined);
}
if (only) await writeFile(resolve('.local', 'wireshark-' + only + '.metadata.json'), JSON.stringify(records[0], null, 2));
else {
  if (records.length !== 15) throw Error('No se prepararon los 15 protocolos.');
  await writeFile(output + '/manifest.json', JSON.stringify({ schemaVersion: 1, evidenceKind: 'prepared', created: new Date().toISOString(), records }, null, 2));
}
