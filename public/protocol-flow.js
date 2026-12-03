(() => {
  if (!document.querySelector('#protocol-flow')) return;
  // Cada paso explica una operación; sus mensajes no son eventos de captura.
  const step = (from, to, title, detail, phase = 2) => ({ from, to, title, detail, phase });
  const peerActors = [['Chrome A', 'Emisor WebRTC'], ['Chrome B', 'Receptor WebRTC'], ['TShark', 'Análisis de captura']];
  const webActors = [['Chrome', 'Perfil temporal'], ['Servidor local', 'Servicio de prueba'], ['TShark', 'Análisis de captura']];
  const profiles = {
    http: { name: 'HTTP', actors: webActors, steps: [
      step(0, 1, 'Pedir un recurso', 'Chrome envía GET /api/echo con un nonce: un identificador que hace única esta solicitud.'),
      step(1, 0, 'Recibir la respuesta', 'El servidor responde HTTP 200 y devuelve el mismo nonce dentro de un JSON.'),
      step(0, 0, 'Comparar el identificador', 'JavaScript comprueba que el identificador recibido coincide con el enviado.') ] },
    dns: { name: 'DNS', actors: [['Chrome', 'Resolvedor del perfil'], ['DNS local', 'DNS sobre HTTPS'], ['Servidor HTTP', '127.0.0.1'], ['TShark', 'Análisis de captura']], steps: [
      step(0, 1, 'Preguntar por el nombre', 'El resolvedor de Chrome consulta un nombre nuevo de redes.test dentro de una conexión HTTPS.'),
      step(1, 0, 'Obtener una dirección', 'El resolvedor local responde a la consulta A con 127.0.0.1. También pueden existir consultas de otros tipos.'),
      step(0, 2, 'Usar la dirección resuelta', 'Chrome utiliza esa dirección para abrir la página HTTP de la prueba. No se cambia el DNS del sistema.') ] },
    tcp: { name: 'TCP', actors: webActors, steps: [
      step(0, 1, 'SYN: iniciar conexión', 'La pila TCP que utiliza Chrome pide abrir una conexión con el servidor.'),
      step(1, 0, 'SYN + ACK: aceptar', 'El servidor acepta y confirma la solicitud de establecimiento.'),
      step(0, 1, 'ACK: confirmar', 'El cliente confirma. La conexión puede transportar los datos HTTP.'),
      step(0, 1, 'Transportar la solicitud', 'El GET con nonce permite localizar el flujo TCP de esta prueba y buscar su SYN y SYN/ACK.') ] },
    udp: { name: 'UDP', actors: peerActors, steps: [
      step(0, 1, 'Elegir los puertos', 'Dos RTCPeerConnection dentro del mismo Chrome intercambian sus candidatos ICE mediante JavaScript.'),
      step(0, 1, 'Enviar datagramas', 'WebRTC envía mensajes de conectividad y transporte en datagramas UDP.'),
      step(1, 0, 'Intercambiar tráfico de la sesión', 'El otro extremo envía sus respuestas y control. UDP no incorpora confirmaciones de entrega propias.') ] },
    ipv4: { name: 'IPv4', actors: webActors, steps: [
      step(0, 1, 'Dirigir a 127.0.0.1', 'Chrome solicita un recurso al servidor de loopback IPv4.'),
      step(0, 1, 'Encapsular en IPv4', 'La pila del sistema transporta la solicitud TCP/HTTP en paquetes con cabecera IPv4.'),
      step(1, 0, 'Responder por loopback', 'La respuesta devuelve el nonce y la dirección del cliente. Los dos extremos están en este equipo.') ] },
    ipv6: { name: 'IPv6', actors: [['Chrome', 'Perfil temporal'], ['Servidor IPv6', 'Loopback ::1'], ['TShark', 'Análisis de captura']], steps: [
      step(0, 1, 'Navegar a ::1', 'Chrome abre http://[::1]:puerto/probe.html con un identificador de esta ejecución.'),
      step(0, 1, 'Enviar por IPv6', 'La solicitud HTTP viaja sobre TCP dentro de paquetes con cabecera IPv6.'),
      step(1, 0, 'Recibir la página', 'Chrome registra ::1 como dirección remota. Esta prueba demuestra IPv6 local, no acceso IPv6 a Internet.') ] },
    tls: { name: 'TLS', actors: webActors, steps: [
      step(0, 1, 'ClientHello', 'Chrome inicia la negociación TLS del servicio HTTPS local.'),
      step(1, 0, 'Negociar el canal seguro', 'El servidor responde con ServerHello y los demás mensajes de negociación. Se usa un certificado del laboratorio.'),
      step(0, 1, 'Enviar HTTP protegido', 'Tras completar TLS, la solicitud HTTP viaja cifrada. La excepción de certificado se limita al Chrome temporal.'),
      step(1, 0, 'Recibir HTTPS', 'Chrome registra la versión TLS y los detalles de seguridad de la respuesta.') ] },
    websocket: { name: 'WebSocket', actors: webActors, steps: [
      step(0, 1, 'Solicitar Upgrade', 'Chrome inicia el cambio del intercambio HTTP a WebSocket.'),
      step(1, 0, '101 Switching Protocols', 'El servidor acepta el cambio y queda abierto el canal WebSocket.'),
      step(0, 1, 'Enviar un mensaje único', 'Chrome envía una trama de texto con ws- y un identificador nuevo.'),
      step(1, 0, 'Devolver el eco', 'El servidor devuelve el texto. JavaScript exige que coincida exactamente con el enviado.') ] },
    quic: { name: 'QUIC', actors: [['Chrome', 'HTTP/3'], ['Caddy local', 'QUIC sobre UDP'], ['TShark', 'Análisis de captura']], steps: [
      step(0, 1, 'Iniciar QUIC', 'Chrome envía paquetes QUIC Initial al puerto UDP del Caddy temporal.'),
      step(1, 0, 'Negociar protección', 'QUIC integra TLS 1.3 para establecer las claves del transporte. Este intercambio se muestra resumido.'),
      step(0, 1, 'Pedir por HTTP/3', 'Chrome solicita el recurso con el identificador de la ejecución mediante HTTP/3.'),
      step(1, 0, 'Responder con h3', 'Caddy devuelve el contenido. CDP debe registrar h3 y el cuerpo debe contener el identificador esperado.') ] },
    stun: { name: 'STUN', actors: peerActors, steps: [
      step(0, 1, 'Compartir candidatos ICE', 'Los dos extremos locales intercambian sus direcciones mediante JavaScript, sin un servidor STUN público.'),
      step(0, 1, 'Binding Request', 'Un extremo usa un mensaje STUN para comprobar la conectividad con el otro.'),
      step(1, 0, 'Binding Success Response', 'El otro extremo responde. Las comprobaciones ICE también se realizan en el sentido contrario.') ] },
    turn: { name: 'TURN', actors: [['Chrome A', 'WebRTC con relay'], ['coturn local', 'Retransmisión TURN'], ['Chrome B', 'WebRTC con relay'], ['TShark', 'Análisis de captura']], steps: [
      step(0, 1, 'Reservar un relay para A', 'Chrome A solicita Allocate y se autentica con credenciales temporales del laboratorio.'),
      step(1, 0, 'Entregar la dirección relay', 'coturn responde Allocate Success y asigna una dirección de retransmisión.'),
      step(2, 1, 'Reservar un relay para B', 'Chrome B también obtiene un relay. iceTransportPolicy obliga a usar retransmisión.'),
      step(0, 1, 'Enviar hacia el relay', 'Tras intercambiar SDP y candidatos, el tráfico de la sesión se dirige al relay remoto.'),
      step(1, 2, 'Retransmitir al receptor', 'coturn entrega el tráfico al otro extremo. El resultado debe mostrar relay seleccionado en ambos lados.') ] },
    dtls: { name: 'DTLS', actors: peerActors, steps: [
      step(0, 1, 'Preparar el transporte ICE', 'Los extremos negocian SDP y seleccionan conectividad para WebRTC.'),
      step(0, 1, 'Negociar DTLS', 'Los extremos intercambian mensajes de handshake DTLS sobre UDP. A y B no fijan aquí el rol de cliente.'),
      step(1, 0, 'Completar la negociación', 'El transporte DTLS alcanza connected. Chrome proporciona ese estado y el cifrado negociado.') ] },
    sctp: { name: 'SCTP', actors: peerActors, steps: [
      step(0, 1, 'Anunciar el canal de datos', 'La negociación SDP incluye a=sctp-port. Primero se establece el transporte ICE y DTLS.'),
      step(0, 1, 'Establecer SCTP sobre DTLS', 'Los extremos establecen la asociación SCTP y abren RTCDataChannel sobre el transporte protegido.'),
      step(0, 1, 'Entregar el mensaje', 'Chrome A envía redes-identificador y Chrome B registra el mismo texto.'),
      step(0, 0, 'Consultar el transporte', 'La API debe indicar SCTP conectado. La captura muestra DTLS cifrado: no se afirma descifrar SCTP.') ] },
    srtp: { name: 'SRTP', actors: peerActors, steps: [
      step(0, 0, 'Crear vídeo sintético', 'Un canvas genera vídeo con captureStream(). No se utiliza cámara ni micrófono.'),
      step(0, 1, 'Establecer claves para medios', 'ICE y DTLS preparan la sesión. DTLS-SRTP deriva las claves que protegerán el vídeo.'),
      step(0, 1, 'Transmitir vídeo protegido', 'Los paquetes SRTP viajan por UDP. El vídeo no se transporta como carga de DTLS.'),
      step(1, 1, 'Registrar la recepción', 'getStats() registra paquetes recibidos y su SSRC. El contenido multimedia sigue cifrado.') ] },
    srtcp: { name: 'SRTCP', actors: peerActors, steps: [
      step(0, 1, 'Establecer la sesión multimedia', 'ICE y DTLS-SRTP preparan las claves. El emisor comienza a enviar vídeo protegido.'),
      step(1, 0, 'Enviar informes de recepción', 'El receptor devuelve control RTCP protegido mediante SRTCP.'),
      step(0, 1, 'Intercambiar control protegido', 'El control utiliza el transporte UDP de la sesión junto con los medios.'),
      step(0, 0, 'Consultar informes remotos', 'Chrome registra remote-inbound-rtp y mediciones de ida y vuelta. El informe no se descifra.') ] },
  };
  const criteria = {
    http: 'TShark relaciona el GET único con su respuesta 200 mediante http.request_in.',
    dns: 'Con las claves del perfil temporal, TShark lee la consulta DoH y la respuesta A del nombre navegado.',
    tcp: 'TShark busca SYN y SYN/ACK en el flujo TCP de la solicitud HTTP identificada por nonce.',
    udp: 'Los puertos UDP y el intervalo de la captura se contrastan con los candidatos WebRTC.',
    ipv4: 'La solicitud única debe tener cabecera IPv4 y coincidir con la dirección usada en Chrome.',
    ipv6: 'La URL de esta ejecución debe aparecer en paquetes IPv6 y Chrome debe registrar ::1.',
    tls: 'La versión TLS observada por Chrome se contrasta con un ClientHello en el puerto HTTPS.',
    websocket: 'El eco exacto en Chrome se contrasta con tramas WebSocket del servidor local.',
    quic: 'Chrome debe registrar h3 y TShark reconocer QUIC con versión en el puerto de Caddy.',
    stun: 'TShark busca Binding Request y Success Response en los puertos de la sesión conectada.',
    turn: 'Se contrastan Allocate Request y Success con relay seleccionado en ambos extremos.',
    dtls: 'Se exige estado DTLS connected y mensajes de negociación en la captura de la sesión.',
    sctp: 'Se exige SCTP conectado, entrega exacta y a=sctp-port en SDP, correlacionados con DTLS capturado.',
    srtp: 'Se contrastan el perfil SRTP negociado, los paquetes recibidos y el SSRC visible en la captura.',
    srtcp: 'Se contrastan informes remotos, el perfil negociado y la estructura SRTCP con índice y bit E activo.',
  };
  for (const [id, profile] of Object.entries(profiles)) {
    profile.steps.unshift(step(null, null, 'Preparar y capturar', 'El ejecutor prepara los servicios e inicia dumpcap antes de abrir el Chrome temporal.', 0));
    profile.steps.push(step(0, profile.actors.length - 1, 'Contrastar con la captura', criteria[id], 3));
  }
  const $ = id => document.getElementById(id);
  const root = $('protocol-flow'), select = $('flow-protocol');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let id = 'http', index = 0, playing = false, timer, animation, remaining = 3000, started = 0;
  let visible = true, mode = 'preview', phase = 0, lastJob;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = (name, attrs) => { const node = document.createElementNS(ns, name); for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value); return node; };
  const activeStep = () => profiles[id].steps[index];
  const point = actor => 600 * (actor + .5) / profiles[id].actors.length;
  function suspend() {
    if (timer) { clearTimeout(timer); timer = undefined; remaining = Math.max(0, remaining - (performance.now() - started)); }
    animation?.pause();
  }
  function canPlay() { return playing && visible && !document.hidden && !$('animation-view').hidden; }
  function schedule() {
    suspend();
    $('flow-play').textContent = playing ? 'Pausar explicación' : index === profiles[id].steps.length - 1 ? 'Repetir explicación' : 'Reproducir explicación';
    $('flow-play').setAttribute('aria-pressed', String(playing));
    $('flow-playback-status').textContent = reduced.matches ? 'Movimiento reducido' : '';
    if (!canPlay()) return;
    if (!reduced.matches) animation?.play();
    started = performance.now();
    timer = setTimeout(() => {
      timer = undefined;
      const next = profiles[id].steps[index + 1];
      if (!next) { playing = false; schedule(); return; }
      if (mode === 'running' && next.phase > phase) { remaining = 300; $('flow-playback-status').textContent = 'Esperando al ejecutor'; schedule(); return; }
      index++; draw();
    }, remaining);
  }
  function draw() {
    suspend(); animation?.cancel(); animation = undefined; remaining = 3000;
    const profile = profiles[id], current = activeStep();
    root.dataset.protocol = id; root.dataset.step = String(index);
    $('flow-actors').style.setProperty('--actor-count', profile.actors.length);
    $('flow-actors').replaceChildren(...profile.actors.map(([name, role], actor) => {
      const element = document.createElement('div'); element.className = 'flow-actor';
      element.dataset.active = String(actor === current.from || actor === current.to);
      const title = document.createElement('strong'); title.textContent = name;
      const subtitle = document.createElement('span'); subtitle.textContent = role;
      element.append(title, subtitle); return element;
    }));
    $('flow-nodes').replaceChildren(...profile.actors.map((_, actor) => {
      const group = svg('g', { transform: `translate(${point(actor)} 94)`, class: 'flow-node', 'data-active': String(actor === current.from || actor === current.to) });
      group.append(svg('circle', { r: 23 }), svg('path', { d: actor === profile.actors.length - 1 ? 'M-9 8V1M0 8V-9M9 8V-3M-13 13H13' : actor === 0 ? 'M-12-8H12V7H-12ZM-5 13H5M0 7V13' : 'M-11-11H11V11H-11ZM-6-4H6M-6 3H6' }));
      return group;
    }));
    const links = $('flow-links'); links.replaceChildren();
    // Las líneas base describen relaciones, la curva azul el mensaje explicado.
    for (let a = 0; a < profile.actors.length - 1; a++) links.append(svg('path', { d: `M${point(a) + 24} 94H${point(a + 1) - 24}`, class: 'flow-base' }));
    const packet = $('flow-packet'); packet.style.opacity = '0'; packet.style.transform = 'none';
    if (current.from !== null && current.to !== null) {
      let x0 = point(current.from), x1 = point(current.to), y0 = 70, y1 = 70;
      const same = current.from === current.to;
      if (same) { x0 -= 16; x1 += 16; }
      const mid = (x0 + x1) / 2, peak = same ? 2 : 8;
      links.append(svg('path', { d: `M${x0} ${y0}Q${mid} ${peak} ${x1} ${y1}`, class: 'flow-message-path', 'marker-end': 'url(#flow-arrow)' }));
      const frames = Array.from({ length: 25 }, (_, n) => { const t = n / 24, x = (1-t)**2*x0 + 2*(1-t)*t*mid + t*t*x1, y = (1-t)**2*y0 + 2*(1-t)*t*peak + t*t*y1; return { transform: `translate(${x}px, ${y}px)` }; });
      packet.style.opacity = '1';
      packet.style.transform = frames.at(-1).transform;
      if (!reduced.matches) { animation = packet.animate(frames, { duration: 1000, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'forwards' }); animation.pause(); }
    }
    $('flow-scene-title').textContent = current.title + '. ' + current.detail;
    $('flow-counter').textContent = `Paso ${index + 1} de ${profile.steps.length}`;
    $('flow-message').textContent = current.title;
    $('flow-explanation').textContent = current.detail;
    $('flow-steps').replaceChildren(...profile.steps.map((item, i) => {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = String(i + 1);
      button.setAttribute('aria-label', `Paso ${i + 1}: ${item.title}`);
      button.setAttribute('aria-current', i === index ? 'step' : 'false');
      button.disabled = mode === 'running' && item.phase > phase;
      button.addEventListener('click', () => { playing = false; index = i; draw(); }); return button;
    }));
    $('flow-previous').disabled = index === 0;
    const next = profile.steps[index + 1];
    $('flow-next').disabled = !next || (mode === 'running' && next.phase > phase);
    schedule();
  }
  function choose(value) {
    if (!profiles[value] || (id === value && lastJob)) return;
    id = value; index = 0; playing = false; mode = 'preview'; phase = 0; lastJob = undefined;
    root.dataset.execution = mode; select.value = value; $('flow-mode').textContent = 'Vista previa';
    $('flow-execution').textContent = 'Explora los pasos o pulsa Demostrar ' + profiles[id].name + ' para ejecutar la prueba real.';
    draw();
  }
  for (const [value, profile] of Object.entries(profiles)) { const option = document.createElement('option'); option.value = value; option.textContent = profile.name; select.append(option); }
  select.addEventListener('change', () => { choose(select.value); document.dispatchEvent(new CustomEvent('lab:preview', { detail: id })); });
  $('flow-play').addEventListener('click', () => { if (index === profiles[id].steps.length - 1 && !playing) { index = 0; playing = true; draw(); } else { playing = !playing; schedule(); } });
  $('flow-previous').addEventListener('click', () => { if (index > 0) { playing = false; index--; draw(); } });
  $('flow-next').addEventListener('click', () => { const next = profiles[id].steps[index + 1]; if (next && (mode !== 'running' || next.phase <= phase)) { playing = false; index++; draw(); } });
  const tabs = [$('tab-animation'), $('tab-console'), $('tab-wireshark')];
  function view(tab) {
    for (const item of tabs) { const active = item === tab; item.setAttribute('aria-selected', String(active)); item.tabIndex = active ? 0 : -1; $(item.getAttribute('aria-controls')).hidden = !active; }
    $('clear-console').hidden = tab !== $('tab-console'); schedule();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => view(tab));
    tab.addEventListener('keydown', event => { if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return; event.preventDefault(); const next = tabs[event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (i + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; view(next); next.focus(); });
  });
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; schedule(); }, { threshold: .1 }).observe(root);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', draw);
  window.protocolFlow = {
    select: choose,
    start(value) {
      lastJob = undefined; choose(value); mode = 'running'; playing = !reduced.matches; phase = 0; select.disabled = true;
      root.dataset.execution = mode; $('flow-mode').textContent = 'Prueba en ejecución'; $('flow-execution').textContent = 'Preparando la ejecución real…'; draw();
    },
    update(job) {
      lastJob = job; const stages = job.events.filter(event => event.kind === 'stage').map(event => event.text).join('\n');
      phase = /Analizando|Deteniendo/.test(stages) ? 3 : /Ejecutando la acción/.test(stages) ? 2 : /Iniciando la captura/.test(stages) ? 1 : 0;
      const done = job.state !== 'running';
      if (done) {
        phase = 4; select.disabled = false; mode = job.state === 'verified' ? 'verified' : 'failed';
        $('flow-mode').textContent = mode === 'verified' ? 'Prueba verificada' : 'Prueba con incidencias';
        if (mode === 'failed') { playing = false; $('flow-playback-status').textContent = 'Explicación detenida'; }
      }
      root.dataset.execution = mode;
      $('flow-execution').textContent = job.state === 'verified' ? `Ejecución real: ${job.protocol} verificado. Tramas ${job.result.validation.frames.join(', ')}.` : job.stage;
      // No reiniciar la animación del mensaje con cada respuesta del sondeo.
      [...$('flow-steps').children].forEach((button, i) => { button.disabled = mode === 'running' && profiles[id].steps[i].phase > phase; });
      const next = profiles[id].steps[index + 1]; $('flow-next').disabled = !next || (mode === 'running' && next.phase > phase); schedule();
    },
    fail(message) { mode = 'failed'; root.dataset.execution = mode; playing = false; select.disabled = false; $('flow-mode').textContent = 'Prueba con incidencias'; $('flow-execution').textContent = message; schedule(); },
  };
  choose('http'); view(new URLSearchParams(location.search).get('vista') === 'wireshark' ? $('tab-wireshark') : $('tab-animation'));
})();
