(() => {
  const $ = id => document.getElementById(id);
  const play = $('tcp-play');
  if (!window.gsap || !window.DrawSVGPlugin || !window.MotionPathPlugin) {
    $('tcp-motion-status').textContent = 'No se pudo cargar GSAP. El historial completo permanece visible; recarga la página para animarla.';
    return;
  }
  gsap.registerPlugin(DrawSVGPlugin, MotionPathPlugin);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const chapters = [...document.querySelectorAll('[data-chapter]')];
  const starts = [0, 1, 6, 11, 16];
  const stops = [0, 5.5, 10.5, 15.5, 22];
  const narratives = [
    ['Antes del primer mensaje', 'La conexión todavía no existe.', 'El servidor está escuchando. Antes de enviar datos, ambos extremos deben establecer la conexión TCP.', 'Inicio de secuencia: 100', 'Inicio de secuencia: 500', 'Cada extremo tiene su propia secuencia de bytes.'],
    ['Primer intercambio / SYN', 'El navegador solicita una conexión.', 'SYN significa sincronización. Es un segmento TCP con el que el navegador solicita abrir la conexión y anuncia su número inicial de secuencia.', 'SYN / SEQ = 100', 'Espera y recibe SYN', 'SYN ocupa una posición en la secuencia: el siguiente valor esperado es 101.'],
    ['Segundo intercambio / SYN + ACK', 'El servidor acepta y propone su inicio.', 'El servidor confirma el SYN recibido y anuncia su propia secuencia. El mensaje combina las banderas SYN y ACK.', 'Recibe ACK = 101', 'SYN + ACK / SEQ = 500', 'ACK = 101 significa «espero tu siguiente byte en la posición 101».'],
    ['Tercer intercambio / ACK', 'El navegador confirma la respuesta.', 'El navegador confirma que recibió la respuesta. Cuando llega este ACK, ambos extremos tienen la conexión establecida.', 'ACK / SEQ = 101', 'Recibe ACK = 501', 'Un ACK sin datos no consume una posición de la secuencia.'],
    ['Después del establecimiento', 'La conexión ya puede transportar HTTP.', 'Con TCP establecido, el navegador ya puede enviar su solicitud HTTP al servidor.', 'Envía una solicitud GET', 'Recibe datos de aplicación', 'El GET posterior es contexto de la prueba. No es un cuarto mensaje del handshake.'],
  ];
  const packet = $('tcp-packet');
  // Tipografía visual: compensar la escala del viewBox, sin alterar la timeline TCP.
  new ResizeObserver(() => {
    const diagram = $('tcp-diagram'), width = diagram.getBoundingClientRect().width;
    if (width) $('tcp-packet-name').style.fontSize = parseFloat(getComputedStyle(diagram).fontSize) * 900 / width + 'px';
  }).observe($('tcp-diagram'));
  const rows = [1,2,3,4].map(i => $('tcp-row-' + i));
  gsap.set(rows, { autoAlpha: 0, y: 5 });
  gsap.set(packet, { autoAlpha: 0 });
  gsap.set('#tcp-link-active', { drawSVG: '0% 0%' });
  gsap.set('.tcp-device-halo', { autoAlpha: 0, transformOrigin: '50% 50%' });
  const timeline = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' }, onUpdate: render, onComplete: () => { render(); status('Comunicación completada. Puedes repetirla o revisar un intercambio.'); } });
  timeline.to({ elapsed: 0 }, { elapsed: 22, duration: 22, ease: 'none' }, 0);
  rows.forEach((row, offset) => {
    const start = starts[offset + 1], path = $('tcp-path-' + (offset + 1));
    const halo = $(offset === 1 ? 'tcp-client-halo' : 'tcp-server-halo');
    timeline.addLabel(['syn', 'syn-ack', 'ack', 'http'][offset], start);
    timeline.fromTo(packet,
      { autoAlpha: 1, motionPath: { path, align: path, alignOrigin: [.5,.5], start: 0, end: 0 } },
      { autoAlpha: 1, motionPath: { path, align: path, alignOrigin: [.5,.5], start: 0, end: 1 }, duration: 2.7, ease: 'power1.inOut', immediateRender: false }, start + .35);
    timeline.set(packet, { autoAlpha: 0 }, start + 3.05);
    timeline.to(row, { autoAlpha: 1, y: 0, duration: .25 }, start + 3.05);
    timeline.fromTo(halo, { scale: .95, autoAlpha: .7 }, { scale: 1.2, autoAlpha: 0, duration: .55, immediateRender: false }, start + 3.05);
  });
  timeline.to('#tcp-link-active', { drawSVG: '100%', duration: .45 }, 14.05);
  let current = -1;
  const timeLabel = t => `00:${String(Math.floor(t)).padStart(2, '0')}`;
  function stageAt(time) { return time < 1 ? 0 : time < 6 ? 1 : time < 11 ? 2 : time < 16 ? 3 : 4; }
  function status(text) { $('tcp-motion-status').textContent = reduced.matches ? 'Movimiento reducido: cada control muestra un intercambio completo, sin desplazamientos.' : text; }
  function render() {
    if (!timeline) return;
    const time = timeline.time(), stage = stageAt(time);
    document.body.dataset.tcpStage = String(stage);
    document.body.dataset.tcpPlaying = String(!timeline.paused() && time < timeline.duration());
    $('tcp-progress').value = String(time);
    $('tcp-time').textContent = timeLabel(time) + ' / 00:22';
    play.querySelector('span').textContent = reduced.matches ? 'Avanzar' : !timeline.paused() && time < timeline.duration() ? 'Pausar' : time >= timeline.duration() ? 'Repetir' : 'Reproducir';
    play.setAttribute('aria-pressed', String(!timeline.paused() && time < timeline.duration()));
    $('tcp-next').disabled = stage === 4;
    const client = time < 1 ? 'CLOSED' : time < 9.05 ? 'SYN-SENT' : 'ESTABLISHED';
    const server = time < 4.05 ? 'LISTEN' : time < 14.05 ? 'SYN-RECEIVED' : 'ESTABLISHED';
    for (const [side, state] of [['client',client], ['server',server]]) { const element = $('tcp-' + side + '-state'); element.textContent = state; element.dataset.connected = String(state === 'ESTABLISHED'); }
    $('tcp-packet-name').textContent = ['', 'SYN', 'SYN + ACK', 'ACK', 'HTTP GET'][stage];
    packet.dataset.kind = stage === 4 ? 'data' : 'control';
    const connected = time >= 14.05;
    $('tcp-link-state').textContent = connected ? 'Conexión establecida' : time >= 1 ? 'Negociando la conexión' : 'Sin conexión TCP';
    $('tcp-link-state').dataset.connected = String(connected);
    const completed = [4.05, 9.05, 14.05, 19.05].filter(arrival => time >= arrival).length;
    $('tcp-history-count').textContent = completed + ' de 4';
    $('tcp-history-empty').hidden = completed > 0;
    $('tcp-wire-detail').textContent = ['Cada extremo tiene su propia secuencia de bytes.', 'SYN / SEQ = 100', 'SYN + ACK / SEQ = 500 / ACK = 101', 'ACK / SEQ = 101 / ACK = 501', 'GET /api/echo sobre la conexión TCP'][stage];
    if (stage !== current) {
      current = stage;
      const [section, title, detail, fieldA, fieldB, insight] = narratives[stage];
      for (const [target, text] of [['section',section],['title',title],['detail',detail],['field-a',fieldA],['field-b',fieldB],['insight',insight]]) $('tcp-' + target).textContent = text;
      chapters.forEach((button, i) => button.setAttribute('aria-current', i === stage ? 'step' : 'false'));
    }
  }
  function seekStage(stage) { timeline.pause().time(stops[stage]); render(); status('Intercambio seleccionado. Puedes continuar o reproducir desde aquí.'); }
  play.addEventListener('click', () => {
    if (reduced.matches) { seekStage(current === 4 ? 0 : current + 1); return; }
    if (!timeline.paused() && timeline.time() < timeline.duration()) { timeline.pause(); status('Animación pausada. La secuencia conserva los mensajes anteriores.'); }
    else { if (timeline.time() >= timeline.duration()) timeline.time(0); timeline.play(); status('Sigue los mensajes entre el navegador y el servidor.'); }
    render();
  });
  $('tcp-reset').addEventListener('click', () => seekStage(0));
  $('tcp-next').addEventListener('click', () => seekStage(Math.min(4, current + 1)));
  chapters.forEach((button, i) => button.addEventListener('click', () => seekStage(i)));
  $('tcp-progress').addEventListener('input', event => { timeline.pause().time(Number(event.target.value)); render(); status('Posición seleccionada en la secuencia.'); });
  function pauseHidden() { if (!timeline.paused()) { timeline.pause(); render(); status('Animación pausada al salir de la escena. Pulsa Reproducir para continuar.'); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseHidden(); });
  new IntersectionObserver(entries => { if (!entries[0].isIntersecting) pauseHidden(); }, { threshold: .1 }).observe($('tcp-diagram'));
  reduced.addEventListener('change', () => { seekStage(current < 0 ? 0 : current); });
  window.addEventListener('pagehide', () => timeline.kill(), { once: true });
  timeline.time(0); render(); status('Puedes reproducir o recorrer cada intercambio.'); play.disabled = false;
})();
