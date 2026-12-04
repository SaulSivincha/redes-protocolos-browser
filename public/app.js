(() => {
  if (!document.querySelector('#protocol-navigation')) return;
  const output = document.querySelector('#console-output');
  const state = document.querySelector('#console-state');
  const progress = document.querySelector('#run-progress');
  const primary = document.querySelector('#run-all');
  const input = document.querySelector('#command-input');
  const buttons = [...document.querySelectorAll('[data-test]')];
  const session = [];
  let token, catalog = [], selected = 'http', busy = false, currentJob;

  function log(label, value, kind = 'info') {
    const follow = output.scrollHeight - output.scrollTop - output.clientHeight < 48;
    output.querySelector('.console-empty')?.remove();
    const entry = document.createElement('div'); entry.className = 'console-entry';
    const command = document.createElement('div'); command.className = 'console-command'; command.textContent = label;
    const text = document.createElement('pre'); text.className = 'console-result ' + kind;
    text.textContent = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
    entry.append(command, text); output.append(entry); if (follow) output.scrollTop = output.scrollHeight;
  }
  function lock(value) {
    busy = value;
    buttons.forEach(button => button.disabled = value);
    primary.disabled = value || !token;
    input.disabled = value || !token;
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
    if (!Object.hasOwn(window.labStories, id)) return;
    selected = id;
    document.dispatchEvent(new CustomEvent('lab:protocol-selected', { detail: id }));
    window.protocolFlow?.select(id);
    const protocol = catalog.find(item => item.id === id) || window.labStories[id];
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.test === id)));
    primary.querySelector('span').textContent = 'Ejecutar ' + (protocol?.name || id);
    input.value = "await lab.probar('" + (protocol?.name || id) + "')";
    if (!busy) {
      state.textContent = 'Seleccionado: ' + protocol.name; state.dataset.state = 'idle';
      progress.textContent = '';
      document.querySelector('#run-error-details').hidden = true;
    }
  }
  function showEvidence(job) {
    currentJob = job;
    window.labEvidence.show(job);
  }
  async function watch(id, protocol) {
    let seen = 0;
    for (;;) {
      const job = await request('/api/runs/' + id);
      for (const event of job.events.slice(seen)) {
        const label = event.kind === 'command' ? 'Terminal' : event.kind === 'browser' ? 'Chrome' : event.kind === 'check' ? 'Comprobación' : event.kind === 'stage' ? 'Progreso' : event.kind === 'stderr' ? 'Salida stderr' : 'Salida';
        log(label, event.text, event.kind === 'stderr' ? 'error' : event.kind === 'check' && job.state === 'verified' ? 'success' : 'info');
      }
      seen = job.events.length;
      progress.textContent = job.stage;
      window.protocolFlow?.update(job);
      if (job.state !== 'running') {
        showEvidence(job);
        session.push(job);
        document.querySelector('#session-summary').textContent = session.length + (session.length === 1 ? ' ejecución guardada en esta sesión.' : ' ejecuciones guardadas en esta sesión.');
        const status = document.querySelector('#state-' + protocol.id);
        status.textContent = job.state === 'verified' ? 'Verificado' : job.state === 'failed' ? 'Incidencia' : 'Sin confirmar';
        status.dataset.state = job.state === 'verified' ? 'success' : 'error';
        status.dataset.verdict = job.state;
        buttons.find(button => button.dataset.test === protocol.id).title = protocol.name + ' · última ejecución: ' + status.textContent;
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
    window.labEvidence.begin();
    document.querySelector('#run-error-details').hidden = true;
    currentJob = undefined;
    const status = document.querySelector('#state-' + id); status.textContent = 'Ejecutando…'; status.dataset.state = 'running';
    state.textContent = 'Ejecutando ' + protocol.name; state.dataset.state = 'running';
    log("await lab.probar('" + protocol.name + "')", protocol.description);
    try {
      const job = await request('/api/runs', { method: 'POST', body: JSON.stringify({ protocol: id, visible: document.querySelector('#show-browser').checked }) });
      return await watch(job.id, protocol);
    } catch (error) {
      window.protocolFlow?.fail(window.labEvidence.summarizeError(error.message).message);
      window.labEvidence.failedToStart();
      log('Error', error.message, 'error'); state.textContent = 'Error de ejecución · ' + protocol.name; state.dataset.state = 'error';
      progress.textContent = window.labEvidence.summarizeError(error.message).message;
      document.querySelector('#run-error-details').hidden = false;
      document.querySelector('#run-error-details').open = false;
      document.querySelector('#run-error-raw').textContent = error.message;
      status.textContent = 'Incidencia'; status.dataset.state = 'error';
    } finally { lock(false); }
  }
  window.lab.probar = name => {
    const protocol = catalog.find(item => item.id === String(name).toLowerCase() || item.name.toLowerCase() === String(name).toLowerCase());
    return run(protocol?.id || '');
  };
  // El catálogo selecciona mediante lab:preview; sólo esta acción visible inicia la prueba.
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
    const openedJob = currentJob;
    try { const value = await request('/api/runs/' + currentJob.id + '/wireshark', { method: 'POST', body: '{}' }); if (currentJob === openedJob) window.labEvidence.actionFeedback(value.message); log('Wireshark', value.message); }
    catch (error) { if (currentJob === openedJob) window.labEvidence.actionFeedback(error.message, true); log('Wireshark', error.message, 'error'); }
    finally { if (currentJob === openedJob) window.labEvidence.syncOpenButton(); }
  });
  async function initialize() {
    lock(true);
    const browser = /Chrome\/([\d.]+)/.exec(navigator.userAgent);
    document.querySelector('#browser-name').textContent = browser ? 'Panel en Chrome ' + browser[1] : 'Panel del laboratorio';
    try {
      const value = await request('/api/session'); token = value.token; catalog = value.protocols;
      select(selected); state.textContent = 'Ejecutor conectado'; progress.textContent = '';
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
