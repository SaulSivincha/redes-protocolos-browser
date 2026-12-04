(() => {
  const canvas = document.querySelector('#network-canvas');
  const context = canvas.getContext('2d');
  const region = document.querySelector('[data-loop]');
  const toggle = document.querySelector('#motion-toggle');
  const status = document.querySelector('#motion-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const css = getComputedStyle(document.documentElement);
  const colors = Object.fromEntries(['paper', 'ink', 'transmission'].map(name => [name, css.getPropertyValue('--color-' + name).trim()]));
  let labelFont = getComputedStyle(canvas).font;
  let width = 500, height = 350, phase = 0, frame = 0, last = 0;
  const state = { paused: true, seen: false, hover: false, focus: false };
  let protocol = 'http';
  document.addEventListener('lab:protocol-selected', event => {
    protocol = event.detail;
    const peers = ['udp', 'stun', 'turn', 'dtls', 'sctp', 'srtp', 'srtcp'].includes(protocol);
    document.querySelector('.source-label').textContent = peers ? 'Chrome A' : 'Navegador';
    document.querySelector('.destination-label').textContent = peers ? 'Chrome B' : 'Servidor';
    state.paused = true; sync();
  });
  function draw() {
    context.clearRect(0, 0, width, height);
    const relay = protocol === 'turn';
    const nodes = relay ? [width * .23, width * .5, width * .77] : [width * .23, width * .77];
    const y = height / 2;
    context.lineWidth = 1;
    context.strokeStyle = colors.ink; context.globalAlpha = .25;
    context.beginPath(); context.moveTo(nodes[0], y); context.lineTo(nodes.at(-1), y); context.stroke();
    nodes.forEach((x, i) => {
      context.globalAlpha = 1; context.fillStyle = colors.paper;
      context.beginPath(); context.arc(x, y, 9, 0, Math.PI * 2); context.fill(); context.stroke();
      if (relay && i === 1) { context.fillStyle = colors.ink; context.font = labelFont; context.textAlign = 'center'; context.fillText('coturn', x, y + 30); }
    });
    const t = (phase * 2) % 1;
    context.globalAlpha = 1; context.fillStyle = colors.transmission;
    context.beginPath(); context.arc(nodes[0] + (nodes.at(-1) - nodes[0]) * t, y, 4, 0, Math.PI * 2); context.fill();
    canvas.dataset.frame = String(++frame);
  }
  let request;
  function tick(now) {
    const delta = last ? Math.min(now-last,80) : 0; last=now;
    if (delta >= 0) { phase += delta * .00007; draw(); }
    request=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(request);last=0;
    const run = state.seen && !state.paused && !state.hover && !state.focus && !document.hidden && !reduced.matches;
    region.dataset.running=String(run);
    toggle.setAttribute('aria-pressed',String(state.paused));
    toggle.setAttribute('aria-label',state.paused?'Reanudar animación':'Pausar animación');
    toggle.innerHTML = state.paused ? '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7 4 9 6-9 6Z"/></svg>' : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 5v10M13 5v10"/></svg>';
    status.textContent = reduced.matches ? 'Movimiento reducido' : state.paused ? 'Animación pausada' : state.hover || state.focus ? 'Pausa al interactuar' : 'Animación activa';
    if (run) request=requestAnimationFrame(tick); else draw();
  }
  new ResizeObserver(() => {
    const rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;labelFont=getComputedStyle(canvas).font;
    const ratio=Math.min(devicePixelRatio,2);canvas.width=width*ratio;canvas.height=height*ratio;context.setTransform(ratio,0,0,ratio,0,0);draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {state.seen=entry.isIntersecting;sync();}).observe(region);
  toggle.addEventListener('click',()=>{state.paused=!state.paused;sync();});
  for (const [event,key,value] of [['pointerenter','hover',true],['pointerleave','hover',false],['focusin','focus',true],['focusout','focus',false]]) region.addEventListener(event,()=>{state[key]=value;sync();});
  document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
  phase=.4;draw();
})();
