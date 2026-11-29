window.BuddiesControls=(()=>{
 const $=id=>document.getElementById(id),host=document.createElement('form'),inputs={};let active=false,ready=false,currentGrid;
 host.className='overlay-style-form stream-buddies-settings';host.hidden=true;$('overlay-style-form').after(host);host.closest('.overlay-workbench')?.classList.add('stream-buddies-workbench');
 const title=document.createElement('h4');title.className='stream-buddies-settings__title';title.textContent='Personajes de donadores LIVE';host.append(title);
 function group(label){const section=document.createElement('fieldset');section.className='stream-buddies-settings__group';const legend=document.createElement('legend');legend.textContent=label;const grid=document.createElement('div');grid.className='overlay-control-grid stream-buddies-settings__grid';section.append(legend,grid);host.append(section);currentGrid=grid;}
 function field(key,label,type,options=[]){const wrap=document.createElement('label'),span=document.createElement('span'),n=document.createElement(type==='select'?'select':'input');span.textContent=label;if(type==='select')for(const[value,label]of options){const o=document.createElement('option');o.value=value;o.textContent=label;n.append(o);}else n.type=type;n.name=key;wrap.append(span,n);currentGrid.append(wrap);inputs[key]=n;return n;}
 group('En directo y colección');
 field('enabled','Mostrar en el LIVE','checkbox');OverlayActivation.mount(inputs.enabled,host,$('overlay-preview-name').parentElement);field('show_names','Mostrar nombres','checkbox');
 field('show_donor_count','Mostrar total desde 11 donadores','checkbox');field('donor_count_outline','Dibujar contorno del total','checkbox');
 field('canvas_format','Lienzo para transmitir','select',OverlayCanvas.options);
 function layout(){
  OverlayCanvas.apply(inputs.canvas_format.value);
 }
 field('theme','Colección','select',[['mascotas','Mascotas · 10 distintos'],['dinosaurios','Dinosaurios · 10 distintos'],['goblins','Goblins · 10 distintos'],['cyborgs','Robots · 10 distintos'],['elfos','Elfos · 10 distintos'],['monstruos','Monstruos · 10 distintos'],['chibis','Personas chibi · 10 distintos'],['fantasia','Dragones · 10 distintos'],['pokemon','Pokémon · 16 distintos'],['anime','Anime · 11 distintos'],['marvel_rivals','Marvel Rivals · 3 distintos']]);
 const donorCount=field('max_friends','Máximo de donadores','number');donorCount.min=1;donorCount.max=50;donorCount.required=true;
 group('Colecciones importadas');
 const fileLabel=document.createElement('label'),file=document.createElement('input');
 file.type='file';file.accept='.zip,application/zip';fileLabel.append('Paquete ZIP',file);currentGrid.append(fileLabel);
 const packHint=document.createElement('p');packHint.className='stream-buddies-settings__canvas-note';
 packHint.textContent='Incluye manifest.json y un PNG por personaje, con cuatro filas de dirección. Máximo 8 MiB.';currentGrid.append(packHint);
 function packButton(label){
  const button=document.createElement('button');button.type='button';button.className='btn';button.textContent=label;currentGrid.append(button);return button;
 }
 const upload=packButton('Importar paquete'),remove=packButton('Eliminar colección seleccionada');
 const directionLabel=document.createElement('label'),direction=document.createElement('select');
 directionLabel.append('Dirección de vista previa',direction);currentGrid.append(directionLabel);
 for(const [value,label] of [['','Automática'],['down','Frente'],['up','Espalda'],['left','Izquierda'],['right','Derecha']]){
  const option=document.createElement('option');option.value=value;option.textContent=label;direction.append(option);
 }
 let packs=[],latestCharacters=null,sentCharacters=null,packBusy=false;
 function packControls(){
  const selected=packs.find(p=>p.theme===inputs.theme.value),imported=Boolean(selected);
  upload.disabled=!ready||packBusy||!file.files.length;remove.disabled=!ready||packBusy||!imported;directionLabel.hidden=!imported;
 }
 function packOptions(data){
  latestCharacters=data.characters;
  for(const option of [...inputs.theme.options])if(option.value.startsWith('pack:'))option.remove();
  packs=data.packs||[];
  for(const pack of packs){
   const option=document.createElement('option');option.value=pack.theme;option.textContent=(pack.id==='marvel-rivals'?'Marvel Rivals · Paquete':pack.name)+' · '+pack.count;inputs.theme.append(option);
  }
 }
 async function changePack(deleting){
  const selected=inputs.theme.value,pack=packs.find(p=>p.theme===selected);
  if(deleting&&(!pack||!window.confirm('¿Eliminar la colección «'+pack.name+'»?')))return;
  packBusy=true;packControls();
  try{
   const url='/stream-buddies/packs'+(deleting?'/'+encodeURIComponent(pack.id):'');
   const result=await fetch(url,deleting?{method:'DELETE'}:{method:'POST',headers:{'Content-Type':'application/zip'},body:file.files[0]});
   if(!result.ok){
    if(result.status===413)throw Error('El ZIP supera el límite de 8 MiB.');
    throw Error((await result.json()).error||'Error al actualizar las colecciones');
   }
   const data=await api(),added=data.packs.find(p=>!packs.some(old=>old.id===p.id));
   packOptions(data);inputs.theme.value=deleting?data.settings.theme:(added?.theme||selected);
   file.value='';preview();
   $('overlay-gallery-status').textContent=deleting?'Colección eliminada.':'Colección importada. Guarda para usarla en el LIVE.';
  }catch(error){$('overlay-gallery-status').textContent=error.message;}finally{packBusy=false;packControls();}
 }
 upload.onclick=()=>changePack(false);remove.onclick=()=>changePack(true);
 file.onchange=e=>{e.stopPropagation();packControls();};direction.onchange=e=>{e.stopPropagation();preview();};
 group('Apariencia y tamaño');
 field('font','Fuente','select',['Verdana','Arial','Georgia','Trebuchet MS','Courier New','system-ui'].map(x=>[x,x]));
 for(const[k,label,min,max]of [['font_size','Tamaño de fuente (px)',10,64],['line_spacing','Interlineado (%)',80,200],['letter_spacing','Espaciado de letras (px)',0,10],['base_size','Tamaño nivel 1 (px)',32,160],['max_size','Tamaño nivel 10 (px)',32,160]]){const n=field(k,label,'number');n.min=min;n.max=max;n.required=true;}
 group('Movimiento y comentarios');
 field('bubbles','Burbujas de comentarios','checkbox');
 field('show_commenter_name','Mostrar nombre del comentarista en la burbuja','checkbox');
 for(const[k,label,min,max]of [['coins_to_max','Monedas para nivel 10',10,1000000],['speed','Velocidad máxima (px/s)',0,150],['speech_duration','Duración de burbujas (segundos)',1,20]]){const n=field(k,label,'number');n.min=min;n.max=max;n.required=true;}
 const presets=document.createElement('div');presets.className='overlay-savebar stream-buddies-settings__presets';
 const presetLabel=document.createElement('span');presetLabel.textContent='Ajustes rápidos';presets.append(presetLabel);
 function applyPreset(label,values){for(const[key,value]of Object.entries(values))inputs[key].value=String(value);preview();$('overlay-gallery-status').textContent='Ajuste '+label+' aplicado. Los cambios de la vista previa no llegan al programa de streaming hasta que los guardes.';}
 for(const[label,values]of [['Compacto',{canvas_format:'horizontal',max_friends:8,base_size:40,max_size:76,speed:12}],['Vertical',{canvas_format:'vertical',max_friends:9,base_size:44,max_size:82,speed:18}],['Muchos donadores',{canvas_format:'horizontal',max_friends:50,base_size:32,max_size:54,speed:28}]]){const button=document.createElement('button');button.type='button';button.className='btn';button.textContent=label;button.onclick=()=>applyPreset(label,values);presets.append(button);}
 host.append(presets);
 const bar=document.createElement('div');bar.className='overlay-savebar';const test=document.createElement('button'),save=document.createElement('button');test.type='button';test.className='btn stream-buddies-settings__preview-action';test.textContent='Actualizar vista previa';save.type='submit';save.className='btn btn-primary stream-buddies-settings__save-action';save.textContent='Guardar ajustes';bar.append(test,save);host.append(bar);
 function read(){return Object.fromEntries(Object.entries(inputs).map(([k,n])=>[k,n.type==='checkbox'?n.checked:n.type==='number'?Number(n.value):n.value]));}
 function preview(){if(active&&ready){layout();packControls();}if(active&&ready&&host.reportValidity()&&Number(inputs.max_size.value)>=Number(inputs.base_size.value)){
  const characters=sentCharacters!==latestCharacters?latestCharacters:null;
  $('overlay-preview').contentWindow?.postMessage({type:'buddies-preview',settings:read(),characters,direction:directionLabel.hidden?'':direction.value},location.origin);
  sentCharacters=latestCharacters;
 }}
 async function api(options){const r=await fetch('/stream-buddies',options);if(r.status===404)throw Error('Reinicia TikReader para cargar Donadores LIVE.');const d=await r.json();if(!r.ok)throw Error(d.error||'No se pudo guardar');return d;}
 test.onclick=preview;host.onchange=()=>{preview();$('overlay-gallery-status').textContent='Los cambios de la vista previa no llegan al programa de streaming hasta que los guardes.';};$('overlay-preview').addEventListener('load',()=>{sentCharacters=null;preview();});
  host.onsubmit=async e=>{e.preventDefault();if(!ready)return;save.disabled=true;try{await api({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(read())});$('overlay-gallery-status').textContent='Ajustes de donadores guardados. Copia la URL como fuente de navegador en tu programa de Stream.';}catch(e){$('overlay-gallery-status').textContent=e.message;}finally{save.disabled=false;}};
 async function select(value){if(value)OverlayActivation.show(inputs.enabled);else OverlayActivation.hide(inputs.enabled);active=value;ready=false;host.hidden=!active;$('overlay-gallery-status').textContent='';if(!active)return;$('overlay-style-form').hidden=true;save.disabled=true;packControls();try{const d=await api();if(!active)return;packOptions(d);for(const[k,n]of Object.entries(inputs))if(n.type==='checkbox')n.checked=d.settings[k];else n.value=d.settings[k]??(k==='canvas_format'?'horizontal':' ');ready=true;preview();}catch(e){if(active)$('overlay-gallery-status').textContent=e.message;}finally{save.disabled=!ready;}}
 return {select};
})();
