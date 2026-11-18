(()=>{
 if(window.LiveToolsUI)return;window.LiveToolsUI=true;
 const $=id=>document.getElementById(id),el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 const notice=el('p');notice.hidden=true;document.body.append(notice);let noticeTimer;new MutationObserver(()=>{clearTimeout(noticeTimer);if(notice.textContent){window.Notifications?.show(notice.textContent);noticeTimer=setTimeout(()=>notice.textContent='',7000);}}).observe(notice,{childList:true});
 async function api(url,data,method){const r=await fetch(url,{method:method||(data?'POST':'GET'),headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(6000)});const d=await r.json();if(!r.ok)throw Error(d.error||'No se pudo consultar el servidor');return d;}
 function button(text,fn){const b=el('button',text);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){notice.textContent=e.message;}finally{b.disabled=false;}};return b;}
 function section(parent,title){const d=el('details');d.className='setting-card';d.append(el('summary',title));parent.append(d);return d;}
 const preflight=document.querySelector('[data-section=preflight]');
 const center=section(preflight,'Centro de estado del LIVE');center.id='live-status-center';const stateText=el('p');stateText.setAttribute('role','status');center.append(stateText,button('Revisión guiada',()=>{guide.open=true;guide.scrollIntoView({block:'nearest'});}));
 const performancePanel=el('section'),performanceRows=el('dl'),performanceState=el('p'),performanceAdvice=el('ul');
 performancePanel.setAttribute('aria-label','Rendimiento del LIVE');
 performanceRows.style.display='grid';performanceRows.style.gridTemplateColumns='minmax(0, 1fr) minmax(0, 2fr)';performanceRows.style.gap='.4rem 1rem';
 const readouts={};
 for(const [key,label] of [['cpu','CPU del equipo'],['memory','RAM del equipo'],['gpu','GPU NVIDIA'],['http','Respuesta local · último minuto'],['errors','Errores · último minuto'],['queue','Efectos de este estudio']]){
  const value=el('dd','Esperando lectura…');value.style.margin='0';readouts[key]=value;performanceRows.append(el('dt',label),value);
 }
 performanceState.setAttribute('role','status');
 performancePanel.append(el('h3','Rendimiento durante el LIVE'),performanceState,performanceRows,performanceAdvice,
  el('p','Se actualiza cada 5 s con este panel visible; GPU cada 30 s si está disponible. La CPU de TikReader es su parte de la capacidad total del equipo. La GPU muestra la mayor carga entre las NVIDIA detectadas. Las respuestas HTTP son locales: no miden el retraso de TikTok, la voz ni la salida de OBS.'));
 center.append(performancePanel);
 const measured=value=>typeof value==='number'&&Number.isFinite(value);
 const percent=value=>measured(value)?`${value.toFixed(1)} %`:'No disponible';
 function showPerformance(data,roundtrip){
  const m=data.metrics||{},r=m.resources||{},h=m.http_recent||{},gpu=r.gpu||{};
  const warnings=[],tips=[];
  readouts.cpu.textContent=`${percent(r.cpu_percent)} · TikReader: ${percent(r.process_cpu_percent)}`;
  readouts.memory.textContent=percent(r.memory_percent);
  readouts.gpu.textContent=gpu.available?percent(gpu.percent):gpu.status==='sampling'?'Obteniendo lectura…':'No disponible';
  const milliseconds=value=>measured(value)?`${Math.round(value)} ms`:'sin datos';
  readouts.http.textContent=`Media: ${milliseconds(h.average_ms)} · Máxima: ${milliseconds(h.max_ms)} · Consulta de salud: ${milliseconds(roundtrip)}`;
  readouts.errors.textContent=`${h.errors_5xx??0} errores del servidor (5xx) · ${h.slow_requests??0} solicitudes de 1 s o más · ${h.requests??0} completadas`;
  const queues=window.TikReaderEffects?.stats(),visual=queues?.visual?.pending,audio=queues?.audio?.pending;
  readouts.queue.textContent=measured(visual)&&measured(audio)?`${visual} visuales pendientes · ${audio} sonidos pendientes`:'Sin lectura de colas';
  if(r.cpu_percent>=85){warnings.push('CPU alta');tips.push('Cierra aplicaciones que no uses y reduce efectos o fuentes activas en el programa de streaming.');}
  if(r.memory_percent>=85){warnings.push('RAM alta');tips.push('Cierra pestañas y aplicaciones que no necesites para liberar memoria.');}
  if(gpu.available&&gpu.percent>=90){warnings.push('GPU alta');tips.push('Reduce la resolución o los FPS del programa de streaming y simplifica videos y efectos.');}
  if(h.slow_requests>0||h.average_ms>=500||roundtrip>=1000){warnings.push('Respuestas lentas');tips.push('Reduce reglas y efectos simultáneos; si usas acceso por LAN, revisa también la conexión con este equipo.');}
  if(h.errors_5xx>0){warnings.push('Errores del servidor');tips.push('Revisa los registros locales de TikReader y qué acción falló antes de repetirla.');}
  if(visual>=5||audio>=5){warnings.push('Efectos acumulados');tips.push('Aumenta los intervalos entre reglas o usa Reemplazar u Omitir en Control de saturación.');}
  const missing=!measured(r.cpu_percent)||!measured(r.memory_percent)||!gpu.available;
  performanceState.textContent=warnings.length?`Atención: ${warnings.join(' · ')}.`:missing?'Sin alertas en las métricas disponibles; algunas lecturas aún no están disponibles.':'Sin alertas en las métricas disponibles.';
  performanceAdvice.replaceChildren(...tips.map(t=>el('li',t)));
  if(!gpu.available)performanceAdvice.append(el('li','Si necesitas comprobar la GPU ahora, abre Rendimiento en el Administrador de tareas. La ausencia de esta lectura no indica un fallo del LIVE.'));
 }
 let snapshot=null,inflight=false;
 async function state(){
  if(!center.open||preflight.hidden||document.hidden||inflight)return;
  inflight=true;
  try{
   const started=performance.now();
   const [live,health]=await Promise.allSettled([api('/live-tools/state'),api('/health').then(data=>({data,roundtrip:performance.now()-started}))]);
   if(live.status==='fulfilled'){
    snapshot=live.value;const d=snapshot;
    const times=Object.values(d.diagnostics).filter(x=>typeof x==='number');const age=times.length?Math.max(0,Math.floor(Date.now()/1000-Math.max(...times))):null;
    stateText.textContent=`${d.connected?'LIVE conectado':d.connecting?'Conectando':'Sin LIVE: conecta una cuenta en transmisión'} · ${$('tts-state').textContent} · ${d.audit.active} reglas activas · ${d.audit.pending} pasos pendientes · ${age===null?'Sin eventos recibidos':`Último dato recibido hace ${age}s (no es una medición de latencia de TikTok)`}${d.audit.muted?' · Emisión silenciada: revisa y pulsa Reanudar voz y efectos':''}${d.audit.issues.length?' · Hay archivos ausentes: revisa reglas':''}`;
   }else stateText.textContent='Servidor sin respuesta. Revisa que TikReader siga abierto; no se confirma recepción en vivo.';
   if(health.status==='fulfilled')showPerformance(health.value.data,health.value.roundtrip);
   else{
    performanceState.textContent='No se pudo actualizar el rendimiento. Revisa que TikReader siga abierto.';
    for(const value of Object.values(readouts))value.textContent='Sin lectura actual';
    performanceAdvice.replaceChildren();
   }
  }finally{inflight=false;}
 }
 center.addEventListener('toggle',()=>{if(center.open)state();});setInterval(state,5000);
 const guide=section(document.querySelector('[data-section=preflight]'),'Prueba guiada del LIVE'),guideResult=el('div');
 function showGuide(d){guideResult.replaceChildren();if(!d.test){guideResult.textContent='Inicia una prueba durante un LIVE real.';return;}const t=d.test;guideResult.append(el('p',`Inicio: ${new Date(t.started*1000).toLocaleString((window.I18n?.locale || 'es-419'),{hour12:true})} · ${t.same_session?'Misma sesión':'Cambió la sesión: inicia otra prueba'}`));for(const [key,label] of [['comments','Comentarios nuevos'],['like_events','Eventos de likes'],['gifts','Unidades de regalos']])guideResult.append(el('p',`${label}: ${t.observed?.[key]?'observados desde el inicio':'pendiente, no demuestra un fallo'}`));for(const [key,label] of [['audio','Audio escuchado'],['likes_match','Likes comparados con TikTok'],['viewers_match','Espectadores comparados con TikTok'],['reconnect','Reconexión comprobada']]){const row=el('div');row.append(el('p',`${label}: ${t.manual[key]===undefined?'sin verificar':t.manual[key].passed?'confirmado por ti':'falló según tu comprobación'}`),button('Confirmar '+label,async()=>showGuide(await api('/live-tools/guided',{action:'mark',check:key,passed:true}))),button('Registrar fallo: '+label,async()=>showGuide(await api('/live-tools/guided',{action:'mark',check:key,passed:false}))));guideResult.append(row);}}
 guide.append(el('p','No genera eventos, compra regalos ni desconecta el LIVE. Pide un comentario y un like; espera regalos solo si llegan naturalmente. Comprueba el sonido y los contadores por tu cuenta. No incluye el programa de streaming.'),button('Iniciar prueba guiada',async()=>showGuide(await api('/live-tools/guided',{action:'start'}))),button('Actualizar comprobaciones',async()=>showGuide(await api('/live-tools/guided'))),button('Guardar resultado de prueba',async()=>{showGuide(await api('/live-tools/guided',{action:'save'}));notice.textContent='Última prueba guardada en este equipo.';}),guideResult);
 const interactive=document.querySelector('[data-section=interactive]'),templates=section(interactive,'Plantillas de reglas');
 templates.append(el('p','Se añaden desactivadas. Revisa filtros y límites antes de activarlas.'));
 api('/live-tools/templates').then(d=>{for(const t of d.templates)templates.append(button(t.name,async()=>{await api('/live-tools/templates/'+t.id,{});window.dispatchEvent(new Event('tikreader:rules-changed'));notice.textContent=t.description+' Plantilla añadida desactivada.';}));}).catch(e=>notice.textContent=e.message);
 const saturation=section(interactive,'Control de saturación'),mode=el('select');mode.setAttribute('aria-label','Política de efectos');for(const [v,t] of [['enqueue','Encolar'],['replace','Reemplazar el efecto actual'],['skip','Omitir nuevos mientras hay uno activo']]){const o=el('option',t);o.value=v;mode.append(o);}const qstate=el('p');
 saturation.append(el('p','Una cola visual y una de sonido, hasta 10 pendientes cada una y 30 segundos de espera. Los sonidos de reglas pausan la lectura. Los videos son silenciosos. Cambiar el modo vacía las colas; no cancela acciones externas ya enviadas.'),mode,button('Aplicar política',async()=>{const d=await api('/live-tools/effects',{mode:mode.value});window.TikReaderEffects?.setMode(d.mode);notice.textContent='Política aplicada.';}),button('Vaciar efectos de este estudio',()=>window.TikReaderEffects?.clear()),qstate);
 api('/live-tools/effects').then(d=>{mode.value=d.mode;window.TikReaderEffects?.setMode(d.mode);}).catch(e=>notice.textContent=e.message);
 setInterval(()=>{const s=window.TikReaderEffects?.stats();if(s)qstate.textContent=`Visuales: ${s.visual.pending} pendientes · Sonidos: ${s.audio.pending} pendientes · Omitidos: ${s.visual.skipped+s.audio.skipped}`;},2000);
 const assets=section(interactive,'Gestor de archivos'),assetList=el('div');
 async function refreshAssets(){const d=await api('/live-tools/assets');assetList.replaceChildren(el('p',`${d.files.length} archivos · ${(d.files.reduce((n,x)=>n+x.bytes,0)/1048576).toFixed(2)} MB`));for(const f of d.files){const row=el('article');row.className='setting-card';const label=el('input');label.value=f.label;label.maxLength=80;label.setAttribute('aria-label','Nombre del archivo '+f.name);const player=el(f.type==='mp4'?'video':'audio');player.controls=true;player.preload='none';player.style.maxWidth='100%';player.src=(f.type==='mp4'?'/broadcast/video/':'/interactivity/media/')+encodeURIComponent(f.name);row.append(label,el('p',`${f.type.toUpperCase()} · ${(f.bytes/1048576).toFixed(2)} MB · ${f.used_by?'Usado en '+f.used_by+' pasos':'Sin usar en reglas'}`),el('code',f.name),player,button('Guardar nombre',async()=>{await api('/live-tools/assets',{name:f.name,label:label.value});notice.textContent='Nombre guardado; el identificador del archivo no cambia.';}),button('Eliminar archivo',async()=>{if(!(window.I18n?.confirm ?? confirm)('¿Eliminar permanentemente este archivo?'))return;await api('/live-tools/assets',{name:f.name,confirmation:'ELIMINAR'},'DELETE');await refreshAssets();}));assetList.append(row);}}
 assets.append(button('Actualizar archivos',refreshAssets),el('p','Los nombres son etiquetas locales: las reglas siguen usando el identificador. Los archivos utilizados están protegidos contra eliminación. La reproducción manual no sigue la cola automática.'),assetList);
 const shortcuts=section(document.querySelector('[data-pane=workspace]'),'Atajos configurables');let bindings={pause:'P',next:'N',mute:'M',rule:'R'},ruleId='';
 try{const saved=JSON.parse(localStorage.getItem('tikreader.shortcuts')||'null');if(saved){bindings={...bindings,...saved.bindings};ruleId=saved.ruleId||'';}}catch(_){}
 const fields={};for(const [key,text] of [['pause','Pausar o continuar voz'],['next','Saltar lectura'],['mute','Silenciar emisión'],['rule','Ejecutar regla seleccionada']]){const label=el('label',text+' · Alt+Shift+');const input=el('input');input.maxLength=1;input.value=bindings[key];fields[key]=input;label.append(input);shortcuts.append(label);}const ruleSelect=el('select');ruleSelect.setAttribute('aria-label','Regla para atajo');
 shortcuts.append(el('p','Funcionan solo mientras esta página tiene el foco y no estás escribiendo. Los atajos de reglas piden confirmación. No son atajos globales de Windows.'),ruleSelect,button('Actualizar lista de reglas',async()=>{const d=await api('/interactivity');ruleSelect.replaceChildren();const empty=el('option','Sin regla');empty.value='';ruleSelect.append(empty);for(const r of d.rules){const o=el('option',r.name);o.value=r.id;ruleSelect.append(o);}ruleSelect.value=ruleId;}),button('Guardar atajos',()=>{const next=Object.fromEntries(Object.entries(fields).map(([k,n])=>[k,n.value.trim().toUpperCase()]));if(Object.values(next).some(x=>!/^[A-Z]$/.test(x))||new Set(Object.values(next)).size!==4)throw Error('Usa cuatro letras diferentes de A a Z');bindings=next;ruleId=ruleSelect.value;localStorage.setItem('tikreader.shortcuts',JSON.stringify({bindings,ruleId}));notice.textContent='Atajos guardados en este navegador.';}));
 window.addEventListener('tikreader:profile',()=>{try{const saved=JSON.parse(localStorage.getItem('tikreader.shortcuts')||'null');if(saved){bindings={...bindings,...saved.bindings};ruleId=saved.ruleId||'';for(const [k,n] of Object.entries(fields))n.value=bindings[k];}}catch(_){}api('/live-tools/effects').then(d=>{mode.value=d.mode;window.TikReaderEffects?.setMode(d.mode);}).catch(()=>{});});
 document.addEventListener('keydown',async e=>{if(!e.altKey||!e.shiftKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable=true]'))return;const action=Object.keys(bindings).find(k=>bindings[k]===e.key.toUpperCase());if(!action)return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(action==='pause')$('tts-pause').click();if(action==='next')$('tts-skip').click();if(action==='mute')window.ProductionUI?.pause();if(action==='rule'){if(!ruleId){notice.textContent='Selecciona una regla para el atajo.';return;}if((window.I18n?.confirm ?? confirm)('¿Ejecutar la regla seleccionada? Puede activar acciones externas autorizadas.'))try{const d=await api('/operator/trigger',{id:ruleId,confirmation:'EJECUTAR'});notice.textContent=d.notice;}catch(err){notice.textContent=err.message;}}},true);
})();
