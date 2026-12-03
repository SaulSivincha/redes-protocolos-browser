import { chromium, type Browser, type CDPSession } from 'playwright';
import { startLab } from './lab-server.js';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { once } from 'node:events';

const id = new Date().toISOString().replace(/[:.]/g, '-');
const output = resolve('evidencias', `piloto-${id}`);
await mkdir(output, { recursive: true });
const lab = await startLab();
const serverEvents = lab.events;
let browser: Browser | undefined;
let capture: ChildProcess | undefined;
let captureLog = '';
const observations: object[] = [];
const failures: string[] = [];
const results: Record<string, unknown> = {
  date: new Date().toISOString(), scope: 'Piloto local de viabilidad; no certifica 15 protocolos',
};
async function inspect(page: Awaited<ReturnType<Browser['newPage']>>): Promise<CDPSession> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  cdp.on('Network.responseReceived', event => {
    const response = event.response;
    observations.push({
      url: response.url, status: response.status, protocol: response.protocol,
      remoteIPAddress: response.remoteIPAddress, remotePort: response.remotePort,
      securityDetails: response.securityDetails,
    });
  });
  return cdp;
}
try {
  const {p4,p6,ps} = lab;
  const interfaces = spawnSync('dumpcap', ['-D'], { encoding: 'utf8', timeout: 10000 });
  if (interfaces.status === 0 && /\blo\b/.test(interfaces.stdout)) {
    // Sólo loopback, puertos TCP del laboratorio y UDP local para WebRTC.
    const filter = `tcp port ${p4} or tcp port ${ps}${p6 ? ` or tcp port ${p6}` : ''} or udp`;
    capture = spawn('dumpcap', ['-i', 'lo', '-f', filter, '-w', `${output}/trafico.pcapng`]);
    capture.stderr?.on('data', chunk => { captureLog += chunk.toString(); });
    capture.on('error', error => { captureLog += String(error); });
    const deadline = Date.now() + 10000;
    while (!captureLog.includes('Capturing on') && capture.exitCode === null && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (!captureLog.includes('Capturing on')) failures.push(`Captura no iniciada: ${captureLog}`);
    results.capture = { interface: 'lo', filter, started: captureLog.includes('Capturing on') };
  } else {
    results.capture = { started: false, reason: interfaces.error?.message ?? interfaces.stderr };
    failures.push('Captura pendiente: dumpcap ausente o sin permiso para loopback.');
  }
  browser = await chromium.launch({
    channel: 'chrome', headless: !process.argv.includes('--headed'),
    args: [
      '--no-proxy-server',
      '--disable-features=WebRtcHideLocalIpsWithMdns',
      `--ssl-key-log-file=${output}/claves-tls.log`,
      `--log-net-log=${output}/netlog.json`,
    ],
  });
  results.browser = { name: 'Google Chrome', version: browser.version(), engine: 'Chromium' };
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1200, height: 850 } });
  const page = await context.newPage();
  await inspect(page);
  await page.goto(`http://127.0.0.1:${p4}/?prueba=http-ipv4-${id}`);
  results.http4 = { url: page.url(), title: await page.title() };
  results.websocket = await page.evaluate(async ({ port, token }) => {
    return await (window as any).runWebSocket(`ws://127.0.0.1:${port}/`, token);
  }, { port: p4, token: `websocket-${id}` });
  try {
    results.webrtc = await page.evaluate(async () => await (window as any).runRtc());
  } catch (error) { failures.push(`WebRTC: ${error}`); }
  await page.locator('#result').evaluate((element, text) => { element.textContent = text; }, JSON.stringify({
    websocket: results.websocket,
    webrtc: results.webrtc ? 'Consultar resultado.json para estados, SDP y estadísticas reales' : 'Falló',
  }, null, 2));
  await page.screenshot({ path: `${output}/http-websocket-webrtc.png`, fullPage: true });
  if (p6) {
    await page.goto(`http://[::1]:${p6}/?prueba=ipv6-${id}`);
    results.http6 = { url: page.url(), title: await page.title() };
    await page.screenshot({ path: `${output}/ipv6.png`, fullPage: true });
  }
  await page.goto(`https://127.0.0.1:${ps}/?prueba=tls-h2-${id}`);
  results.https = { url: page.url(), title: await page.title() };
  await page.screenshot({ path: `${output}/https.png`, fullPage: true });
  await context.close();
} catch (error) {
  failures.push(String(error));
} finally {
  await browser?.close();
  if (capture && capture.exitCode === null) {
    const exited = once(capture, 'exit');
    capture.kill('SIGINT');
    await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 5000))]);
    if (capture.exitCode === null && capture.signalCode === null) capture.kill('SIGTERM');
  }
  await lab.close();
  await writeFile(`${output}/captura.log`, captureLog);
  if ((results.capture as any)?.started) {
    const analyzed = spawnSync('tshark', [
      '-r', `${output}/trafico.pcapng`, '-o', `tls.keylog_file:${output}/claves-tls.log`,
      '-q', '-z', 'io,phs',
    ], { encoding: 'utf8', timeout: 30000 });
    await writeFile(`${output}/jerarquia-protocolos.txt`, `${analyzed.stdout ?? ''}${analyzed.stderr ?? ''}`);
    results.analysis = { ok: analyzed.status === 0, error: analyzed.error?.message };
    if (analyzed.status !== 0) failures.push('TShark no pudo analizar la captura.');
    const packets = spawnSync('tshark', [
      '-r', `${output}/trafico.pcapng`, '-o', `tls.keylog_file:${output}/claves-tls.log`,
      '-T', 'fields', '-e', 'frame.number', '-e', 'frame.protocols',
    ], { encoding: 'utf8', timeout: 30000 });
    await writeFile(`${output}/protocolos-por-paquete.tsv`, packets.stdout ?? '');
    const counts: Record<string, number> = {};
    for (const line of (packets.stdout ?? '').trim().split('\n')) {
      const protocols = line.split('\t')[1];
      for (const protocol of new Set(protocols?.split(':') ?? [])) counts[protocol] = (counts[protocol] ?? 0) + 1;
    }
    results.packetProtocolCounts = counts;
  }
  const obs = observations as Array<{ protocol: string; remoteIPAddress: string; securityDetails?: { protocol: string } }>;
  const rtc = results.webrtc as any;
  const checks = {
    http1: obs.some(item => item.protocol === 'http/1.1'),
    ipv4: obs.some(item => item.remoteIPAddress === '127.0.0.1'),
    ipv6: obs.some(item => item.remoteIPAddress === '[::1]' || item.remoteIPAddress === '::1'),
    http2: obs.some(item => item.protocol === 'h2'),
    tls: obs.some(item => item.securityDetails?.protocol.startsWith('TLS')),
    websocket: !!results.websocket && (results.websocket as any).sent === (results.websocket as any).received,
    webrtcData: !!rtc && rtc.sent === rtc.received && rtc.connectionState === 'connected',
    sctp: rtc?.sctpState === 'connected',
    dtls: rtc?.dtlsState === 'connected',
    udp: !!rtc?.statsA.some((item: any) => item.type === 'local-candidate' && item.protocol === 'udp'),
    srtp: !!rtc?.statsA.some((item: any) => item.type === 'transport' && item.srtpCipher)
      && !!rtc?.statsB.some((item: any) => item.type === 'inbound-rtp' && item.packetsReceived > 0),
    rtcpReports: !!rtc?.statsA.some((item: any) => item.type === 'remote-inbound-rtp' && item.roundTripTimeMeasurements > 0),
  };
  results.browserChecks = checks;
  for (const [name, passed] of Object.entries(checks)) if (!passed) failures.push(`Criterio de navegador no satisfecho: ${name}`);
  await writeFile(`${output}/resultado.json`, JSON.stringify({ ...results, observations, serverEvents, failures }, null, 2));
  console.log(`Evidencias: ${output}`);
  console.log(JSON.stringify({ browser: results.browser, capture: results.capture, failures }, null, 2));
  if (failures.length) process.exitCode = 1;
}
