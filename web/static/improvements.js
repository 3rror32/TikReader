(()=>{
 const $=id=>document.getElementById(id), el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 $('stat-likes').textContent='0';$('stat-viewers').textContent='0';
 function button(text,fn){const b=el('button',text);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}};return b;}
 async function api(url,options={}){const r=await fetch(url,{...options,signal:AbortSignal.timeout(30000)}),data=await r.json();if(!r.ok)throw Error(data.error||'Error al procesar la solicitud');return data;}
 const box=el('article');box.className='setting-card';box.append(el('h3','Recuperación y espacio del historial'));
 const status=el('p');status.setAttribute('role','status');
 const file=el('input');file.type='file';file.accept='.sqlite3,.db';file.setAttribute('aria-label','Respaldo para recuperar');
 const confirmation=el('input');confirmation.placeholder='Escribe RESTAURAR';confirmation.setAttribute('aria-label','Confirmar restauración');
 let validatedFile=null;
 file.onchange=()=>{validatedFile=null;confirmation.value='';};
 async function restore(confirm=false){if(!file.files[0])throw Error('Selecciona un respaldo.');if(confirm&&(confirmation.value!=='RESTAURAR'||validatedFile!==file.files[0]))throw Error('Valida el archivo y escribe RESTAURAR primero.');const form=new FormData();form.append('backup',file.files[0]);if(confirm)form.append('confirmation','RESTAURAR');const data=await api('/history/restore',{method:'POST',body:form});if(data.preview){validatedFile=file.files[0];status.textContent=`Respaldo válido: ${data.sessions} sesiones y ${data.events} eventos. Puedes confirmar la recuperación.`;}else{status.textContent=`Registros recuperados: ${data.imported}. Respaldo previo: ${data.backup}`;confirmation.value='';validatedFile=null;$('history-refresh').click();}}
 box.append(el('p','Para recuperar también puntos, ajustes y medios, cierra TikReader y ejecuta Respaldar o recuperar datos.cmd. Exporta antes tus perfiles desde Ajustes para conservar la configuración del navegador. Consulta RECUPERACION.md.'),el('p','Combina registros faltantes sin sobrescribir datos existentes ni la sesión actual. No importa configuraciones. Se crea un respaldo de seguridad antes de recuperar. Máximo 25 MB.'),file,button('Validar respaldo',()=>restore()),confirmation,button('Recuperar registros faltantes',()=>restore(true)));
 const days=el('select');days.setAttribute('aria-label','Días de historial que conservar');for(const d of [7,30,90,365]){const o=el('option',`${d} días`);o.value=d;days.append(o);}days.value='90';
 const clean=el('input');clean.placeholder='Escribe LIMPIAR 90';clean.setAttribute('aria-label','Confirmar limpieza del historial');days.onchange=()=>{clean.value='';clean.placeholder='Escribe LIMPIAR '+days.value;};
 box.append(el('h3','Conservación del historial'),el('p','La limpieza es manual y requiere confirmación. Protege la sesión actual y crea un respaldo antes de eliminar. Los respaldos se conservan y también ocupan espacio.'),days,button('Consultar espacio y vista previa',async()=>{const d=await api('/history/retention?days='+days.value);status.textContent=`${(d.bytes/1048576).toFixed(2)} MB en datos y respaldos. ${d.sessions} sesiones anteriores a ${d.days} días se eliminarían.`;}),clean,button('Aplicar limpieza',async()=>{if(clean.value!=='LIMPIAR '+days.value)throw Error('Escribe la confirmación indicada.');const d=await api('/history/retention',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({days:Number(days.value),confirmation:clean.value})});status.textContent=`${d.sessions} sesiones eliminadas. Respaldo: ${d.backup||'No fue necesario'}`;clean.value='';$('history-refresh').click();}),status);document.querySelector('[data-pane=history]').append(box);
 const audio=el('details');audio.className='setting-card';audio.append(el('summary','Diagnóstico de voz (opcional)'));const audioState=el('p');audioState.setAttribute('role','status');audio.append(audioState,el('p','Si la prueba no se oye, revisa el volumen del sistema, la pestaña y la salida de audio. La aplicación no puede confirmar que tus altavoces estén sonando.'));
 const test=el('button','Probar lectura desde Voz');test.onclick=()=>$('tts-test').click();audio.append(test);document.querySelector('[data-pane=tools]').prepend(audio);
 function checkAudio(){const synth=window.speechSynthesis;const reasons=[];if(!synth)reasons.push('Motor de voz no disponible');if(!$('tts-enabled').checked)reasons.push('Lectura automática apagada');if(Number($('tts-volume').value)===0)reasons.push('Volumen de lectura en cero');if(synth&&!synth.getVoices().length)reasons.push('Sin voces cargadas');if($('tts-restrict').checked)reasons.push('Filtro de audiencia: '+$('tts-audience').selectedOptions[0].textContent);audioState.textContent=[...reasons,$('tts-state').textContent].join(' · ');}
 audio.append(button('Revisar bloqueos de audio',async()=>{checkAudio();const d=Studio.audioDiagnostics();audioState.textContent+=' · Bloqueos: '+(d.holds.join(', ')||'ninguno')+' · Pausada: '+d.paused+' · Silenciada: '+d.muted;}),button('Confirmar que escuché la prueba',async()=>{audioState.textContent='Audio escuchado: confirmado por ti a las '+new Date().toLocaleTimeString((window.I18n?.locale || 'es-419'),{hour12:true});}),button('No escuché la prueba',async()=>{audioState.textContent='Audio no escuchado según tu comprobación. Revisa bloqueos y usa Usar audio en esta pestaña. Comprueba también la salida y el volumen de Windows.';}));
 const diagnostics=document.querySelector('[data-pane=diagnostics]');
 const readiness=el('article');readiness.className='setting-card';readiness.append(el('h3','Preparar transmisión'));const readinessState=el('div');readinessState.className='readiness-grid';const readinessNotice=el('p');readinessNotice.setAttribute('role','status');
 async function preflight(){readinessState.replaceChildren();const [health,live]=await Promise.all([api('/health'),api('/production/preflight')]);const checks=[['Servidor local',health.application==='TikReader'],['Base de datos',health.archive?.integrity==='ok'],['Conexión TikTok',live.tiktok],['Historial',live.archive],['Likes recibidos',live.likes_known],['Espectadores recibidos',live.viewers_known],['Escena Charla',live.scene==='talk'],['Modo emergencia apagado',!live.emergency]];for(const [name,ok] of checks){const row=el('p',`${ok?'✓':'⚠'} ${name}`);row.dataset.state=ok?'ok':'warning';readinessState.append(row);}readinessNotice.textContent=`Modo ${health.mode==='lan'?'LAN':'solo este equipo'} · activo ${Math.floor((health.metrics?.uptime_seconds||0)/60)} min · solicitudes ${health.metrics?.http_requests||0}`;}
 readiness.append(el('p','Comprueba lo esencial antes de iniciar. Los contadores pueden seguir pendientes hasta que TikTok entregue el primer evento.'),readinessState,button('Ejecutar revisión',preflight),button('Activar modo seguro',async()=>{await api('/production/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({emergency:true,scene:'pause'})});readinessNotice.textContent='Modo seguro activado: widgets y automatizaciones públicas quedan en pausa.';await preflight();}),readinessNotice);diagnostics.prepend(readiness);preflight().catch(e=>{readinessNotice.textContent=e.message;});
 for(const card of [...diagnostics.querySelectorAll('.setting-card')]){const details=el('details'),summary=el('summary',card.querySelector('h3')?.textContent||'Detalles técnicos');card.before(details);details.append(summary,card);}
 const performanceDetails=el('details');
 const performancePanel=el('article'),performanceRows=el('dl'),performanceState=el('p'),performanceAdvice=el('ul');
 performancePanel.className='setting-card';
 performancePanel.setAttribute('aria-label','Rendimiento del LIVE');
 performanceRows.style.display='grid';performanceRows.style.gridTemplateColumns='minmax(0, 1fr) minmax(0, 2fr)';performanceRows.style.gap='.4rem 1rem';
 const readouts={};
 for(const [key,label] of [['cpu','CPU del equipo'],['memory','RAM del equipo'],['gpu','GPU NVIDIA'],['http','Respuesta local · último minuto'],['errors','Errores · último minuto']]){
  const value=el('dd','Esperando lectura…');value.style.margin='0';readouts[key]=value;performanceRows.append(el('dt',label),value);
 }
 performanceState.setAttribute('role','status');
 performancePanel.append(el('h3','Rendimiento durante el LIVE'),performanceState,performanceRows,performanceAdvice,
  el('p','Se actualiza cada 5 s con este panel visible; GPU cada 30 s si está disponible. La CPU de TikReader es su parte de la capacidad total del equipo. La GPU muestra la mayor carga entre las NVIDIA detectadas. Las respuestas HTTP son locales: no miden el retraso de TikTok, la voz ni la salida de OBS.'));
 performanceDetails.append(el('summary','Rendimiento durante el LIVE'),performancePanel);
 diagnostics.prepend(performanceDetails);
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
  if(r.cpu_percent>=85){warnings.push('CPU alta');tips.push('Cierra aplicaciones que no uses y reduce efectos o fuentes activas en el programa de streaming.');}
  if(r.memory_percent>=85){warnings.push('RAM alta');tips.push('Cierra pestañas y aplicaciones que no necesites para liberar memoria.');}
  if(gpu.available&&gpu.percent>=90){warnings.push('GPU alta');tips.push('Reduce la resolución o los FPS del programa de streaming y simplifica videos y efectos.');}
  if(h.slow_requests>0||h.average_ms>=500||roundtrip>=1000){warnings.push('Respuestas lentas');tips.push('Reduce reglas y efectos simultáneos; si usas acceso por LAN, revisa también la conexión con este equipo.');}
  if(h.errors_5xx>0){warnings.push('Errores del servidor');tips.push('Revisa los registros locales de TikReader y qué acción falló antes de repetirla.');}
  const missing=!measured(r.cpu_percent)||!measured(r.memory_percent)||!gpu.available;
  performanceState.textContent=warnings.length?`Atención: ${warnings.join(' · ')}.`:missing?'Sin alertas en las métricas disponibles; algunas lecturas aún no están disponibles.':'Sin alertas en las métricas disponibles.';
  performanceAdvice.replaceChildren(...tips.map(t=>el('li',t)));
  if(!gpu.available)performanceAdvice.append(el('li','Si necesitas comprobar la GPU ahora, abre Rendimiento en el Administrador de tareas. La ausencia de esta lectura no indica un fallo del LIVE.'));
 }
 let performanceInflight=false,performanceLastPoll=-Infinity;
 async function pollPerformance(){
  const now=performance.now();
  if(!performanceDetails.open||diagnostics.hidden||document.hidden||!performanceDetails.getClientRects().length||performanceInflight||now-performanceLastPoll<5000)return;
  performanceInflight=true;performanceLastPoll=now;
  try{
   const response=await fetch('/health',{cache:'no-store',signal:AbortSignal.timeout(6000)});
   if(!response.ok)throw Error('Health unavailable');
   const data=await response.json();
   showPerformance(data,performance.now()-now);
  }catch(_){
   performanceState.textContent='No se pudo actualizar el rendimiento. Revisa que TikReader siga abierto.';
   for(const value of Object.values(readouts))value.textContent='Sin lectura actual';
   performanceAdvice.replaceChildren();
  }finally{performanceInflight=false;}
 }
 performanceDetails.addEventListener('toggle',pollPerformance);
 document.addEventListener('visibilitychange',pollPerformance);
 setInterval(pollPerformance,5000);
 // Routine counter diagnostics are recorded by the server in data/logs.
})();
