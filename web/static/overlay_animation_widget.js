(()=>{
 const key=document.body.dataset.effect,root=document.getElementById('effect-stage'),params=new URLSearchParams(location.search),preview=params.get('preview')==='1',catalog=params.has('catalog'),queue=new EffectQueue({limit:key==='cannon'?30:4,maxAge:key==='cannon'?Infinity:12000});let livePush=false,refreshTimer=0,paused=document.hidden,previewWaiting=false;
 const pixelFxReady=key==='pixel-fx'?new Promise(resolve=>{if(window.PixelFXOverlay)resolve();else window.addEventListener('pixelfx:ready',resolve,{once:true});}):Promise.resolve();
 let epoch=null,cursor=0;
 const sample={user:'TikReader',gift:key==='cannon'?'Regalo de prueba':'Rosa',count:10,title:'¡Lo logramos!',...(key==='cannon'?{avatar_url:new URL('/static/arcade-launcher/demo-avatar.png',location.origin).href}:{})};
 if(preview){
  let sampleSettings={...window.OverlayAnimationDefaults(key),sound:'none'};
  const demo=sample;
  const submit=()=>{if(key==='pixel-fx'&&!window.PixelFXOverlay){if(previewWaiting)return;previewWaiting=true;pixelFxReady.then(()=>{previewWaiting=false;submit();});return;}const captured={...sampleSettings};const run=()=>OverlayAnimationRenderer.render(root,key,captured,demo,true);run.units=demo.count;queue.submit(run);};
  if(catalog){
   document.body.classList.add('catalog-preview');
   if(window.frameElement?.style)window.frameElement.style.transform='none';
   let stopped=false,replayTimer=0,waitingForRuntime=false,waitingForStudio=false;
   const schedule=()=>{if(!stopped)replayTimer=setTimeout(playSample,2200);};
   function playSample(){
    replayTimer=0;
    if(stopped||queue.stats().active)return;
    if(key==='pixel-fx'&&!window.PixelFXOverlay){
     if(!waitingForRuntime){waitingForRuntime=true;pixelFxReady.then(()=>{waitingForRuntime=false;playSample();});}
     return;
    }
    submit();
    const current=queue.current;
    if(current?.done)Promise.resolve(current.done).then(schedule,schedule);
    else schedule();
   }
   function stop(){stopped=true;clearTimeout(replayTimer);replayTimer=0;queue.clear();if(waitingForStudio)window.removeEventListener('tikreader:studio-ready',onStudioReady);}
   function onStudioReady(){waitingForStudio=false;playSample();}
   window.addEventListener('pagehide',stop,{once:true});
   if(window.OverlayStudio)playSample();else{waitingForStudio=true;window.addEventListener('tikreader:studio-ready',onStudioReady,{once:true});}
   return;
  }
  if(key==='cannon'){
   document.body.classList.add('cannon-preview');const tools=document.createElement('aside');tools.className='cannon-queue-controls';
   const count=document.createElement('span'),retry=document.createElement('button'),pause=document.createElement('button'),clear=document.createElement('button');
   retry.type=pause.type=clear.type='button';retry.textContent='Probar animación';retry.onclick=submit;
   pause.textContent='Pausar fila';clear.textContent='Vaciar pendientes';tools.append(count,retry,pause,clear);document.body.append(tools);
   pause.onclick=()=>{if(queue.paused){queue.resume();pause.textContent='Pausar fila';}else{queue.pause();pause.textContent='Continuar fila';}const scene=root.querySelector('.effect-cannon');if(scene)scene.dataset.queuePaused=String(queue.paused);};
   clear.onclick=()=>{queue.clearPending();const scene=root.querySelector('.effect-cannon');if(scene)scene.dataset.discardPending='true';};
   setInterval(()=>{const s=queue.stats();count.textContent=`${s.paused?'Fila pausada':s.active?'En curso':'Lista'} · ${queue.items.reduce((n,item)=>n+(item.run.units||1),0)+Number(root.querySelector('.arcade-launcher')?.dataset.pending||0)} fotos en fila${s.skipped?' · '+s.skipped+' omitidos por límite':''}`;},200);
  }else if(key==='pixel-fx'){
   const tools=document.createElement('aside'),retry=document.createElement('button');tools.className='pixelfx-preview-controls';tools.setAttribute('aria-label','Controles de vista previa');
   retry.type='button';retry.textContent='Probar efecto';retry.onclick=()=>{const previous=queue.current;queue.clearPending();submit();previous?.finish?.();};tools.append(retry);document.body.append(tools);
  }else setInterval(()=>{if(!queue.stats().active)submit();},250);
  window.addEventListener('message',e=>{
   if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='animation-preview')return;
   sampleSettings={...sampleSettings,...e.data.settings};
   if(key==='cannon'){if(e.data.command==='enqueue')submit();}
   else{const previous=queue.current;queue.clearPending();submit();previous?.finish?.();}
  });
  if(window.OverlayStudio)submit();else window.addEventListener('tikreader:studio-ready',submit,{once:true});return;
 }
 async function refresh(){if(paused)return;if(key==='pixel-fx')await pixelFxReady;if(paused)return;try{
  const r=await fetch('/broadcast/animations/'+key,{cache:'no-store',signal:AbortSignal.timeout(4000)});if(!r.ok)throw Error();const d=await r.json();
  if(epoch!==d.epoch){queue.clear();epoch=d.epoch;cursor=d.serial;}
  if(d.muted){queue.clear();if(key==='cannon')root.replaceChildren();}else for(const e of d.events)if(e.id>cursor){
   if(key==='hearts'){
    if(queue.current?.extend?.())continue;
    // Keep only the latest like burst while the previous scene fades out.
    queue.clearPending();
   }
   queue.submit(()=>OverlayAnimationRenderer.render(root,key,e.settings,e.record));
  }
  cursor=d.serial;
 }catch(_){if(key!=='cannon')queue.clear();}finally{clearTimeout(refreshTimer);if(!paused)refreshTimer=setTimeout(refresh,livePush?5000:800);}}
 function setPaused(value){paused=!!value;clearTimeout(refreshTimer);if(paused)queue.clear();else refreshTimer=setTimeout(refresh,0);}
 window.addEventListener('visibilitychange',()=>setPaused(document.hidden));window.addEventListener('pagehide',()=>setPaused(true),{once:true});
 window.addEventListener('tikreader:runtime-ready',event=>{livePush=true;event.detail?.onData?.(()=>{clearTimeout(refreshTimer);if(!paused)refreshTimer=setTimeout(refresh,0);});event.detail?.lifecycle?.onPause?.(setPaused);});
 if(window.OverlayStudio)refresh();else window.addEventListener('tikreader:studio-ready',refresh,{once:true});
})();
