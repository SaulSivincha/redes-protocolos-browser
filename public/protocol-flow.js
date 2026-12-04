/* Reproductor GSAP común. La timeline es ilustrativa; el veredicto sólo viene del ejecutor. */
(() => {
  const $ = id => document.getElementById(id);
  if (!$('protocol-flow')) return;
  const stories = window.labStories;
  if (!stories || !window.gsap || !window.MotionPathPlugin || !window.DrawSVGPlugin) {
    $('flow-execution').textContent = 'No se pudo cargar el reproductor local. La consola y Wireshark siguen disponibles.';
    return;
  }
  gsap.registerPlugin(MotionPathPlugin, DrawSVGPlugin);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = $('protocol-flow'), select = $('flow-protocol');
  const ns = 'http://www.w3.org/2000/svg';
  const node = (name, attrs = {}, text) => {
    const item = document.createElementNS(ns, name);
    Object.entries(attrs).forEach(([key, value]) => item.setAttribute(key, String(value)));
    if (text !== undefined) item.textContent = text;
    return item;
  };
  let id = 'http', timeline, frames = [], participants = [], history = [], index = -1;
  let mode = 'preview', lastJob, visible = true, wantsPlay = false;
  let story, startStates = [], endStates = [];
  const timeLabel=value=>Math.floor(value/60)+':'+String(Math.floor(value%60)).padStart(2,'0');
  const status = text => { $('flow-playback-status').textContent = text; };
  const valid = value => Object.hasOwn(stories, value);
  const routePoint = (x, other) => x + (other > x ? 65 : -65);
  function permitted() { return visible && !document.hidden && !$('animation-view').hidden; }
  function sync() {
    if (!timeline) return;
    if (wantsPlay && permitted() && !reduced.matches) timeline.play(); else timeline.pause();
    render();
  }
  function makeDevice(actor, x, index) {
    const group = node('g', {class:'flow-device', transform:`translate(${x} 100)`});
    const disc = node('circle', {r:56, class:'flow-device-disc'});
    const outline = actor.type === 'server' ? 'M-25-36H25V36H-25ZM-15-12H15M-15 12H15' : actor.type === 'stack' ? 'M-35-14 0-31 35-14 0 3ZM-35 0 0 17 35 0M-35 14 0 31 35 14' : 'M-36-25H36V21H-36ZM-15 37H15M0 21V37';
    const halo = node('circle', {r:65,class:'flow-receive-halo'});
    group.append(halo, disc, node('path', {d:outline,class:'flow-device-outline'}));
    group.append(node('text',{x:0,y:-78,'text-anchor':'middle',class:'flow-device-index','aria-hidden':'true'},String(index+1)));
    if (actor.type === 'server') for (const y of [-24,0,24]) group.append(node('circle',{cx:-14,cy:y,r:2.5,class:'flow-device-indicator'}));
    $('flow-nodes').append(group);
    return {group, halo};
  }
  function makePacket(step, i) {
    const group = node('g', {id: i === 1 ? 'flow-packet' : `flow-packet-${i}`,class:'flow-packet', 'data-tone':step.tone,'data-kind':step.kind || 'message'});
    // Caja invisible de alineación: el mensaje visible es un símbolo con nombre, no un bloque relleno.
    group.append(node('rect',{x:-180,y:-64,width:360,height:340,class:'flow-packet-bounds'}));
    group.append(node('circle',{r:20,class:'flow-message-disc'}));
    const glyph = step.kind === 'media' ? 'M-9-10H9V10H-9ZM-9-5H9M-9 5H9M-3-10V10M3-10V10' : step.kind === 'report' ? 'M-10-12H10V12H-10ZM-5 5V0M0 5V-5M5 5V-8' : step.kind === 'datagram' ? 'M-11-8H11V8H-11ZM-5-8V8' : step.kind === 'protected' ? 'M-9-2H9V11H-9ZM-5-2V-7Q0-14 5-7V-2' : 'M-12-8H12V8H-12ZM-12-8 0 1 12-8';
    group.append(node('path',{d:glyph,class:'flow-message-icon'}));
    group.append(node('text',{y:-31,'text-anchor':'middle',class:'flow-packet-label','data-label':step.label},step.label));
    $('flow-messages').append(group);
    return group;
  }
  function fitPacketLabels() {
    const width=$('flow-scene').getBoundingClientRect().width;
    if (!width) return;
    // Convertir el tamaño rem de la interfaz a unidades SVG para conservar 14 px físicos.
    const target=parseFloat(getComputedStyle($('flow-scene')).fontSize);
    const compact=width<600, size=target*900/width;
    $('flow-scene').setAttribute('viewBox',compact?'0 -16 900 380':'0 -16 900 232');
    $('flow-scene').style.aspectRatio=compact?'900 / 396':'900 / 248';
    $('flow-nodes').querySelectorAll('.flow-device-index').forEach(label=>{label.style.fontSize=size+'px';});
    $('flow-messages').querySelectorAll('text').forEach(label=>{
      label.style.fontSize=size+'px'; label.replaceChildren();
      const text=label.dataset.label;
      const lines=[];
      if (compact) {
        const words=text.split(' ').flatMap(word=>word.length>10?(word.match(new RegExp('.{1,'+Math.ceil(word.length/Math.ceil(word.length/10))+'}','g'))||[word]):[word]);
        for (const word of words) {
          if (lines.length && lines.at(-1).length+1+word.length<=10) lines[lines.length-1]+=' '+word;
          else lines.push(word);
        }
      } else lines.push(text);
      lines.forEach((line,i)=>label.append(node('tspan',{x:0,y:compact?54+i*(size+4):-31},line)));
    });
  }
  function build(value) {
    timeline?.kill();
    id = value; story = stories[id]; index = -1; wantsPlay = false; frames = []; history = []; participants = [];
    delete root.dataset.renderKey;
    root.dataset.protocol = id; root.dataset.engine = 'gsap'; select.value = id;
    for (const name of ['flow-links','flow-nodes','flow-routes','flow-messages','flow-actors','flow-steps','flow-sequence']) $(name).replaceChildren();
    $('flow-transport-stack').textContent = story.transport;
    $('flow-scope').textContent = story.scope;
    $('flow-criterion').textContent = 'Criterio real: ' + story.criteria;
    const xs = story.actors.length === 2 ? [150,750] : [120,450,780];
    story.actors.forEach((actor, a) => {
      const heading = document.createElement('div'); heading.className = 'flow-actor'; heading.style.left = xs[a] / 9 + '%';
      const name = document.createElement('strong'); name.textContent = actor.name;
      const number = document.createElement('span'); number.className='flow-actor-index';number.textContent=String(a+1);number.setAttribute('aria-hidden','true');
      const role = document.createElement('span'); role.textContent = actor.role;
      const state = document.createElement('span'); state.className = 'flow-actor-state'; state.textContent = story.initial[a];
      heading.append(number, name, role, state); $('flow-actors').append(heading);
      participants.push({...makeDevice(actor,xs[a],a), state, heading});
    });
    const bases = [];
    for (let a = 0; a < xs.length - 1; a++) {
      const d = `M${xs[a] + 57} 100H${xs[a+1] - 57}`;
      $('flow-links').append(node('path',{d,class:'flow-link-base'}));
      const active = node('path',{d,class:'flow-link-active'}); $('flow-links').append(active); bases.push(active);
    }
    timeline = gsap.timeline({paused:true,defaults:{ease:'power2.out'},onUpdate:render,onComplete:() => {wantsPlay=false;timeline.pause();render();status('Explicación completada. Puedes recorrerla o repetirla.');}});
    let cursor = 0;
    startStates = []; endStates = [];
    story.steps.forEach((step, i) => {
      const duration = step.duration || 5, moving = step.from !== null && step.from !== step.to;
      const arrival = i === 0 ? 0 : cursor + (moving ? 3.05 : Math.min(1.6,duration-.3));
      frames.push({start:cursor,end:cursor+duration,stop:i === 0 ? 0 : i === story.steps.length-1 ? cursor+duration : cursor+duration-.5,arrival,step});
      const previous = i ? endStates[i-1] : story.initial;
      startStates.push(previous.map((text,a) => step.send?.[a] || text)); endStates.push(step.states);
      timeline.addLabel('stage-'+i,cursor);
      timeline.to({elapsed:0},{elapsed:duration,duration,ease:'none'},cursor);
      const control = document.createElement('button'); control.type='button'; control.textContent=step.label;
      control.title=step.title; control.setAttribute('aria-label',step.label+': '+step.title);
      control.addEventListener('click',()=>seek(i)); $('flow-steps').append(control);
      if (i > 0) {
        const row = document.createElement('li');
        const entry = document.createElement('button'); entry.type='button'; entry.textContent=step.label+' · '+(moving ? story.actors[step.from].name+' → '+story.actors[step.to].name : 'Acción local');
        entry.addEventListener('click',()=>seek(i)); row.append(entry); $('flow-sequence').append(row); history.push({row,index:i});
        const packet = makePacket(step,i); frames[i].packet = packet;
        gsap.set(packet,{autoAlpha:0});
        const from = xs[step.from], to = xs[step.to];
        const x0 = moving ? routePoint(from,to) : from-24, x1 = moving ? routePoint(to,from) : from+24;
        const d = moving ? (Math.abs(step.to-step.from)>1 ? `M${x0} 80Q450 15 ${x1} 80` : `M${x0} 100H${x1}`) : `M${x0} 80Q${from} 50 ${x1} 80`;
        const path = node('path',{id:`flow-route-${i}`,d,class:'flow-motion-path'}); $('flow-routes').append(path);
        timeline.fromTo(packet,{autoAlpha:1,motionPath:{path,align:path,alignOrigin:[.5,64/340],start:0,end:0}}, {autoAlpha:1,motionPath:{path,align:path,alignOrigin:[.5,64/340],start:0,end:1},duration:arrival-cursor-.35,ease:'power1.inOut',immediateRender:false},cursor+.35);
        timeline.set(packet,{autoAlpha:0},arrival);
        const halo = participants[step.to].halo;
        gsap.set(halo,{autoAlpha:0,transformOrigin:'50% 50%'});
        timeline.fromTo(halo,{autoAlpha:.8,scale:.94},{autoAlpha:0,scale:1.13,duration:.4,immediateRender:false},arrival);
        if (step.activate) timeline.to(bases,{drawSVG:'100%',duration:.3},arrival);
      }
      cursor += duration;
    });
    gsap.set(bases,{drawSVG:'0% 0%'});
    $('flow-progress').max=String(timeline.duration());
    $('flow-progress').disabled=false;
    root.dataset.execution=mode;
    fitPacketLabels();timeline.time(0);render();
  }
  function render() {
    if (!timeline || !frames.length) return;
    const time=timeline.time();
    const current = frames.findLastIndex(frame => time >= frame.start);
    const frame=frames[Math.max(0,current)], step=frame.step;
    const arrived = time >= frame.arrival;
    for (const [key,value] of Object.entries({step:String(Math.max(0,current)),playing:String(!timeline.paused()),arrived:String(arrived),tone:step.tone})) if (root.dataset[key]!==value) root.dataset[key]=value;
    $('flow-progress').value=String(time);
    $('flow-progress-fill').style.transform='scaleX('+time/timeline.duration()+')';
    const clock=timeLabel(time)+' / '+timeLabel(timeline.duration());
    if ($('flow-time').textContent!==clock) $('flow-time').textContent=clock;
    $('flow-progress').setAttribute('aria-valuetext',step.label+' · '+(arrived?'Etapa completada':'Intercambio en curso'));
    const playLabel=reduced.matches ? 'Avanzar' : !timeline.paused() ? 'Pausar' : time>=timeline.duration() ? 'Repetir' : 'Reproducir';
    if ($('flow-play').textContent!==playLabel) $('flow-play').textContent=playLabel;
    $('flow-play').setAttribute('aria-pressed',String(!timeline.paused()));
    $('flow-previous').disabled=current<=0;
    $('flow-next').disabled=current===frames.length-1;
    // DOM textual sólo cuando cambia de etapa o cambia la llegada; no reconstruir por frame.
    const key=current+':'+arrived;
    if (root.dataset.renderKey!==key) {
      root.dataset.renderKey=key;
      participants.forEach((actor,a) => {
        actor.state.textContent=(arrived?endStates[current]:startStates[current])[a];
        actor.heading.dataset.active=String(a===step.from||a===step.to);
        actor.group.dataset.active=actor.heading.dataset.active;
        actor.heading.dataset.tone=/ESTABLISHED|connected|OPEN|Claves preparadas|Canal TLS preparado|Protección preparada|Relay disponible/.test(actor.state.textContent) ? 'success' : arrived && current>0 ? (step.tone==='pending'?'pending':'success') : step.tone;
      });

      $('flow-message').textContent=step.title;
      $('flow-explanation').textContent=step.detail;
      $('flow-scene-title').textContent=step.label+'. '+step.detail;
      $('flow-direction').hidden=step.from===null;
      $('flow-direction').textContent=step.from===null ? 'Participantes preparados' : step.from===step.to ? story.actors[step.from].name+' · acción local' : story.actors[step.from].name+' → '+story.actors[step.to].name;
      $('flow-event').textContent=current===0 ? 'Inicio de la explicación' : arrived ? (step.from===step.to?'Operación ilustrada completada':step.label+' recibido en la ilustración') : 'Intercambio ilustrativo en curso';
      $('flow-counter').textContent=`Etapa ${current+1} de ${frames.length} · ${time.toFixed(1)} / ${timeline.duration()} s ilustrativos`;
      $('flow-fields').textContent=step.field || 'Mensaje: '+step.label;
      [...$('flow-steps').children].forEach((button,i)=>button.setAttribute('aria-current',i===current?'step':'false'));
      history.forEach(item => { item.row.hidden=time<frames[item.index].arrival; });
      const stages=$('flow-steps'), selectedStage=stages.children[current];
      if (stages.scrollWidth > stages.clientWidth && selectedStage) stages.scrollLeft += selectedStage.getBoundingClientRect().left-stages.getBoundingClientRect().left-8;
    }
    index=current;
  }
  function seek(stage) {
    if (!frames[stage]) return;
    wantsPlay=false;timeline.pause().time(frames[stage].stop);render();
    status(reduced.matches?'Movimiento reducido: etapa completa, sin desplazamiento.':'Etapa seleccionada. Puedes reproducir desde aquí.');
  }
  function choose(value) {
    if (!valid(value) || (mode==='running' && lastJob)) return;
    mode='preview';lastJob=undefined;
    $('flow-mode').textContent='Vista previa';
    $('flow-execution').textContent='Explicación disponible sin capturas. Ejecutar '+stories[value].name+' inicia una prueba real.';
    build(value);
  }
  Object.entries(stories).forEach(([id,story])=>{const option=document.createElement('option');option.value=id;option.textContent=story.name;select.append(option);});
  select.addEventListener('change',()=>{document.dispatchEvent(new CustomEvent('lab:preview',{detail:select.value}));});
  $('flow-play').addEventListener('click',()=>{
    if (reduced.matches) {seek(index>=frames.length-1?0:index+1);return;}
    if (wantsPlay) {wantsPlay=false;status('Animación pausada.');}
    else {if(timeline.time()>=timeline.duration())timeline.time(0);wantsPlay=true;status('Comunicación ilustrativa en reproducción.');}
    sync();
  });
  $('flow-restart').addEventListener('click',()=>seek(0));
  $('flow-previous').addEventListener('click',()=>seek(index-1));
  $('flow-next').addEventListener('click',()=>seek(index+1));
  $('flow-progress').addEventListener('input',event=>{wantsPlay=false;timeline.pause().time(Number(event.target.value));render();status('Posición seleccionada en la ilustración.');});
  const tabs=[$('tab-animation'),$('tab-console'),$('tab-wireshark')];
  function view(tab) {
    tabs.forEach(item=>{const active=item===tab;item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;$(item.getAttribute('aria-controls')).hidden=!active;});
    if (tab!==$('tab-animation')) wantsPlay=false;
    $('clear-console').hidden=tab!==$('tab-console');sync();
  }
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>view(tab));
    tab.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=tabs[event.key==='Home'?0:event.key==='End'?2:(i+(event.key==='ArrowRight'?1:2))%3];view(next);next.focus();});
  });
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();},{threshold:.1}).observe($('flow-scene'));
  document.addEventListener('visibilitychange',sync);
  new ResizeObserver(fitPacketLabels).observe($('flow-scene'));
  reduced.addEventListener('change',()=>{seek(Math.max(0,index));});
  window.addEventListener('pagehide',()=>{timeline?.kill();},{once:true});
  window.protocolFlow={
    select:choose,
    start(value){mode='preview';lastJob=undefined;choose(value);mode='running';seek(0);select.disabled=true;root.dataset.execution=mode;$('flow-mode').textContent='Prueba en ejecución';$('flow-execution').textContent='Preparando la ejecución real…';},
    update(job){
      lastJob=job;root.dataset.execution=job.state;
      $('flow-execution').textContent=job.state==='verified'?`Ejecución real: ${job.protocol} verificado. Tramas ${job.result.validation.frames.join(', ')}.`:job.stage;
      if(job.state!=='running'){mode=job.state;select.disabled=false;$('flow-mode').textContent=job.state==='verified'?'Prueba verificada':'Prueba con incidencias';if(job.state!=='verified'){wantsPlay=false;sync();}}
    },
    fail(message){mode='failed';root.dataset.execution=mode;select.disabled=false;wantsPlay=false;sync();$('flow-mode').textContent='Prueba con incidencias';$('flow-execution').textContent=message;},
    snapshot(){return {id,index,time:timeline.time(),duration:timeline.duration(),paused:timeline.paused(),states:participants.map(actor=>actor.state.textContent),frames:frames.map(({start,stop,arrival,end,step})=>({start,stop,arrival,end,from:step.from,to:step.to,label:step.label,states:step.states})),activeTimelines:gsap.globalTimeline.getChildren(false).filter(item=>item instanceof gsap.core.Timeline).length};},
  };
  build('http');view(new URLSearchParams(location.search).get('vista')==='wireshark'?$('tab-wireshark'):$('tab-animation'));
})();
