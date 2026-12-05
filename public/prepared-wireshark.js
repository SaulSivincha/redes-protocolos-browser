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
  const dialog = $('prepared-dialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let closing = false, opener;
  function origin() {
    const preview = $('prepared-image').getBoundingClientRect();
    // Medir el destino en reposo: la escena conserva su geometría durante toda la transición.
    const width = dialog.offsetWidth, height = dialog.offsetHeight;
    const left = (innerWidth - width) / 2, top = (innerHeight - height) / 2;
    return { x: preview.left + preview.width / 2 - left - width / 2,
      y: preview.top + preview.height / 2 - top - height / 2,
      scale: Math.min(preview.width / width, preview.height / height, 1) };
  }
  function resetMotion() {
    window.gsap?.killTweensOf(dialog);
    dialog.classList.remove('prepared-dialog-motion');
    window.gsap?.set(dialog, { clearProps: 'transform,opacity,--prepared-backdrop-opacity' });
  }
  function finishClose() {
    dialog.close(); resetMotion(); closing = false;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }
  function enlarge(event) {
    if (!records.length || dialog.open) return;
    opener = event.currentTarget; closing = false; updateDialog(); resetMotion(); dialog.showModal();
    if (reduced.matches || !window.gsap) return;
    dialog.classList.add('prepared-dialog-motion');
    gsap.fromTo(dialog, { ...origin(), opacity: .25, '--prepared-backdrop-opacity': 0 },
      { x: 0, y: 0, scale: 1, opacity: 1, '--prepared-backdrop-opacity': 1,
        duration: .46, ease: 'power3.inOut', onComplete: () => dialog.classList.remove('prepared-dialog-motion') });
  }
  function close() {
    if (!dialog.open || closing) return;
    closing = true;
    if (reduced.matches || !window.gsap) { finishClose(); return; }
    gsap.killTweensOf(dialog); dialog.classList.add('prepared-dialog-motion');
    gsap.to(dialog, { ...origin(), opacity: 0, '--prepared-backdrop-opacity': 0,
      duration: .24, ease: 'power2.inOut', onComplete: finishClose });
  }
  $('prepared-enlarge').addEventListener('click', enlarge);
  $('prepared-fullscreen').addEventListener('click', enlarge);
  $('prepared-close').addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
  });
  reduced.addEventListener('change', () => {
    if (!reduced.matches || !dialog.open) return;
    if (closing) finishClose(); else resetMotion();
  });
  $('wireshark-protocol').addEventListener('change', event => {
    show(event.target.value);
    // Sincronizar la exploración cuando no hay una prueba real fijando el contexto.
    if ($('run-all').getAttribute('aria-busy') !== 'true') document.dispatchEvent(new CustomEvent('lab:preview', { detail: event.target.value }));
  });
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
