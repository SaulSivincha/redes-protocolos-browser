/* Presentación de resultados reales. La disponibilidad se comprueba por GET: la API no admite HEAD. */
(() => {
  const $ = id => document.getElementById(id);
  let job, selected = 'http', controller, available = {}, generation = 0;
  function summarizeError(raw) {
    const text = String(raw || '');
    if (/dumpcap/i.test(text)) return { kind:'environment', title:'Problema del entorno de captura', message:'No se pudo iniciar la captura. Revisa la instalación y los permisos de dumpcap.' };
    if (/tshark/i.test(text)) return { kind:'environment', title:'Análisis de paquetes no disponible', message:'El ejecutor no pudo completar el análisis con TShark. Consulta el error técnico y los archivos disponibles.' };
    if (/docker|coturn|caddy/i.test(text)) return { kind:'environment', title:'Servicio del laboratorio no disponible', message:'Un servicio necesario no pudo iniciarse. El detalle técnico conserva la causa informada por el ejecutor.' };
    if (/ENOENT|EACCES|EPERM|permis|acceso|spawn/i.test(text)) return { kind:'environment', title:'Problema del entorno local', message:'El ejecutor no pudo acceder a un recurso necesario. Consulta el detalle técnico antes de repetir la prueba.' };
    return { kind:'error', title:'La prueba no pudo completarse', message:'El ejecutor informó una incidencia. Los detalles y los archivos disponibles permanecen debajo.' };
  }
  function updateContext() {
    if (!job) return;
    const name = window.labStories[selected]?.name || selected;
    const historical = name !== job.protocol;
    $('evidence-context').textContent = historical ? `Última prueba realizada: ${job.protocol}. Ahora estás explorando ${name}.` : `Última prueba realizada: ${job.protocol}.`;
    $('evidence-panel').dataset.historical = String(historical);
  }
  function resetFiles() {
    available = {};
    $('browser-figure').hidden = true;
    $('browser-image').removeAttribute('src');
    $('browser-screenshot').removeAttribute('href');
    $('browser-image-empty').hidden = false;
    $('browser-image-empty').textContent = 'Comprobando si hay una imagen disponible…';
    for (const id of ['download-capture','download-fields','download-report']) {
      const link = $(id); link.removeAttribute('href'); link.setAttribute('aria-disabled','true'); link.tabIndex = -1; link.title = 'Comprobando disponibilidad';
    }
    $('open-wireshark').disabled = true;
    $('artifact-state').textContent = 'Comprobando disponibilidad…';
    $('wireshark-feedback').textContent = '';
  }
  function begin() {
    controller?.abort(); generation++; job = undefined;
    resetFiles(); $('evidence-panel').hidden = true; $('results-empty').hidden = false;
    $('results-empty-title').textContent = 'Prueba en ejecución';
    $('results-empty').querySelector('p').textContent = 'Los resultados aparecerán cuando termine el ejecutor.';
    $('result').textContent = 'La ejecución actual todavía no ha devuelto datos.';
  }
  function failedToStart() {
    $('results-empty-title').textContent = 'Sin resultados de esta ejecución';
    $('results-empty').querySelector('p').textContent = 'El ejecutor no pudo iniciar la prueba. El problema y su detalle técnico aparecen junto al botón Ejecutar.';
    $('result').textContent = 'No se recibieron resultados de esta ejecución.';
  }
  function checkValue(id, value, yes) {
    $(id).textContent = value ? yes : 'Sin confirmar';
    $(id).dataset.state = value ? 'success' : 'pending';
  }
  function showIncident(raw) {
    const incident = summarizeError(raw);
    $('evidence-incident').hidden = !raw;
    $('evidence-incident').dataset.kind = incident.kind;
    $('incident-title').textContent = incident.title;
    $('incident-summary').textContent = incident.message;
    $('evidence-errors').textContent = raw;
    return incident;
  }
  function renderPackets(packets) {
    const rows = $('packet-rows'); rows.replaceChildren();
    for (const packet of packets) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');
      const button = document.createElement('button'); button.type = 'button'; button.className = 'frame-button';
      button.textContent = packet['frame.number']; button.setAttribute('aria-label','Ver campos de la trama '+packet['frame.number']);
      button.setAttribute('aria-pressed',String(rows.children.length === 0));
      button.addEventListener('click', () => {
        rows.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed',String(item === button)));
        $('packet-detail').textContent = JSON.stringify(packet,null,2); $('packet-detail').closest('details').open = true;
      });
      cell.append(button); row.append(cell);
      for (const value of [packet['frame.protocols'], packet['ip.src'] || packet['ipv6.src'], packet['ip.dst'] || packet['ipv6.dst']]) {
        const td = document.createElement('td'); td.textContent = value || '—'; row.append(td);
      }
      rows.append(row);
    }
    $('packet-empty').hidden = packets.length > 0;
    $('packet-detail').textContent = packets.length ? JSON.stringify(packets[0],null,2) : 'No hay tramas disponibles para inspeccionar.';
    $('packet-detail').closest('details').open = false;
  }
  function renderBrowser(result) {
    $('evidence-browser').textContent = result?.browser ? result.browser.name+' '+result.browser.version : 'El ejecutor no aportó información del navegador.';
    $('browser-evidence').textContent = JSON.stringify(result?.browserEvidence ?? {},null,2);
    $('browser-observations').replaceChildren();
    for (const [key,label] of Object.entries({status:'Estado HTTP',direccion:'Dirección',domain:'Nombre consultado',connectionState:'Conexión',sctpState:'SCTP',dtlsState:'DTLS'})) {
      const value = result?.browserEvidence?.[key];
      if (value === undefined || value === null) continue;
      const dt = document.createElement('dt'); dt.textContent = label;
      const dd = document.createElement('dd'); dd.textContent = String(value);
      $('browser-observations').append(dt,dd);
    }
  }
  async function probe(url, kind, signal) {
    if (!url) return false;
    try {
      const response = await fetch(url,{signal,cache:'no-store'});
      if (!response.ok) { await response.body?.cancel(); return false; }
      const reader = response.body?.getReader();
      const first = reader ? await reader.read() : undefined;
      await reader?.cancel();
      if (kind === 'screenshot') return response.headers.get('content-type')?.startsWith('image/png') && first?.value?.[0] === 137 && first.value[1] === 80;
      if (kind === 'capture') return first?.value?.[0] === 10 && first.value[1] === 13 && first.value[2] === 13 && first.value[3] === 10;
      return true;
    } catch { return false; }
  }
  function syncOpenButton() { $('open-wireshark').disabled = !available.capture; }
  async function checkFiles(value, version) {
    controller = new AbortController(); const signal = controller.signal;
    const artifacts = value.artifacts || {};
    const results = await Promise.all(['screenshot','capture','fields','report'].map(async kind => [kind,!!(await probe(artifacts[kind],kind,signal))]));
    if (signal.aborted || version !== generation || job?.id !== value.id) return;
    available = Object.fromEntries(results);
    if (available.screenshot) {
      $('browser-screenshot').href = artifacts.screenshot;
      $('browser-image').src = artifacts.screenshot; $('browser-image').alt = 'Chrome de prueba · '+value.protocol+' · ejecución '+value.id;
      $('browser-figure').hidden = false; $('browser-image-empty').hidden = true;
    } else $('browser-image-empty').textContent = 'No hay una captura del navegador accesible para esta ejecución.';
    for (const [kind,id] of [['capture','download-capture'],['fields','download-fields'],['report','download-report']]) {
      const link = $(id); link.setAttribute('aria-disabled',String(!available[kind])); link.tabIndex = available[kind] ? 0 : -1;
      link.title = available[kind] ? 'Descargar archivo original' : 'Archivo no disponible en esta ejecución';
      if (available[kind]) link.href = artifacts[kind];
    }
    const count = ['capture','fields','report'].filter(kind => available[kind]).length;
    $('artifact-state').textContent = count ? `${count} ${count === 1 ? 'archivo disponible' : 'archivos disponibles'}` : 'No hay archivos descargables disponibles.';
    syncOpenButton();
    $('evidence-panel').dispatchEvent(new CustomEvent('lab:artifacts-checked',{detail:{id:value.id,available:{...available}}}));
  }
  function show(value) {
    controller?.abort(); const version = ++generation; job = value;
    resetFiles();
    const result = value.result;
    const errors = [...(result?.errors || []), ...(!result ? (value.events || []).filter(event => event.kind === 'stderr').map(event => event.text) : [])];
    const raw = errors.join('\n'); const incident = showIncident(raw);
    $('results-empty').hidden = true; $('evidence-panel').hidden = false; $('evidence-panel').dataset.state = value.state;
    $('evidence-title').textContent = 'Resultados de '+value.protocol;
    $('evidence-verdict').textContent = result?.verified ? 'Verificado' : raw ? (incident.kind === 'environment' ? 'Incidencia del entorno' : 'Prueba con incidencias') : 'Evidencia insuficiente';
    $('evidence-criteria').textContent = result?.validation?.criteria || 'El ejecutor no devolvió un criterio de validación.';
    checkValue('check-browser',result?.validation?.browser,'Coincide'); checkValue('check-packets',result?.validation?.packets,'Coinciden'); checkValue('check-integrity',result?.integrity,'Correcta');
    renderBrowser(result); renderPackets(result?.packets || []);
    $('evidence-limitation').hidden = !result?.validation?.limitation; $('evidence-limitation').textContent = result?.validation?.limitation || '';
    $('result').textContent = JSON.stringify(result ?? value,null,2);
    $('evidence-incident').querySelector('details').open = false;
    updateContext(); checkFiles(value,version);
  }
  function actionFeedback(text, error = false) {
    $('wireshark-feedback').textContent = error ? summarizeError(text).message : text;
    if (error) showIncident([$('evidence-errors').textContent,text].filter(Boolean).join('\n'));
  }
  for (const id of ['download-capture','download-fields','download-report']) $(id).addEventListener('click',event => { if ($(id).getAttribute('aria-disabled') === 'true') event.preventDefault(); });
  $('browser-image').addEventListener('error',() => { $('browser-figure').hidden = true; $('browser-image-empty').hidden = false; $('browser-image-empty').textContent = 'La imagen del navegador ya no está disponible.'; });
  document.addEventListener('lab:protocol-selected',event => { selected = event.detail; updateContext(); });
  window.labEvidence = {show,begin,failedToStart,summarizeError,syncOpenButton,actionFeedback};
})();
