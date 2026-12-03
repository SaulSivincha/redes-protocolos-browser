(() => {
  const output = document.querySelector('#console-output');
  const raw = document.querySelector('#result');
  const state = document.querySelector('#console-state');
  const session = [];
  let busy = false;
  function show(command, result, kind='success') {
    output.querySelector('.console-empty')?.remove();
    const entry=document.createElement('div');entry.className='console-entry';
    const line=document.createElement('div');line.className='console-command';line.textContent=command;
    const time=document.createElement('time');time.className='console-time';time.textContent=new Date().toLocaleTimeString('es-PE',{hour12:false});line.append(time);
    const value=document.createElement('pre');value.className='console-result '+kind;
    value.textContent=typeof result==='string'?result:JSON.stringify(result,null,2);
    entry.append(line,value);output.append(entry);output.scrollTop=output.scrollHeight;
    session.push({date:new Date().toISOString(),command,result,kind});
    raw.textContent=JSON.stringify(result,null,2);
    console.info('[Laboratorio]',command,result);
  }
  const fail=error=>error instanceof Error?error.message:String(error);
  const token=()=>crypto.randomUUID();
  async function http() {
    const nonce=token();const url=new URL('/api/echo',location.origin);url.searchParams.set('nonce',nonce);
    const start=performance.now();const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw new Error('HTTP '+response.status+': revisa el servidor local.');
    const data=await response.json();if(data.nonce!==nonce)throw new Error('La respuesta no corresponde a esta solicitud.');
    const timing=performance.getEntriesByName(url.href).at(-1);
    return {status:response.status,protocolo:timing?.nextHopProtocol || 'Consultar captura',versionServidor:data.httpVersion,direccion:data.remoteAddress,tiempoMs:Math.round((performance.now()-start)*100)/100,nonce};
  }
  window.runWebSocket=(url,message)=>new Promise((resolve,reject)=>{
    const socket=new WebSocket(url);
    const timer=setTimeout(()=>{socket.close();reject(new Error('WebSocket: el servidor no respondió en 8 segundos.'));},8000);
    socket.onopen=()=>socket.send(message);
    socket.onmessage=event=>{clearTimeout(timer);socket.close();if(event.data!==message){reject(new Error('El eco WebSocket no coincide.'));return;}const result={sent:message,received:event.data};show('await lab.websocket()', {estado:'Mensaje recibido',...result});resolve(result);};
    socket.onerror=()=>{clearTimeout(timer);reject(new Error('WebSocket: no se pudo conectar al servidor eco.'));};
  });
  window.runRtc=async (options={})=>{
    const config=options.config || {iceServers:[]};
    const a=new RTCPeerConnection(config),b=new RTCPeerConnection(config);
    const pendingA=[],pendingB=[],errors=[];
    a.onicecandidate=event=>{if(event.candidate)pendingB.push(event.candidate);};
    b.onicecandidate=event=>{if(event.candidate)pendingA.push(event.candidate);};
    const canvas=document.querySelector('#media'),ctx=canvas.getContext('2d');
    const css=getComputedStyle(document.documentElement);const paper=css.getPropertyValue('--color-paper').trim(),ink=css.getPropertyValue('--color-ink').trim(),accent=css.getPropertyValue('--color-accent').trim();
    let frame=0;const animation=setInterval(()=>{ctx.fillStyle=paper;ctx.fillRect(0,0,320,180);ctx.fillStyle=accent;ctx.fillRect((frame*7)%320,0,12,180);ctx.fillStyle=ink;ctx.font='22px sans-serif';ctx.fillText('Redes '+(++frame),40,90);},100);
    const stream=canvas.captureStream(10);for(const track of stream.getTracks())a.addTrack(track,stream);
    const data=a.createDataChannel('prueba-redes');let sent,received,timer,exchange;
    const delivered=new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(new Error('WebRTC: no se estableció comunicación en 15 segundos.')),15000);
      b.ondatachannel=event=>{event.channel.onmessage=message=>{received=message.data;clearTimeout(timer);resolve();};};
      data.onopen=()=>{sent='redes-'+token();data.send(sent);};
    });
    // Evita rechazos sin manejar si la negociación falla antes de esperar la entrega.
    delivered.catch(()=>{});
    try {
      await a.setLocalDescription(await a.createOffer());await b.setRemoteDescription(a.localDescription);
      await b.setLocalDescription(await b.createAnswer());await a.setRemoteDescription(b.localDescription);
      exchange=setInterval(()=>{
        for(const candidate of pendingA.splice(0))a.addIceCandidate(candidate).catch(error=>errors.push(fail(error)));
        for(const candidate of pendingB.splice(0))b.addIceCandidate(candidate).catch(error=>errors.push(fail(error)));
      },50);
      await delivered;await new Promise(resolve=>setTimeout(resolve,options.duration || 5000));
      const statsA=Array.from((await a.getStats()).values()),statsB=Array.from((await b.getStats()).values());
      const result={sent,received,errors,connectionState:a.connectionState,sctpState:a.sctp?.state,dtlsState:a.sctp?.transport.state,localSdp:a.localDescription.sdp,remoteSdp:b.localDescription.sdp,statsA,statsB};
      const transport=statsA.find(stat=>stat.type==='transport');
      show('await lab.webrtc()', {conexion:result.connectionState,canalSCTP:result.sctpState,DTLS:result.dtlsState,cifradoSRTP:transport?.srtpCipher,mensajeEntregado:sent===received});
      return result;
    } finally {clearTimeout(timer);clearInterval(exchange);clearInterval(animation);stream.getTracks().forEach(track=>track.stop());a.close();b.close();}
  };
  const lab={
    http:async()=>{const result=await http();show('await lab.http()',result);return result;},
    websocket:()=>window.runWebSocket(location.origin.replace(/^http/,'ws')+'/', 'ws-'+token()),
    webrtc:()=>window.runRtc(),
    entorno:()=>{const result={navegador:navigator.userAgent,origen:location.origin,contextoSeguro:isSecureContext};show('lab.entorno()',result,'info');return result;},
  };
  window.lab=lab;
})();
