/* Navegación de exploración: no inicia capturas ni depende de la API. */
(() => {
  const groups = [
    ['Aplicación', ['http', 'dns', 'websocket']], ['Transporte', ['tcp', 'udp', 'quic', 'sctp']],
    ['Internet', ['ipv4', 'ipv6']], ['Seguridad', ['tls', 'dtls']],
    ['Conectividad en tiempo real', ['stun', 'turn']], ['Multimedia protegida', ['srtp', 'srtcp']],
  ];
  const descriptions = {
    http: ['HTTP', 'Intercambia solicitudes y respuestas para obtener recursos de un servidor.'],
    dns: ['DNS', 'Resuelve nombres de dominio en direcciones. Este escenario utiliza DNS sobre HTTPS local.'],
    websocket: ['WebSocket', 'Mantiene un canal bidireccional para intercambiar mensajes tras el Upgrade HTTP.'],
    tcp: ['TCP', 'Establece una conexión fiable: SYN, SYN-ACK y ACK antes de transportar datos.'],
    udp: ['UDP', 'Transporta datagramas sin establecimiento de conexión ni confirmaciones de entrega propias.'],
    quic: ['QUIC', 'Transporta flujos sobre UDP e integra TLS 1.3. Aquí sirve una comunicación HTTP/3.'],
    sctp: ['SCTP', 'Transporta los mensajes de RTCDataChannel sobre DTLS en esta sesión WebRTC.'],
    ipv4: ['IPv4', 'Direcciona paquetes con direcciones de 32 bits. El escenario utiliza loopback 127.0.0.1.'],
    ipv6: ['IPv6', 'Direcciona paquetes con direcciones de 128 bits. El escenario utiliza loopback ::1.'],
    tls: ['TLS', 'Negocia un canal cifrado y autentica al servidor para proteger HTTP.'],
    dtls: ['DTLS', 'Negocia protección sobre datagramas para el transporte de WebRTC.'],
    stun: ['STUN', 'Comprueba conectividad entre candidatos ICE mediante Binding Request y su respuesta.'],
    turn: ['TURN', 'Reserva un relay y retransmite tráfico cuando la sesión requiere un intermediario.'],
    srtp: ['SRTP', 'Protege los paquetes multimedia. Las claves se negocian mediante DTLS-SRTP.'],
    srtcp: ['SRTCP', 'Protege los informes de control y recepción de la sesión multimedia.'],
  };
  const fullNames = {http:'Hypertext Transfer Protocol', dns:'Domain Name System', tcp:'Transmission Control Protocol', udp:'User Datagram Protocol', ipv4:'Internet Protocol · versión 4', ipv6:'Internet Protocol · versión 6', tls:'Transport Layer Security', dtls:'Datagram Transport Layer Security', stun:'Session Traversal Utilities for NAT', turn:'Traversal Using Relays around NAT', sctp:'Stream Control Transmission Protocol', srtp:'Secure Real-time Transport Protocol', srtcp:'Secure Real-time Transport Control Protocol'};
  const nav = document.querySelector('#protocol-navigation');
  const buttons = [];
  for (const [name, ids] of groups) {
    const section = document.createElement('section');
    const heading = document.createElement('h2'); heading.textContent = name; section.append(heading);
    for (const id of ids) {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.protocol = id; button.dataset.test = id; button.setAttribute('aria-label', 'Seleccionar ' + descriptions[id][0]); button.setAttribute('aria-describedby', 'state-' + id);
      const label = document.createElement('span'); label.textContent = descriptions[id][0];
      const result = document.createElement('span'); result.className = 'test-result'; result.id = 'state-' + id; result.textContent = 'Sin ejecutar';
      button.append(label, result); button.setAttribute('aria-pressed', String(id === 'http'));
      button.addEventListener('click', () => document.dispatchEvent(new CustomEvent('lab:preview', { detail: id })));
      section.append(button); buttons.push(button);
    }
    nav.append(section);
  }
  nav.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const visible = buttons.filter(button => !button.closest('section').hidden && !button.hidden && !button.disabled);
    const index = visible.indexOf(document.activeElement); if (index < 0) return;
    event.preventDefault(); visible[event.key === 'Home' ? 0 : event.key === 'End' ? visible.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : visible.length - 1)) % visible.length]?.focus();
  });
  document.querySelector('#protocol-search').addEventListener('input', event => {
    const query = event.target.value.trim().toLowerCase();
    buttons.forEach(button => button.hidden = !descriptions[button.dataset.protocol][0].toLowerCase().includes(query));
    [...nav.children].forEach(section => section.hidden = [...section.querySelectorAll('button')].every(button => button.hidden));
    document.querySelector('#search-empty').hidden = buttons.some(button => !button.hidden);
  });
  document.addEventListener('lab:protocol-selected', event => {
    if (!descriptions[event.detail]) return;
    const [name, description] = descriptions[event.detail];
    document.querySelector('#title').textContent = name;
    document.querySelector('#protocol-description').textContent = description;
    document.querySelector('#protocol-category').textContent = groups.find(([, ids]) => ids.includes(event.detail))[0];
    const full = document.querySelector('#protocol-full-name'); full.textContent = fullNames[event.detail] || ''; full.hidden = !full.textContent;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.protocol === event.detail)));
    if (matchMedia('(max-width:760px)').matches) {
      const active = buttons.find(button => button.dataset.protocol === event.detail);
      // Déplacer seulement la bande de navigation, jamais la page de travail.
      nav.scrollLeft += active.getBoundingClientRect().left - nav.getBoundingClientRect().left - 8;
    }
  });
  const primary = document.querySelector('#run-all');
  new MutationObserver(() => buttons.forEach(button => button.disabled = primary.getAttribute('aria-busy') === 'true')).observe(primary, {attributes:true, attributeFilter:['aria-busy']});
  let feedbackTimer;
  document.querySelector('#copy-command').addEventListener('click', async () => {
    const feedback = document.querySelector('#copy-feedback');
    clearTimeout(feedbackTimer);
    try { await navigator.clipboard.writeText(document.querySelector('#command-input').value); feedback.textContent = 'Comando copiado'; }
    catch { feedback.textContent = 'Selecciona el comando para copiarlo manualmente.'; }
    feedbackTimer = setTimeout(() => feedback.textContent = '', 2500);
  });
})();
