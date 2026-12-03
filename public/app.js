(() => {
  if (!document.querySelector('#protocol-controls')) return;
  const output = document.querySelector('#console-output');
  const state = document.querySelector('#console-state');
  const progress = document.querySelector('#run-progress');
  const primary = document.querySelector('#run-all');
  const input = document.querySelector('#command-input');
  const buttons = [...document.querySelectorAll('[data-test]')];
  const session = [];
  let token, catalog = [], selected = 'http', busy = false, currentJob;

  function log(label, value, kind = 'info') {
    output.querySelector('.console-empty')?.remove();
    const entry = document.createElement('div'); entry.className = 'console-entry';
    const command = document.createElement('div'); command.className = 'console-command'; command.textContent = label;
    const text = document.createElement('pre'); text.className = 'console-result ' + kind;
    text.textContent = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
    entry.append(command, text); output.append(entry); output.scrollTop = output.scrollHeight;
  }
  function lock(value) {
    busy = value;
    buttons.forEach(button => button.disabled = value || !token);
    primary.disabled = value || !token;
    document.querySelector('#command-form button').disabled = value || !token;
    document.querySelector('#show-browser').disabled = value;
    primary.setAttribute('aria-busy', String(value));
  }
  async function request(path, options = {}) {
    const response = await fetch(path, {
      ...options, headers: { 'content-type': 'application/json', 'x-lab-token': token || '', ...options.headers },
    });
    const value = await response.json();
    if (!response.ok) throw new Error(value.error || 'No se pudo completar la solicitud al ejecutor.');
    return value;
  }
  function select(id) {
    selected = id;
    document.dispatchEvent(new CustomEvent('lab:protocol-selected', { detail: id }));
    window.protocolFlow?.select(id);
    const protocol = catalog.find(item => item.id === id);
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.test === id)));
    primary.querySelector('span').textContent = 'Demostrar ' + (protocol?.name || id);
    input.value = "await lab.probar('" + (protocol?.name || id) + "')";
  }
  function showEvidence(job) {
    const result = job.result;
    if (!result) return;
    currentJob = job;
    const panel = document.querySelector('#evidence-panel'); panel.hidden = false;
    panel.dataset.state = job.state;
    document.querySelector('#evidence-title').textContent = 'Evidencia de ' + result.protocol;
    document.querySelector('#evidence-verdict').textContent = result.verified ? 'Verificado' : job.state === 'failed' ? 'Prueba fallida' : 'Evidencia insuficiente';
    document.querySelector('#evidence-criteria').textContent = result.validation.criteria;
    document.querySelector('#evidence-checks').textContent = 'Navegador: ' + (result.validation.browser ? 'coincide' : 'sin confirmar') + ' | Paquetes: ' + (result.validation.packets ? 'coinciden' : 'sin confirmar') + ' | Integridad: ' + (result.integrity ? 'correcta' : 'sin confirmar');
    document.querySelector('#evidence-browser').textContent = result.browser ? result.browser.name + ' ' + result.browser.version : 'No se pudo abrir Chrome.';
    document.querySelector('#browser-evidence').textContent = JSON.stringify(result.browserEvidence, null, 2);
    document.querySelector('#browser-screenshot').href = job.artifacts.screenshot;
    const rows = document.querySelector('#packet-rows'); rows.replaceChildren();
    for (const packet of result.packets) {
      const row = document.createElement('tr');
      const number = document.createElement('td');
      const button = document.createElement('button'); button.type = 'button'; button.className = 'frame-button'; button.textContent = packet['frame.number'];
      button.setAttribute('aria-label', 'Ver campos de la trama ' + packet['frame.number']);
      button.addEventListener('click', () => {
        document.querySelector('#packet-detail').textContent = JSON.stringify(packet, null, 2);
        document.querySelector('#packet-detail').closest('details').open = true;
      });
      number.append(button); row.append(number);
      const source = packet['ip.src'] || packet['ipv6.src'] || '';
      const destination = packet['ip.dst'] || packet['ipv6.dst'] || '';
      for (const text of [packet['frame.protocols'], source, destination]) { const cell = document.createElement('td'); cell.textContent = text; row.append(cell); }
      rows.append(row);
    }
    document.querySelector('#packet-empty').hidden = result.packets.length !== 0;
    document.querySelector('#packet-detail').textContent = result.packets.length ? JSON.stringify(result.packets[0], null, 2) : 'No hay tramas suficientes para confirmar el criterio.';
    const note = document.querySelector('#evidence-limitation'); note.hidden = !result.validation.limitation; note.textContent = result.validation.limitation || '';
    const errors = document.querySelector('#evidence-errors'); errors.hidden = result.errors.length === 0; errors.textContent = result.errors.join('\n');
    document.querySelector('#download-capture').href = job.artifacts.capture;
    document.querySelector('#download-fields').href = job.artifacts.fields;
    document.querySelector('#download-report').href = job.artifacts.report;
    document.querySelector('#open-wireshark').disabled = result.packets.length === 0;
    document.querySelector('#wireshark-feedback').textContent = '';
    document.querySelector('#result').textContent = JSON.stringify(job.result, null, 2);
  }
  async function watch(id, protocol) {
    let seen = 0;
    for (;;) {
      const job = await request('/api/runs/' + id);
      for (const event of job.events.slice(seen)) {
        const label = event.kind === 'command' ? 'Terminal' : event.kind === 'browser' ? 'Chrome' : event.kind === 'check' ? 'Comprobación' : event.kind === 'stage' ? 'Progreso' : event.kind === 'stderr' ? 'Salida stderr' : 'Salida';
        log(label, event.text, event.kind === 'check' && job.state === 'verified' ? 'success' : 'info');
      }
      seen = job.events.length;
      progress.textContent = job.stage;
      window.protocolFlow?.update(job);
      if (job.state !== 'running') {
        showEvidence(job);
        session.push(job);
        const status = document.querySelector('#state-' + protocol.id);
        status.textContent = job.state === 'verified' ? 'Verificado' : job.state === 'failed' ? 'Falló' : 'Sin confirmar';
        status.dataset.state = job.state === 'verified' ? 'success' : 'error';
        state.textContent = protocol.name + ': ' + status.textContent;
        state.dataset.state = job.state === 'verified' ? 'success' : 'error';
        if (!job.result) log('Error de ejecución', job.events.at(-1)?.text || job.stage, 'error');
        return job;
      }
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  async function run(id) {
    if (busy) return;
    const protocol = catalog.find(item => item.id === id);
    if (!protocol) throw new Error('Elige uno de los 15 protocolos de la lista.');
    select(id); lock(true);
    window.protocolFlow?.start(id);
    document.querySelector('#evidence-panel').hidden = true;
    currentJob = undefined;
    const status = document.querySelector('#state-' + id); status.textContent = 'Ejecutando…'; status.dataset.state = 'running';
    state.textContent = 'Ejecutando ' + protocol.name; state.dataset.state = 'running';
    log("await lab.probar('" + protocol.name + "')", protocol.description);
    try {
      const job = await request('/api/runs', { method: 'POST', body: JSON.stringify({ protocol: id, visible: document.querySelector('#show-browser').checked }) });
      return await watch(job.id, protocol);
    } catch (error) {
      window.protocolFlow?.fail(error.message);
      log('Error', error.message, 'error'); state.textContent = 'Error de ejecución'; state.dataset.state = 'error';
      progress.textContent = error.message; status.textContent = 'Falló'; status.dataset.state = 'error';
    } finally { lock(false); }
  }
  window.lab.probar = name => {
    const protocol = catalog.find(item => item.id === String(name).toLowerCase() || item.name.toLowerCase() === String(name).toLowerCase());
    return run(protocol?.id || '');
  };
  buttons.forEach(button => button.addEventListener('click', () => run(button.dataset.test)));
  primary.addEventListener('click', () => run(selected));
  document.addEventListener('lab:preview', event => { if (!busy) select(event.detail); });
  document.querySelector('#command-form').addEventListener('submit', event => {
    event.preventDefault();
    const match = /^(?:await\s+)?lab\.probar\(\s*['"]([a-z0-9]+)['"]\s*\);?$/i.exec(input.value.trim());
    if (!match) { log('Comando no disponible', "Usa await lab.probar('HTTP') con uno de los 15 nombres disponibles.", 'error'); return; }
    const protocol = catalog.find(item => item.name.toLowerCase() === match[1].toLowerCase());
    if (!protocol) { log('Protocolo no disponible', 'Elige uno de los 15 protocolos de la lista.', 'error'); return; }
    run(protocol.id);
  });
  document.querySelector('#clear-console').addEventListener('click', () => { output.replaceChildren(); log('Consola limpia', 'Los resultados de las pruebas se conservan en esta sesión.'); });
  document.querySelector('#export-results').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ date: new Date().toISOString(), session }, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'sesion-laboratorio.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  document.querySelector('#open-wireshark').addEventListener('click', async event => {
    if (!currentJob) return;
    event.currentTarget.disabled = true;
    const feedback = document.querySelector('#wireshark-feedback');
    try { const value = await request('/api/runs/' + currentJob.id + '/wireshark', { method: 'POST', body: '{}' }); feedback.textContent = value.message; log('Wireshark', value.message); }
    catch (error) { feedback.textContent = error.message; log('Wireshark', error.message, 'error'); }
    finally { document.querySelector('#open-wireshark').disabled = false; }
  });
  async function initialize() {
    lock(true);
    const browser = /Chrome\/([\d.]+)/.exec(navigator.userAgent);
    document.querySelector('#browser-name').textContent = browser ? 'Panel en Chrome ' + browser[1] : 'Panel del laboratorio';
    try {
      const value = await request('/api/session'); token = value.token; catalog = value.protocols;
      select(selected); state.textContent = 'Ejecutor conectado'; progress.textContent = 'Elige un protocolo. Su evidencia se generará en una ejecución nueva.';
      log('Ejecutor local', '15 protocolos disponibles. Capturas y comandos se ejecutan al iniciar cada prueba.');
      if (value.active) {
        const job = await request('/api/runs/' + value.active);
        const protocol = catalog.find(item => item.name === job.protocol); select(protocol.id);
        window.protocolFlow?.start(protocol.id);
        await watch(job.id, protocol);
      }
    } catch (error) {
      state.textContent = 'Ejecutor no disponible'; progress.textContent = 'Inicia npm run dev y recarga la página para capturar y validar protocolos.';
      log('Ejecutor local', error.message, 'error');
    } finally { lock(false); }
  }
  initialize();
})();
