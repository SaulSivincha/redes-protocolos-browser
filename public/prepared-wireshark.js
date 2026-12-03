(() => {
  const $ = id => document.getElementById(id);
  if (!$('wireshark-view')) return;
  let records = [], selected = 'http';
  const formatDate = value => new Date(value).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' });
  function show(id) {
    selected = id;
    const record = records.find(record => record.id === id);
    if (!record) return;
    $('wireshark-protocol').value = id;
    const image = '/evidence/wireshark/' + record.image;
    $('prepared-image').src = image;
    $('prepared-image').alt = `Ventana auténtica de Wireshark a pantalla completa: ${record.protocol}, tramas ${record.frames.join(', ')}. Captura preparada.`;
    $('prepared-original').href = image;
    $('prepared-caption').textContent = `${record.protocol} · Ejecución del ${formatDate(record.executionDate)}`;
    $('prepared-criterion').textContent = record.criteria + '.';
    $('prepared-limitation').textContent = record.limitation;
    $('prepared-limitation').hidden = !record.limitation;
    $('prepared-provenance').textContent = `${record.wiresharkVersion} · ${record.browser.name} ${record.browser.version}. Ejecución ${record.runId}. Imagen tomada el ${formatDate(record.screenshotDate)}.`;
    $('prepared-filter').textContent = 'Filtro de Wireshark: ' + record.filter;
    $('prepared-browser').textContent = JSON.stringify(record.browserEvidence, null, 2);
    $('prepared-hash').textContent = `SHA-256 de ${record.captureFile}: ${record.captureSha256}\nSHA-256 de la imagen: ${record.imageSha256}`;
    $('prepared-figure').hidden = false; $('prepared-actions').hidden = false; $('prepared-details').hidden = false; $('prepared-loading').hidden = true;
    if ($('prepared-dialog').open) updateDialog();
  }
  function updateDialog() {
    const record = records.find(record => record.id === selected);
    $('prepared-dialog-title').textContent = 'Wireshark · ' + record.protocol;
    $('prepared-dialog-image').src = $('prepared-image').src;
    $('prepared-dialog-image').alt = $('prepared-image').alt;
  }
  function enlarge() { if (!records.length) return; updateDialog(); $('prepared-dialog').showModal(); }
  $('prepared-enlarge').addEventListener('click', enlarge);
  $('prepared-fullscreen').addEventListener('click', enlarge);
  $('prepared-close').addEventListener('click', () => $('prepared-dialog').close());
  $('prepared-dialog').addEventListener('click', event => { if (event.target === $('prepared-dialog')) { const rect = event.target.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.target.close(); } });
  $('wireshark-protocol').addEventListener('change', event => show(event.target.value));
  document.addEventListener('lab:protocol-selected', event => show(event.detail));
  $('prepared-image').addEventListener('error', () => { $('prepared-loading').hidden = false; $('prepared-loading').textContent = 'No se pudo cargar esta imagen. Recarga la página o elige otro protocolo.'; $('prepared-figure').hidden = true; $('prepared-actions').hidden = true; });
  (async () => {
    try {
      const response = await fetch('/evidence/wireshark/manifest.json');
      if (!response.ok) throw Error('Capturas preparadas no disponibles.');
      const manifest = await response.json();
      if (manifest.evidenceKind !== 'prepared' || manifest.records.length !== 15) throw Error('El conjunto de capturas no está completo.');
      records = manifest.records;
      for (const record of records) { const option = document.createElement('option'); option.value = record.id; option.textContent = record.protocol; $('wireshark-protocol').append(option); }
      $('wireshark-protocol').disabled = false; show(selected);
    } catch (error) { $('prepared-loading').textContent = error.message; }
  })();
})();
