(() => {
  const canvas = document.querySelector('#network-canvas');
  const context = canvas.getContext('2d');
  const region = document.querySelector('[data-loop]');
  const toggle = document.querySelector('#motion-toggle');
  const status = document.querySelector('#motion-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const css = getComputedStyle(document.documentElement);
  const colors = Object.fromEntries(['paper', 'ink', 'accent', 'warning'].map(name => [name, css.getPropertyValue('--color-' + name).trim()]));
  let width = 500, height = 350, phase = 0, frame = 0, last = 0;
  const state = { paused: false, seen: false, hover: false, focus: false };
  const points = Array.from({ length: 84 }, (_, i) => {
    const y = 1 - 2 * (i + .5) / 84;
    const radius = Math.sqrt(1 - y * y);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
  });
  const edges = [];
  points.forEach((point, i) => {
    const nearest = points.map((p, j) => ({ j, d: Math.hypot(point.x-p.x, point.y-p.y, point.z-p.z) })).filter(p => p.j !== i).sort((a,b) => a.d-b.d).slice(0,3);
    for (const {j} of nearest) if (j > i) edges.push([i,j]);
  });
  function draw() {
    context.clearRect(0,0,width,height);
    const scale = Math.min(width * .29, height * .36);
    const projected = points.map(point => {
      const x = point.x * Math.cos(phase) + point.z * Math.sin(phase);
      const z = point.z * Math.cos(phase) - point.x * Math.sin(phase);
      const perspective = 3.4/(3.4-z*.45);
      return { x: width/2+x*scale*perspective, y: height*.43+point.y*scale*.88*perspective, z, depth: (z+1)/2 };
    });
    for (let e=0;e<edges.length;e++) {
      const [a,b] = edges[e].map(index => projected[index]);
      context.globalAlpha = .08 + (a.depth+b.depth)*.12;
      context.strokeStyle = colors.ink;
      context.lineWidth = .7;
      context.beginPath(); context.moveTo(a.x,a.y); context.lineTo(b.x,b.y); context.stroke();
      if (e % 7 === 0) {
        const t = (phase * 4 + e*.131) % 1;
        context.globalAlpha = .4 + (a.depth+b.depth)*.3;
        context.fillStyle = e%3===0 ? colors.warning : colors.accent;
        context.beginPath(); context.arc(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,1.8,0,Math.PI*2); context.fill();
      }
    }
    projected.forEach((point,i) => {
      context.globalAlpha = .25+point.depth*.7;
      context.fillStyle = i%11===0 ? colors.accent : colors.ink;
      context.beginPath(); context.arc(point.x,point.y,1.1+point.depth*1.6,0,Math.PI*2); context.fill();
    });
    for (const side of [-1,1]) {
      const center = { x: width/2 + side * scale, y: height*.43 };
      const end = { x: side === -1 ? width*.15 : width*.85, y: height*.43 };
      context.globalAlpha=.4; context.strokeStyle=colors.accent; context.lineWidth=1;
      context.setLineDash([3,5]); context.beginPath(); context.moveTo(end.x,end.y); context.lineTo(center.x,center.y); context.stroke();context.setLineDash([]);
      const t=(phase*2+ (side===1?.4:0))%1;
      context.globalAlpha=1;context.fillStyle=colors.accent;
      context.beginPath();context.arc(end.x+(center.x-end.x)*t,end.y,2.5,0,Math.PI*2);context.fill();
    }
    context.globalAlpha=1;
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
    const rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;
    const ratio=Math.min(devicePixelRatio,2);canvas.width=width*ratio;canvas.height=height*ratio;context.setTransform(ratio,0,0,ratio,0,0);draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {state.seen=entry.isIntersecting;sync();}).observe(region);
  toggle.addEventListener('click',()=>{state.paused=!state.paused;sync();});
  for (const [event,key,value] of [['pointerenter','hover',true],['pointerleave','hover',false],['focusin','focus',true],['focusout','focus',false]]) region.addEventListener(event,()=>{state[key]=value;sync();});
  document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
  phase=.4;draw();
})();
