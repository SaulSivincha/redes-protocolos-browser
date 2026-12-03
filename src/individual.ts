import { chromium, type Browser, type BrowserContext } from 'playwright';
import { prepareDnsProfile } from './dns.js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { startLab } from './lab-server.js';
import { startServices } from './services.js';
import { startCapture } from './capture.js';
import { validate } from './validate.js';
import { type Packet } from './analyze.js';
import { type Protocol } from './protocols.js';
import { formatCommand, type Trace } from './trace.js';

const execute = promisify(execFile);
type Capture = Awaited<ReturnType<typeof startCapture>>;

export async function runIndividual(protocol: Protocol, id: string, visible: boolean, trace: Trace) {
  const output = resolve('evidencias', 'individual-' + id);
  await mkdir(output, { recursive: true });
  const keylog = output + '/claves-tls.log';
  await writeFile(keylog, '');
  const data: any = { id, date: new Date().toISOString(), selectedProtocol: protocol.name, cases: {}, errors: [], observations: [], services: { quicPort: 0, turnPort: 0 } };
  let lab: Awaited<ReturnType<typeof startLab>> | undefined;
  let services: Awaited<ReturnType<typeof startServices>> | undefined;
  let capture: Capture | undefined;
  let browser: Browser | undefined;
  const dns = protocol.id === 'dns';
  const filename = dns ? 'trafico-dns.pcapng' : 'trafico-local.pcapng';
  const capturePath = output + '/' + filename;
  const rawPath = output + '/captura-original.pcapng';
  const domain = `redes-${id}.redes.test`;
  try {
    trace('stage', 'Preparando el escenario de ' + protocol.name);
    lab = await startLab();
    data.config = lab.config;
    if (protocol.id === 'quic' || protocol.id === 'turn') {
      services = await startServices(id, output, trace);
      data.services = { quicPort: services.quicPort, turnPort: services.turnPort, images: services.images };
    }
    const localFilter = `tcp port ${lab.p4} or tcp port ${lab.ps}${lab.p6 ? ` or tcp port ${lab.p6}` : ''} or udp`;
    trace('stage', 'Iniciando la captura antes de abrir Chrome');
    capture = await startCapture(rawPath, 'lo', dns ? `tcp port ${lab.ps}` : localFilter, trace);
    const args = [
      '--no-proxy-server', `--disable-features=WebRtcHideLocalIpsWithMdns${dns ? '' : ',DnsOverHttps'}`,
      `--ssl-key-log-file=${keylog}`, `--log-net-log=${output}/netlog.json`,
      ...(services ? [`--ignore-certificate-errors-spki-list=${services.spki}`, `--origin-to-force-quic-on=127.0.0.1:${services.quicPort}`] : []),
    ];
    trace('browser', `Playwright abre Google Chrome con perfil temporal (${visible ? 'ventana visible' : 'sin ventana'}).`);
    let context: BrowserContext;
    if(dns) {
      data.dnsMode='DNS over HTTPS local';
      const profile=resolve('.local/dns-profiles',id);
      const spki=await prepareDnsProfile(profile,`${lab.config.https}/dns-query`,lab.certificate);
      trace('browser','DNS de este perfil temporal: '+lab.config.https+'/dns-query');
      context=await chromium.launchPersistentContext(profile,{channel:'chrome',headless:!visible,args:[...args,`--ignore-certificate-errors-spki-list=${spki}`],env:{...process.env,SSLKEYLOGFILE:keylog},ignoreHTTPSErrors:true,viewport:{width:1100,height:760}});
      browser=context.browser()!;
    } else {
      browser = await chromium.launch({ channel: 'chrome', headless: !visible, args, env: { ...process.env, SSLKEYLOGFILE: keylog } });
      context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1100, height: 760 } });
    }
    data.browser = { name: 'Google Chrome', version: browser.version() };
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    cdp.on('Network.responseReceived', ({ response }) => data.observations.push({
      url: response.url, protocol: response.protocol, address: response.remoteIPAddress,
      port: response.remotePort, status: response.status, securityDetails: response.securityDetails,
    }));
    page.on('pageerror', error => data.errors.push(error.message));
    async function visit(url: string) {
      trace('browser', 'page.goto(' + JSON.stringify(url) + ')');
      await page.goto(url, { waitUntil: 'load', timeout: 20000 });
      if (protocol.id !== 'quic') await page.evaluate(({ name, description, media }) => {
        document.title = 'Demostración de ' + name;
        document.querySelector('#probe-title')!.textContent = 'Demostración de ' + name;
        document.querySelector('#probe-description')!.textContent = description;
        (document.querySelector('#media') as HTMLCanvasElement).hidden = !media;
      }, { name: protocol.name, description: protocol.description, media: protocol.scenario === 'webrtc' || protocol.scenario === 'turn' });
    }
    trace('stage', 'Ejecutando la acción real en Chrome');
    const start = Date.now();
    let value: any;
    const scenario = protocol.scenario;
    if (scenario === 'http4') {
      await visit(`${lab.config.http}/probe.html?prueba=http4-${id}`);
      trace('browser', 'await lab.http(): solicitud HTTP con nonce único');
      value = await page.evaluate(async () => await (window as any).lab.http());
    } else if (scenario === 'ipv6') {
      if (!lab.config.ipv6) throw new Error('IPv6 no está disponible en este equipo.');
      await visit(`${lab.config.ipv6}/probe.html?prueba=ipv6-${id}`);
      value = { url: page.url(), title: await page.title() };
    } else if (scenario === 'tls') {
      await visit(`${lab.config.https}/probe.html?prueba=tls-${id}`);
      value = { url: page.url(), title: await page.title() };
    } else if (scenario === 'dns') {
      await visit(`http://${domain}:${lab.p4}/probe.html?prueba=dns-${id}`);
      value = { domain, url: page.url(), title: await page.title() };
    } else if (scenario === 'quic') {
      await visit(`https://127.0.0.1:${services!.quicPort}/?nonce=${id}`);
      value = { url: page.url(), body: await page.locator('body').innerText() };
    } else {
      await visit(`${lab.config.http}/probe.html?prueba=${protocol.id}-${id}`);
      if (scenario === 'websocket') {
        trace('browser', 'await lab.websocket(): enviar mensaje único y comprobar el eco');
        value = await page.evaluate(async () => await (window as any).lab.websocket());
      } else {
        trace('browser', scenario === 'turn' ? 'runRtc({ iceTransportPolicy: "relay" }): conexión mediante coturn' : 'await lab.webrtc(): datos y vídeo sintético entre dos extremos de Chrome');
        const config = scenario === 'turn' ? {
          iceTransportPolicy: 'relay', iceServers: [{ urls: `turn:127.0.0.1:${services!.turnPort}?transport=udp`, username: services!.username, credential: services!.password }],
        } : { iceServers: [] };
        value = await page.evaluate(async ({ config }) => await (window as any).runRtc({ config, duration: 6000 }), { config });
      }
    }
    data.cases[scenario] = { start, end: Date.now(), ok: true, value };
    const summary = summarizeBrowser(protocol, data);
    trace('browser', JSON.stringify(summary, null, 2));
    if (scenario !== 'quic') await page.locator('#result').evaluate((element, summary) => { element.textContent = JSON.stringify(summary, null, 2); }, summary);
    await page.screenshot({ path: output + '/navegador.png', fullPage: true });
    if (visible) await page.waitForTimeout(1200);
  } catch (error) {
    data.errors.push(String(error));
    trace('stderr', String(error));
  } finally {
    await browser?.close();
    trace('stage', 'Deteniendo y guardando la captura');
    await capture?.close();
    await services?.close();
    if (lab) { data.serverEvents = lab.events; await lab.close(); }
  }
  if (capture) {
    try {
      const rtc = data.cases.webrtc?.value;
      const ports = [...new Set<number>((rtc?.statsA || []).filter((stat: any) => /^(local|remote)-candidate$/.test(stat.type)).map((stat: any) => stat.port))];
      const displayFilter = dns ? undefined
        : rtc && ports.length ? `udp.port in {${ports.join(', ')}}` : undefined;
      if (displayFilter) {
        const args = ['-r', rawPath, '-Y', displayFilter, '-w', capturePath];
        trace('command', formatCommand('tshark', args));
        await execute('tshark', args, { timeout: 30000 });
        trace('stdout', 'Captura de evidencia limitada a la comunicación de esta prueba.');
      } else {
        const { copyFile } = await import('node:fs/promises');
        await copyFile(rawPath, capturePath);
      }
    } catch (error) { data.errors.push(String(error)); trace('stderr', String(error)); }
  }
  await writeFile(output + '/resultado.json', JSON.stringify(data, null, 2));
  const manifest: Record<string, string> = {};
  for (const file of ['resultado.json', filename, 'claves-tls.log', 'netlog.json', 'navegador.png']) {
    try { manifest[file] = createHash('sha256').update(await readFile(output + '/' + file)).digest('hex'); } catch { /* El validador informará la evidencia ausente. */ }
  }
  await writeFile(output + '/manifest.json', JSON.stringify(manifest, null, 2));
  trace('stage', 'Analizando y contrastando la evidencia de ' + protocol.name);
  const report = await validate(output, { only: [protocol.name], trace });
  const row = report.rows[0]!;
  let packets: Packet[] = [];
  try {
    const lines = (await readFile(capturePath + '.tsv', 'utf8')).trimEnd().split('\n');
    const header = lines.shift()!.split('\t');
    const wanted = new Set(row.frames);
    packets = lines.map(line => Object.fromEntries(line.split('\t').map((value, index) => [header[index]!, value])))
      .filter(packet => wanted.has(packet['frame.number']!))
      .map(({ 'udp.payload': _payload, ...fields }) => fields);
  } catch { /* La interfaz mantendrá el estado de evidencia insuficiente. */ }
  const verified = row.verified && data.errors.length === 0;
  trace('check', verified ? `${protocol.name}: navegador y captura coinciden. Verificado.` : `${protocol.name}: no se completaron todos los criterios; revisa la evidencia y los errores.`);
  const decodeAs=dns?[`tcp.port==${data.config.ports.ps},tls`]:[`tcp.port==${data.config.ports.p4},http`,...(data.config.ports.p6?[`tcp.port==${data.config.ports.p6},http`]:[]),`tcp.port==${data.config.ports.ps},tls`,...(data.services.quicPort?[`udp.port==${data.services.quicPort},quic`]:[])];
  return {
    output, capturePath, filename, wiresharkArgs:['-o',`tls.keylog_file:${keylog}`,...decodeAs.flatMap(value=>['-d',value])],
    result: {
      protocol: protocol.name, verified, browser: data.browser || null,
      browserEvidence: summarizeBrowser(protocol, data), validation: row,
      integrity: report.integrity, errors: [...data.errors, ...report.issues], packets,
      filter: row.frames.length ? `frame.number in {${row.frames.join(', ')}}` : '',
    },
  };
}

function summarizeBrowser(protocol: Protocol, data: any): Record<string, unknown> {
  const test = data.cases[protocol.scenario];
  if (!test?.ok) return { error: data.errors.at(-1) || 'No se completó la acción del navegador.' };
  const value = test.value;
  if (protocol.scenario === 'http4' || protocol.scenario === 'websocket') return value;
  if (['dns', 'ipv6', 'tls', 'quic'].includes(protocol.scenario)) return {
    ...value, response: data.observations.find((observation: any) => observation.url === value.url),
  };
  const transport = value.statsA.find((stat: any) => stat.type === 'transport');
  const pair = value.statsA.find((stat: any) => stat.id === transport?.selectedCandidatePairId);
  const candidate = (id: string | undefined) => {
    const stat = value.statsA.find((stat: any) => stat.id === id);
    return stat ? { type: stat.candidateType, address: stat.address, port: stat.port, protocol: stat.protocol } : null;
  };
  return {
    connectionState: value.connectionState, sctpState: value.sctpState, dtlsState: value.dtlsState,
    sent: value.sent, received: value.received,
    dtlsCipher: transport?.dtlsCipher, srtpCipher: transport?.srtpCipher,
    local: candidate(pair?.localCandidateId), remote: candidate(pair?.remoteCandidateId),
    media: value.statsA.filter((stat: any) => stat.type === 'outbound-rtp').map((stat: any) => ({ ssrc: stat.ssrc, packetsSent: stat.packetsSent, framesSent: stat.framesSent })),
    remoteReports: value.statsA.filter((stat: any) => stat.type === 'remote-inbound-rtp').map((stat: any) => ({ ssrc: stat.ssrc, roundTripTimeMeasurements: stat.roundTripTimeMeasurements, roundTripTime: stat.roundTripTime })),
  };
}
