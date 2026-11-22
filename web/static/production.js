window.ProductionUI=(()=>{
 const $=id=>document.getElementById(id);let current={emergency:false,scene:'talk'},inflight=false,micStream,micAudio,micTimer,lastSpeech=0,translator=null,translationBusy=0,panicLatched=false,micGeneration=0,privacyDirty=false,sceneDirty=false;
 const translations=new Map();let replies=[];
 for(const id of ['privacy-names','privacy-photos','privacy-sensitive'])$(id).addEventListener('change',()=>privacyDirty=true);
 $('scene-select').addEventListener('change',()=>sceneDirty=true);
 try{replies=JSON.parse(localStorage.getItem('tikreader.quickReplies')||'[]');if(!Array.isArray(replies))replies=[];}catch(_){}
 const notice=text=>{if(window.LiveExperience)window.LiveExperience.notify(text);else $('production-notice').textContent=text;};
 async function api(path,data,method){const r=await fetch(path,{method:method||(data?'POST':'GET'),headers:{'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error(`No se pudo completar (${r.status})`);return r.json();}
 function redact(text){return String(text).replace(/https?:\/\/\S+|www\.\S+/gi,'[enlace oculto]').replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g,'[correo oculto]').replace(/(?<!\w)\+?\d[\d ()-]{6,}\d(?!\w)/g,'[número oculto]');}
 function state(data){if(data.revision<current.revision)return;current=data;const muted=data.emergency||panicLatched||data.scene!=='talk';Studio.mute(muted);Studio.hold('sync',false);document.body.classList.toggle('emergency',data.emergency||panicLatched);syncPauseButton();$('emergency-status').textContent=data.scene!=='talk'?'Escena sin lectura automática.':'';if(!sceneDirty)$('scene-select').value=data.scene;for(const [id,key] of [['privacy-names','hide_names'],['privacy-photos','hide_photos'],['privacy-sensitive','redact']])if(!privacyDirty)$(id).checked=data[key];}
 async function save(data){try{const result=await api('/production/state',data);if(data.emergency===false)panicLatched=false;if('scene' in data)sceneDirty=false;if('hide_names' in data)privacyDirty=false;state(result);notice('Cambios aplicados.');}catch(e){notice(e.message);throw e;}}
 let pauseBusy=false;
 function syncPauseButton(){const b=$('emergency-button'),paused=current.emergency||panicLatched,label=paused?'En pausa · Reanudar':'Pausar voz y efectos';b.textContent=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(!!paused));b.setAttribute('aria-busy',String(pauseBusy));b.title=pauseBusy?'Pausando voz y efectos…':paused?'Reanuda voz, overlays y acciones según tus ajustes.':'Pausa la voz y las acciones y oculta los overlays.';b.classList.toggle('is-paused',!!paused);b.classList.toggle('is-busy',pauseBusy);b.disabled=pauseBusy;}
 async function pause(){if(pauseBusy)return;pauseBusy=true;panicLatched=true;Studio.mute(true);document.body.classList.add('emergency');$('emergency-status').textContent=current.scene!=='talk'?'Escena sin lectura automática.':'';syncPauseButton();try{await save({emergency:true});}catch(_){$('emergency-status').textContent='Audio pausado. No se pudo confirmar la ocultación de overlays; revisa el servidor.';}finally{pauseBusy=false;syncPauseButton();}}
 $('emergency-button').onclick=async()=>{if(pauseBusy)return;if(!current.emergency&&!panicLatched)return pause();pauseBusy=true;syncPauseButton();try{await save({emergency:false});}catch(_){$('emergency-status').textContent='No se pudo reanudar. Revisa la conexión con el servidor e inténtalo de nuevo.';}finally{pauseBusy=false;syncPauseButton();}};
 $('scene-save').onclick=()=>save({scene:$('scene-select').value}).catch(()=>{});
 $('privacy-save').onclick=()=>save({hide_names:$('privacy-names').checked,hide_photos:$('privacy-photos').checked,redact:$('privacy-sensitive').checked}).catch(()=>{});
 $('quick-show').onclick=()=>save({announcement:$('quick-text').value}).catch(()=>{});$('quick-clear').onclick=()=>save({announcement:''}).catch(()=>{});
 function drawReplies(){$('quick-list').replaceChildren();replies.forEach((text,i)=>{const row=document.createElement('div');const b=document.createElement('button');b.textContent=text;b.onclick=()=>{$('quick-text').value=text;save({announcement:text}).catch(()=>{});};const del=document.createElement('button');del.textContent='Eliminar';del.onclick=()=>{replies.splice(i,1);persistReplies();};row.append(b,del);$('quick-list').append(row);});}
 function persistReplies(){try{localStorage.setItem('tikreader.quickReplies',JSON.stringify(replies));drawReplies();}catch(_){notice('No se pudieron guardar las respuestas.');}}
 $('quick-save').onclick=()=>{const text=$('quick-text').value.trim();if(text&&!replies.includes(text)){replies.push(text);replies=replies.slice(-20);persistReplies();}};drawReplies();
 const elapsed=n=>{const s=Math.floor(n);return `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;};
 async function markers(data){try{const result=await api('/production/markers',data);$('marker-list').replaceChildren();for(const m of result.markers){const row=document.createElement('article');row.textContent=`${elapsed(m.elapsed)} · ${m.label}`;$('marker-list').append(row);}}catch(e){notice(e.message);}}
 $('marker-add').onclick=()=>markers({label:$('marker-label').value||'Momento marcado'});
 function questionRow(q) {
   const row=document.createElement('article');row.classList.toggle('answered',q.answered);
   const p=document.createElement('p');
   p.textContent=`${q.source==='tiktok'?'Preguntas de TikTok':'Preguntas del chat'} · ${q.text} · ${q.users.length} personas · ${q.count} mensajes`;
   const done=document.createElement('button');done.textContent=q.answered?'Reabrir':'Marcar respondida';
   done.onclick=async()=>{await api('/production/questions',{id:q.id,answered:!q.answered});questions();};
   row.append(p,done);return row;
 }
 async function questions(){try{const data=await api('/production/questions');$('question-list').replaceChildren();for(const q of data.questions)$('question-list').append(questionRow(q));if(!data.questions.length)$('question-list').textContent='Aún no hay preguntas recibidas en esta conexión.';$('prepared-list').replaceChildren();for(const c of data.prepared){const row=document.createElement('article');row.dataset.preparedId=c.id;row.dataset.answered=String(!!c.answered);row.textContent=`${c.answered?"Respondida · ":"Pendiente · "}${c.user}: ${c.comment}`;const b=document.createElement('button');b.textContent='Destacar';b.onclick=()=>api('/studio/state',{highlight:c.id}).catch(e=>notice(e.message));row.append(b);$('prepared-list').append(row);}}catch(e){$('question-list').textContent=e.message;}}
 $('questions-refresh').onclick=questions;
 const copyPair=async(id,label)=>{try{await navigator.clipboard.writeText($(id).textContent);$('pair-status').textContent=`${label} copiada.`;}catch(_){$('pair-status').textContent='No se pudo copiar automáticamente. Selecciona el texto y cópialo.';}};
 $('pair-copy-url').onclick=()=>copyPair('pair-url','Dirección');$('pair-copy-key').onclick=()=>copyPair('pair-key','Clave');
 $('pair-create').onclick=async()=>{try{const result=await api('/production/pair',{});const localHost=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);$('pair-key').textContent=result.token;$('pair-url').textContent=localHost?`http://IP-LOCAL-DE-ESTE-EQUIPO:${result.port}/moderator`:`${location.origin}/moderator`;$('pair-details').hidden=false;$('pair-revoke').disabled=false;const expiry=new Date(result.expires*1000).toLocaleTimeString((window.I18n?.locale || 'es-419'),{hour:'numeric',minute:'2-digit'});$('pair-status').textContent=result.lan_enabled?`Invitación activa hasta ${expiry}.`:`Clave creada, pero el acceso desde otro dispositivo está desactivado. Reinicia TikReader con TIKREADER_LAN=1 para usarla en tu red local.`;}catch(e){$('pair-status').textContent=e.message;}};$('pair-revoke').onclick=async()=>{try{await api('/production/pair',null,'DELETE');$('pair-details').hidden=true;$('pair-key').textContent='';$('pair-url').textContent='';$('pair-revoke').disabled=true;$('pair-status').textContent='Acceso revocado. La clave anterior ya no funciona.';}catch(e){$('pair-status').textContent=e.message;}};
 function stopMic(){micGeneration++;clearInterval(micTimer);micStream?.getTracks().forEach(t=>t.stop());micStream=null;micAudio?.close();micAudio=null;Studio.hold('mic',false);$('mic-level').value=0;$('mic-status').textContent='Micrófono apagado.';}
 $('mic-stop').onclick=stopMic;
 $('mic-start').onclick=async()=>{stopMic();const generation=micGeneration;try{if(!navigator.mediaDevices?.getUserMedia)throw Error('Este navegador no permite acceder al micrófono aquí.');$('mic-start').disabled=true;const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});if(generation!==micGeneration){stream.getTracks().forEach(t=>t.stop());return;}micStream=stream;micAudio=new AudioContext();await micAudio.resume();const source=micAudio.createMediaStreamSource(stream),analyser=micAudio.createAnalyser();analyser.fftSize=1024;source.connect(analyser);const samples=new Float32Array(analyser.fftSize);lastSpeech=0;micTimer=setInterval(()=>{analyser.getFloatTimeDomainData(samples);let sum=0;for(const n of samples)sum+=n*n;const level=Math.sqrt(sum/samples.length);window.CreatorTools?.microphone(level);$('mic-level').value=level;const threshold=Number($('mic-threshold').value)||.04;if(level>=threshold)lastSpeech=Date.now();const speaking=Date.now()-lastSpeech<900;Studio.hold('mic',speaking);$('mic-status').textContent=speaking?'Te escucho · lectura pausada':'Micrófono activo · esperando tu voz';},80);stream.getAudioTracks()[0].addEventListener('ended',stopMic);}catch(e){stopMic();$('mic-status').textContent=`No se pudo activar: ${e.message}`;}finally{$('mic-start').disabled=false;}};
 window.addEventListener('pagehide',stopMic);
 $('translation-enable').onclick=async()=>{const info=$('translation-status');try{if(!window.Translator){info.textContent='Traducción no disponible en este navegador. Necesitas uno con Translator API; el original se conserva.';return;}translator?.destroy();translator=null;translations.clear();const options={sourceLanguage:$('translation-source').value,targetLanguage:'es'};const availability=await Translator.availability(options);if(availability==='unavailable'){info.textContent='Este par de idiomas no está disponible.';return;}info.textContent='Preparando modelo local…';translator=await Translator.create({...options,monitor(m){m.addEventListener('downloadprogress',e=>info.textContent=`Descargando modelo: ${Math.round(e.loaded*100)}%`);}});info.textContent='Traducción al español lista. Usa Traducir en los comentarios.';}catch(e){info.textContent=`No se pudo preparar la traducción: ${e.message}`;}};
 async function translate(data){const key=`${data.session}:${data.id}`;if(translations.has(key))return translations.get(key);if(!translator)throw Error('Primero prepara un motor de traducción compatible.');if(translationBusy>=5)throw Error('Cola de traducción llena.');translationBusy++;try{const text=await translator.translate(data.comment);if(window.Studio?.isDeleted?.(data))throw Error('Comentario eliminado por moderación.');translations.set(key,text);if(translations.size>200)translations.delete(translations.keys().next().value);return text;}finally{translationBusy--;}}
 const translationTest=document.createElement('button');translationTest.textContent='Probar traducción';const testResult=document.createElement('p');testResult.id='translation-test-result';$('translation-status').after(translationTest,testResult);translationTest.onclick=async()=>{try{if(!translator)throw Error('Prepara primero el motor.');testResult.textContent='Traduciendo prueba…';testResult.textContent=`Prueba (sin añadir al chat): Hello everyone → ${await translator.translate('Hello everyone')}`;}catch(e){testResult.textContent=e.message;}};
 function displayTranslation(card,text){let p=card.querySelector('.translation-note');if(!p){p=document.createElement('p');p.className='translation-note';card.querySelector('.comment-body').append(p);}p.textContent=`ES · ${text}`;}
 function decorate(card,data){const bar=card.querySelector('.comment-actions');const marker=document.createElement('button');marker.type='button';marker.textContent='Marcar momento';marker.setAttribute('data-live-label','true');marker.onclick=()=>markers({label:`${data.user}: ${data.comment}`.slice(0,200),comment_id:data.id});const translation=document.createElement('button');translation.type='button';translation.textContent='Traducir';translation.setAttribute('data-live-label','true');translation.onclick=async()=>{try{const text=await translate(data);if(window.Studio?.isDeleted?.(data))return;displayTranslation(card,text);const read=document.createElement('button');read.textContent='Leer traducción';read.onclick=()=>Studio.speakManual(text,data);const old=card.querySelector('[data-read-translation]');old?.remove();read.dataset.readTranslation='true';bar.append(read);}catch(e){if(!window.Studio?.isDeleted?.(data))displayTranslation(card,e.message);}};bar.append(marker,translation);const cached=translations.get(`${data.session}:${data.id}`);if(cached)displayTranslation(card,cached);}
 function displayName(name){return current.hide_names?'Participante':String(name||'').replace(/^@/,'');}
 function readComment(data,read){const speak=text=>{if(window.Studio?.isDeleted?.(data))return;const prefix=displayName(data.user);read(data.readName?`${prefix} dice: ${text}`:text);};if($('translation-read').checked&&translator){translate(data).then(speak).catch(()=>{$('translation-status').textContent='No se pudo traducir un comentario; se leerá el original.';speak(data.comment);});}else speak(data.comment);}
 $('preflight-run').onclick=async()=>{const box=$('preflight-results');box.textContent='Comprobando…';try{const result=await api('/system/readiness');const checks=result.checks.map(item=>[item.title,item.status,item.detail]);checks.push(['Motor de voz del navegador',window.speechSynthesis?'ok':'warn',window.speechSynthesis?'Disponible':'No disponible en este navegador'],['Volumen de lectura',Number($('tts-volume').value)>0?'ok':'warn',Number($('tts-volume').value)>0?'Mayor a cero':'Sube el volumen antes de probar']);for(const name of ['chat','gifts','stats','goals','ranking','highlight']){const r=await fetch(`/widget/${name}`,{signal:AbortSignal.timeout(5000)});checks.push([`Fuente de streaming: ${name}`,r.ok?'ok':'fail',r.ok?'Disponible':`Respondió ${r.status}`]);}box.replaceChildren();for(const [label,status,detail] of checks){const p=document.createElement('p');p.dataset.status=status;p.textContent=`${status==='ok'?'OK':status==='warn'?'Aviso':'Bloqueo'} · ${label} · ${detail}`;box.append(p);}}catch(e){box.textContent=e.message;}};
 $('preflight-voice').onclick=()=>$('tts-test').click();$('preflight-alert').onclick=async()=>{const box=$('preflight-results');box.textContent='Enviando prueba a la fuente de alertas…';try{if(!window.AlertStudio?.testSource)throw Error('El estudio de alertas todavía no está listo.');await window.AlertStudio.testSource();box.textContent='OK · La prueba llegó a la fuente de alertas.';}catch(error){box.textContent=`Bloqueo · ${error.message}`;}};
 // Compare a bounded selection; no invention of data for older sessions.
 const compare=document.createElement('button');compare.textContent='Comparar últimas 10 sesiones';compare.id='compare-sessions';const output=document.createElement('div');output.className='comparison-wrap';document.querySelector('[data-pane=history]').append(compare,output);
 compare.onclick=async()=>{compare.disabled=true;output.textContent='Calculando…';try{const {sessions}=await api('/history');const rows=[];for(const session of sessions.slice(0,10)){const s=await api(`/history/${encodeURIComponent(session.id)}/summary`);rows.push([`@${session.username} · ${new Date(session.started.replace(' ','T')+'Z').toLocaleString((window.I18n?.locale || 'es-419'),{hour12:true})}`,s.comments,s.questions??0,s.participants,s.gifts,s.peak_viewers??'Sin muestras']);}output.replaceChildren();const table=document.createElement('table');table.className='comparison-table';for(const [i,row] of [['Sesión','Comentarios','Preguntas','Participantes','Regalos','Pico observado'],...rows].entries()){const tr=document.createElement('tr');for(const value of row){const cell=document.createElement(i?'td':'th');cell.textContent=value;tr.append(cell);}table.append(tr);}output.append(table);}catch(e){output.textContent=e.message;}finally{compare.disabled=false;}};
 Studio.hold('sync',true);
 async function poll(){if(inflight)return;inflight=true;try{state(await api('/production/state'));}catch(_){/* Background retries must not replace actionable control notices. */}finally{inflight=false;setTimeout(poll,1000);}}
 socket.on('native_questions_update',questions);
 poll();markers();questions();
 return {state,pause,moderate(data){for(const key of translations.keys())if(key.startsWith(`${data.session}:`))translations.delete(key);questions();},resumeSimulation:()=>save({emergency:false,scene:'talk'}),decorate,readComment,displayName,speechText:text=>current.redact?redact(text):text};
})();

window.CreatorTools = (() => {
  const byId = id => document.getElementById(id);
  const timerForm = byId('subathon-config'), clipForm = byId('obs-clips-config');
  const timerMessage = byId('subathon-status'), clipMessage = byId('obs-clips-status');
  const packageMessage = byId('creator-package-status');
  const events = {comment:'Comentario', like:'Evento de likes', follow:'Seguidor',
    share:'Compartido', subscribe:'Suscripción', gift:'Unidad de regalo'};
  for (const [name, text] of Object.entries(events)) {
    const label = document.createElement('label'), input = document.createElement('input');
    input.name = name; input.type = 'number'; input.min = 0; input.max = 86400; input.required = true;
    label.append(text + ' ', input);
    byId('subathon-increments').append(label);
  }
  byId('subathon-url').value = window.overlayUrl?.('/widget/subathon') || location.origin + '/widget/subathon';
  byId('subathon-url').onclick = event => event.target.select();

  async function response(path, options = {}) {
    const result = await fetch(path, {cache:'no-store', signal:AbortSignal.timeout(60000), ...options});
    if (!result.ok) {
      const data = await result.json().catch(() => ({}));
      throw Error(data.error || 'Error HTTP ' + result.status);
    }
    return result;
  }
  async function api(path, data) {
    const options = data ? {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)} : {};
    return (await response(path, options)).json();
  }
  function fields(form) {
    return Object.fromEntries([...form.querySelectorAll('input[name]')].map(input =>
      [input.name, input.type === 'checkbox' ? input.checked : input.valueAsNumber]));
  }
  function fill(form, config) {
    for (const [name, value] of Object.entries(config)) {
      const input = form.elements.namedItem(name);
      if (input.type === 'checkbox') input.checked = value;
      else input.value = value;
    }
  }
  const path = {timer:'/operator/subathon', clips:'/operator/obs-clips', package:'/operator/creator-package'};
  let timerDirty = false, clipDirty = false, timerLoaded = false, clipsLoaded = false;
  let timerBusy = '', clipsBusy = '', timerRequest = 0, clipRequest = 0, clipState = null;
  timerForm.oninput = () => { timerDirty = true; };
  clipForm.oninput = () => { clipDirty = true; };
  function showTimer(state) {
    const n = state.remaining;
    byId('subathon-time').value = [Math.floor(n/3600), Math.floor(n/60)%60, n%60]
      .map(part => String(part).padStart(2,'0')).join(':');
    if (!timerDirty) fill(timerForm, state.config);
    byId('subathon-actions').querySelector('[data-clock-action=start]').disabled = state.running || n === 0;
    byId('subathon-actions').querySelector('[data-clock-action=pause]').disabled = !state.running;
    timerMessage.textContent = state.error || (state.running ? 'En marcha' : n ? 'En pausa' : 'Tiempo agotado');
    timerLoaded = true;
  }
  async function clock(action, config) {
    if (timerBusy === 'write' || (timerBusy && !action)) return;
    const serial = ++timerRequest;
    timerBusy = action ? 'write' : 'read';
    try {
      const state = await api(path.timer, action ? {action, config} : undefined);
      if (serial !== timerRequest) return;
      if (action === 'configure') timerDirty = false;
      showTimer(state);
    } catch (error) {
      if (serial === timerRequest) timerMessage.textContent = error.message;
    } finally {
      if (serial === timerRequest) timerBusy = '';
    }
  }
  byId('subathon-actions').onclick = event => {
    if (timerLoaded && event.target.dataset.clockAction) clock(event.target.dataset.clockAction);
  };
  timerForm.onsubmit = event => { event.preventDefault(); if (timerLoaded) clock('configure', fields(timerForm)); };

  let lastClipRead = -Infinity, micHigh = false, micSince = null;
  async function clips(config) {
    if (clipsBusy === 'write' || (clipsBusy && !config)) return;
    const serial = ++clipRequest;
    clipsBusy = config ? 'write' : 'read';
    lastClipRead = performance.now();
    try {
      const state = await api(path.clips, config);
      if (serial !== clipRequest) return;
      if (config) clipDirty = false;
      clipState = state;
      if (!clipDirty) fill(clipForm, state.config);
      const status = !state.config.enabled ? 'Desactivado'
        : !state.obs_enabled ? 'Activa el control WebSocket en Escenas'
        : !state.connected ? 'Esperando conexión al LIVE'
        : state.ready ? 'Escuchando picos del LIVE' : 'En pausa por el estado de emisión';
      clipMessage.textContent = [status, state.result].filter(Boolean).join(' · ');
      clipsLoaded = true;
    } catch (error) {
      if (serial === clipRequest) { clipState = null; clipMessage.textContent = error.message; }
    } finally {
      if (serial === clipRequest) clipsBusy = '';
    }
  }
  clipForm.onsubmit = event => { event.preventDefault(); if (clipsLoaded) clips(fields(clipForm)); };
  function microphone(level) {
    const now = performance.now();
    if (now - lastClipRead > 5000) clips();
    const threshold = (clipState?.config.mic_level || 100) / 100;
    if (!clipState?.ready || !clipState.config.microphone || level < threshold * 0.8) {
      micHigh = false; micSince = null; return;
    }
    if (level < threshold) { micSince = null; return; }
    if (micSince === null) micSince = now;
    if (micHigh || now - micSince < 150) return;
    micHigh = true;
    api(path.clips + '/mic', {level, session:clipState.session}).catch(error => { clipMessage.textContent = error.message; });
  }
  const importForm = byId('creator-package-import');
  importForm.onsubmit = async event => {
    event.preventDefault();
    const button = importForm.querySelector('button'), file = importForm.elements.namedItem('package').files[0];
    if (!file || button.disabled) return;
    if (!file.size || file.size > 80 * 1024 * 1024) { packageMessage.textContent = 'Selecciona un paquete de hasta 80 MB.'; return; }
    button.disabled = true;
    packageMessage.textContent = 'Validando el paquete…';
    try {
      const result = await response(path.package, {method:'POST',headers:{'Content-Type':'application/octet-stream'},body:file});
      const data = await result.json();
      packageMessage.textContent = `Importado · ${data.scenes} escenas · ${data.rules} reglas · ${data.sounds} sonidos`;
      importForm.reset();
    } catch (error) { packageMessage.textContent = error.message; }
    finally { button.disabled = false; }
  };
  byId('creator-package-export').onclick = async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const result = await response(path.package);
      const url = URL.createObjectURL(await result.blob()), link = document.createElement('a');
      link.href = url; link.download = 'creador.tikreader'; document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      packageMessage.textContent = 'Paquete preparado para descarga.';
    } catch (error) { packageMessage.textContent = error.message; }
    finally { button.disabled = false; }
  };
  function refresh() {
    if (document.hidden) return;
    if (location.hash === '#subathon') clock();
    if (location.hash === '#obs-clips' && performance.now() - lastClipRead > 1800) clips();
  }
  window.addEventListener('tikreader:navigation-change', refresh);
  setInterval(refresh, 2000);
  refresh();
  return {microphone};
})();
