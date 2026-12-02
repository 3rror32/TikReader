(()=>{
 const groups=[
  ['Animaciones','Efectos que responden al LIVE',[['animation-gift-surprise','Sorpresa de regalo'],['animation-like-burst','Estallido de likes'],['animation-goal-celebration','Celebración de meta'],['animation-energy-ring','Aro de energía'],['animation-hearts','Lluvia de corazones'],['animation-fountain','Fuente de Me gusta'],['animation-coins','Explosión de monedas'],['animation-pixel-fx','Efectos pixel art'],['animation-welcome','Bienvenida de seguidores'],['animation-celebration','Celebración de meta'],['animation-custom','GIF o video personalizado'],['animation-cannon','Cañón de regalos']]],
  ['Metas','Progreso acumulado',[['goals','Metas combinadas'],['goal-likes','Meta de likes'],['goal-shares','Meta de compartidos'],['goal-follows','Meta de seguidores'],['goal-viewers','Meta de espectadores'],['goal-coins','Meta de monedas'],['goal-subscribers','Meta de suscriptores'],['goal-custom-1','Meta personalizada 1'],['goal-custom-2','Meta personalizada 2'],['goal-custom-3','Meta personalizada 3']]],
  ['Cuenta regresiva','Lo que falta para llegar',[['countdown-likes','Likes restantes'],['countdown-shares','Compartidos restantes'],['countdown-follows','Seguidores restantes'],['countdown-viewers','Espectadores restantes'],['countdown-coins','Monedas restantes'],['countdown-subscribers','Suscriptores restantes'],['countdown-custom-1','Objetivo personalizado 1'],['countdown-custom-2','Objetivo personalizado 2'],['countdown-custom-3','Objetivo personalizado 3']]],
  ['Regalos','Reconocimiento y actividad',[['gifts','Regalos recientes'],['top-gift','Mejor regalo'],['top-streak','Mejor racha'],['gift-counter-1','Contador de regalo 1'],['gift-counter-2','Contador de regalo 2'],['gift-counter-3','Contador de regalo 3']]],
  ['Actividad','Últimos eventos del LIVE',[['latest-gifts','Últimos regalos'],['latest-comments','Últimos comentarios'],['latest-events','Actividad reciente'],['chat','Chat en pantalla'],['highlight','Comentario destacado']]],
  ['Celebraciones','Agradecimientos editables',[['animation-vip-runway','Pasarela VIP'],['animation-vip-diamonds','Lluvia de diamantes'],['animation-vip-hearts','Lluvia de cariño']]],
  ['Ambientes','Efectos continuos para tu escena',[['seasonal-fireflies','Luciérnagas'],['seasonal-aurora','Aurora neón'],['seasonal-fog','Niebla ambiental'],['seasonal-embers','Brasas y cenizas'],['seasonal-stars','Cielo estrellado'],['seasonal-petals','Pétalos flotantes'],['seasonal-bubbles','Burbujas'],['seasonal-digital-rain','Lluvia digital'],['seasonal-snow','Nieve suave'],['seasonal-leaves','Hojas de otoño'],['seasonal-wind','Viento suave'],['seasonal-rain','Lluvia sobre cristal'],['seasonal-rain-original','Lluvia · Raindrop FX original']]],
  ['Comunidad','Personajes de tus donadores',[['stream-buddies','Amigos de la transmisión'],['chat-emojis','Emojis en pantalla'],['user-info','Información del usuario']]],
  ['Escena','Composición y presencia',[['webcam-frame','Marco de webcam'],['talking-banner','Rótulo del canal'],['announcement','Escena y anuncio'],['timer','Temporizador'],['fortune-wheel','Rueda de la fortuna'],['point-drop','Caída de puntos']]],
  ['Datos','Lectura rápida de la sesión',[['top-donors','Principales donadores'],['top-likes','Ranking de likes'],['ranking','Ranking de regalos'],['stats','Panel de métricas']]]
 ];
 const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const grid=$('overlay-grid'),frame=$('overlay-preview'),name=$('overlay-preview-name'),loading=$('overlay-settings-loading'),loadingStatus=$('overlay-settings-loading-status'),open=$('overlay-open'),code=$('overlay-selected-url'),status=$('overlay-gallery-status'),controls=$('overlay-style-controls'),form=$('overlay-style-form');
 if(!grid||!frame||!controls)return;
 // Match the catalog to the six destinations in the Overlays menu.
 const sections=[
  {key:'animations',title:'Animaciones',description:'Personaliza las animaciones que acompañan tu LIVE.',icon:'spark',parts:[['Animaciones personalizadas','GIF o video que eliges para tu escena.',groups[0][2].filter(([key])=>key==='animation-custom')]]},
  {key:'effects',title:'Efectos',description:'Reacciones breves para los eventos del LIVE y ambientes continuos para tu escena.',icon:'effects',parts:[['Overlays clave','Accesos directos a los overlays principales de tu LIVE.',[['point-drop','Alcancía en directo'],['stream-buddies','Amigos del directo']]],['Reacciones del LIVE','Animaciones breves que responden a regalos, likes y momentos de la comunidad.',groups[0][2].filter(([key])=>key!=='animation-custom')],groups[5],groups[6],[groups[7][0],groups[7][1],groups[7][2].filter(([key])=>key!=='stream-buddies')],[groups[8][0],groups[8][1],groups[8][2].filter(([key])=>key!=='point-drop')]]},
  {key:'tools',title:'Herramientas',description:'Configura los efectos visuales que acompañan tu voz.',icon:'tools',parts:[['Audio en vivo','Personaliza la respuesta visual al sonido de tu micrófono.',[['voice-ripples','Efectos de micrófono'],['pixel-reactor','Pixel Reactor']]]] },
  {key:'goals',title:'Metas',description:'Progreso, cuentas regresivas y objetivos personalizados.',icon:'goal',parts:[groups[1],groups[2]]}
 ];
 // Keep the existing widget IDs as variants so saved streaming sources remain valid.
 const variants=new Map([...groups.flatMap(group=>group[2]),['pixel-reactor','Pixel Reactor']]);
 const families=[
  ['goals','Metas y cuenta regresiva',[...groups[1][2],...groups[2][2]]],
  ['gift-counter-1','Contador de regalos',groups[3][2].filter(([key])=>key.startsWith('gift-counter-'))],
  ['gifts','Regalos recientes', [['gifts','Regalos recientes'],['latest-gifts','Últimos regalos']]],
  ['top-gift','Regalo destacado',[['top-gift','Mayor valor'],['top-streak','Mejor racha']]],
  ['chat','Chat y comentarios',[['chat','Chat en pantalla'],['latest-comments','Comentarios recientes'],['highlight','Comentario destacado']]],
  ['top-donors','Ranking de la comunidad',groups[9][2].filter(([key])=>key!=='stats')],
  ['seasonal-snow','Ambiente de la escena',groups[6][2]]
 ];
 const familyByVariant=new Map(families.flatMap(family=>family[2].map(([key])=>[key,family])));
 const canonical=key=>familyByVariant.get(key)?.[0]||key;
 const entries=new Map([...variants].filter(([key])=>canonical(key)===key).map(([key,label])=>[key,familyByVariant.get(key)?.[1]||label]));
 const placed=new Set();
 for(const section of sections)section.parts=section.parts.map(([title,description,items])=>[title,description,items.flatMap(([key])=>{const id=canonical(key);if(placed.has(id))return [];placed.add(id);return [[id,entries.get(id)]];})]).filter(part=>part[2].length);
 const catalog=$('overlay-catalog'),editor=$('overlay-editor'),favoritesGrid=$('overlay-favorites-grid'),favoritesSection=favoritesGrid.closest('.overlay-favorites'),resultsHeading=catalog.querySelector('.overlay-results-heading'),search=$('overlay-search');
 const favoriteStorage='tikreader.overlay-favorites';
 let favorites=new Set(),catalogMode='effects',returnKey='';
 try{const saved=JSON.parse(localStorage.getItem(favoriteStorage)||'[]');if(Array.isArray(saved))favorites=new Set(saved.map(canonical).filter(key=>entries.has(key)));}catch(_){}
 const iconPaths={
  chat:'M4 4h16v12H9l-5 4V4m4 5h8m-8 3h5',
  goal:'M20 12a8 8 0 1 1-8-8m0 4a4 4 0 1 0 4 4m-4 0 9-9m-5 0h5v5',
  gift:'M3 8h18v4H3V8m2 4v9h14v-9M12 8v13m0-13C3 8 6 0 10 4l2 4c9 0 6-8 2-4l-2 4',
  spark:'m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7',
  scene:'M3 4h18v16H3V4m0 11 5-5 5 5 3-3 5 5M16 8h.01',
  game:'M7 7h10c3 0 4 3 5 10 0 3-3 3-6-1H8c-3 4-6 4-6 1 1-7 2-10 5-10m0 3v5m-2-2h4m7-2h.01m3 3h.01',
  effects:'M5 19c5 2 9-1 9-6 0-3-2-5-5-5 1-3 4-5 8-4 4 1 5 6 2 9-3 3-8 4-14 1m13-10 2-2m-2-2 2 2',
  tools:'M4 7h16M7 4v6m10 2v8m-3-5h6M4 15h6m-3-3v6',
  star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3',
  heart:'M20.8 8.9c0 5.2-8.8 10.2-8.8 10.2S3.2 14.1 3.2 8.9a4.2 4.2 0 0 1 7.6-2.4l1.2 1.6 1.2-1.6a4.2 4.2 0 0 1 7.6 2.4Z',
  medal:'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm-3 11 1 8 3-2 3 2 1-8',
  ring:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z',
  fountain:'M12 4v7m0-7-3-2m3 2 3-2M5 10l2 2m-2-2-2 3m16-3-2 2m2-2 2 3M12 12l-4 5m4-5 4 5m-4-5v7M5 21h14',
  coin:'M12 3c5 0 9 2 9 5s-4 5-9 5-9-2-9-5 4-5 9-5Zm-9 5v5c0 3 4 5 9 5s9-2 9-5V8m-18 5c0 3 4 5 9 5',
  pixel:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h6v2h-6z',
  welcome:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0M3 3v18m18-18v18',
  confetti:'m12 3 2 6 6 2-6 2-2 7-2-7-7-2 7-2 2-6ZM4 4l2 2m12 12 2 2M20 4l-2 2M4 19l2-2',
  cannon:'M3 10h13l5-4v12l-5-4H3zM7 14l-2 6m10-6 2 6m-9-10V7m5 3V6',
  runway:'M4 20 12 4l8 16M8 15h8M6 19h12M10 11h4',
  diamond:'m12 3 8 6-8 12L4 9l8-6Zm-8 6h16M8 9l4 12 4-12m-8-6 4 6 4-6',
  firefly:'M12 4v5m0 6v5M4 12h5m6 0h5m-2-6-3 3m-6 6-3 3m12 0-3-3M7 7l3 3m2 2 2 2',
  aurora:'M3 17c3-7 5-7 8 0s5 7 10-1M3 12c3-6 5-6 8 0s5 6 10-1M3 7c3-4 5-4 8 0s5 4 10-1',
  fog:'M3 8h14M6 12h15M3 16h12M8 20h10',
  ember:'M12 21a7 7 0 0 0 7-7c0-4-3-6-4-10-1 4-3 4-3 7-2-2-2-4-2-5-3 3-5 5-5 9a7 7 0 0 0 7 6Z',
  petal:'M12 12C4 11 4 4 10 5c1-5 7-4 6 2 6-1 8 5 1 7 2 6-4 8-6 2-4 5-9 1-3-4Z',
  bubble:'M12 3a8 8 0 1 0 0 16h2l4 2-1-4a8 8 0 0 0-5-14Zm-3 5h.01M13 7h.01',
  code:'m8 6-5 6 5 6m8-12 5 6-5 6m-3-14-2 16',
  snow:'M12 3v18m-8-14 16 10M4 17 20 7m-8-4 2 3m-2-3-2 3m2 15 2-3m-2 3-2-3',
  leaf:'M20 4C9 4 4 8 4 15a5 5 0 0 0 5 5c7 0 11-5 11-16ZM4 20l9-9m-5 4 5 1m0-5-1-5',
  wind:'M3 8h13a3 3 0 1 0-3-3M3 12h17a3 3 0 1 1-3 3M3 16h9a3 3 0 1 0-3 3',
  rain:'M6 7a6 6 0 0 1 12 0 4 4 0 0 1 0 8H6a4 4 0 0 1 0-8Zm2 11-1 3m6-3-1 3m6-3-1 3',
  drop:'M12 3C9 8 6 11 6 15a6 6 0 0 0 12 0c0-4-3-7-6-12Z'
 };
 const posterArtwork={
  'animation-gift-surprise':{icon:'gift',hue:24},'animation-like-burst':{icon:'heart',hue:345},'animation-goal-celebration':{icon:'medal',hue:43},
  'animation-energy-ring':{icon:'ring',hue:224},'animation-hearts':{icon:'heart',hue:331},'animation-fountain':{icon:'fountain',hue:195},'animation-coins':{icon:'coin',hue:44},'animation-pixel-fx':{icon:'pixel',hue:176},'animation-welcome':{icon:'welcome',hue:167},'animation-celebration':{icon:'confetti',hue:285},'animation-cannon':{icon:'cannon',hue:26},
  'animation-vip-runway':{icon:'runway',hue:182},'animation-vip-diamonds':{icon:'diamond',hue:54},'animation-vip-hearts':{icon:'heart',hue:312},
  'point-drop':{icon:'drop',hue:298},'stream-buddies':{icon:'welcome',hue:124},'chat-emojis':{icon:'heart',hue:279},'user-info':{icon:'welcome',hue:36},
  'webcam-frame':{icon:'diamond',hue:231},'talking-banner':{icon:'runway',hue:306},'announcement':{icon:'confetti',hue:22},'timer':{icon:'ring',hue:15},'fortune-wheel':{icon:'coin',hue:263},
  'seasonal-fireflies':{icon:'firefly',hue:76},'seasonal-aurora':{icon:'aurora',hue:202},'seasonal-fog':{icon:'fog',hue:214},'seasonal-embers':{icon:'ember',hue:18},'seasonal-stars':{icon:'star',hue:254},'seasonal-petals':{icon:'petal',hue:338},'seasonal-bubbles':{icon:'bubble',hue:193},'seasonal-digital-rain':{icon:'code',hue:148},'seasonal-snow':{icon:'snow',hue:200},'seasonal-leaves':{icon:'leaf',hue:92},'seasonal-wind':{icon:'wind',hue:161},'seasonal-rain':{icon:'rain',hue:207},'seasonal-rain-original':{icon:'drop',hue:220}
 };
 function icon(kind){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',iconPaths[kind]);svg.append(path);return svg;}
 const descriptions={
  'animation-gift-surprise':'Una caja con brillo, rebote y papel de colores al recibir un regalo.','animation-like-burst':'Un corazón brillante que rebota y estalla con los likes.','animation-goal-celebration':'Una medalla luminosa y confeti al completar una meta.',
  'animation-energy-ring':'La foto de quien participa rodeada de un aro de energía animado.',
  'latest-gifts':'Lista de los últimos regalos recibidos.','latest-comments':'Una lista compacta de mensajes recientes.','latest-events':'Regalos y otros eventos en una misma lista.',chat:'La conversación del chat, visible en tu escena.',highlight:'Un solo comentario seleccionado en primer plano.',
  'stream-buddies':'Personajes animados que representan a tus donadores.','chat-emojis':'Los emojis del chat aparecen sobre tu escena.','user-info':'Foto, nivel y puntos de un usuario.',goals:'Varios objetivos reunidos en un panel.',
  gifts:'Muestra quién regala y qué regalo envía.','top-gift':'Destaca el regalo de mayor valor.','top-streak':'Destaca la mejor racha de regalos.','top-donors':'Clasificación de tus principales donadores.','top-likes':'Clasificación de quienes envían más likes.',ranking:'Tabla de posiciones de regalos.',stats:'Las cifras principales de tu transmisión.',
  'animation-hearts':'Corazones animados para acompañar los eventos.','animation-fountain':'Una fuente de partículas al recibir likes.','animation-coins':'Monedas que estallan para agradecer regalos.','animation-pixel-fx':'Confeti, monedas o medallas pixel art con color e intensidad ajustables.','animation-welcome':'Recibe a los nuevos seguidores con una animación.','animation-celebration':'Celebra cuando se completa un objetivo.','animation-custom':'Usa tu propio GIF, imagen o video.','animation-cannon':'Un cañón lanza los regalos sobre la escena.',
  'animation-vip-runway':'Una entrada especial para tus donadores.','animation-vip-diamonds':'Agradece con una lluvia de diamantes.','animation-vip-hearts':'Dedica una lluvia de corazones a tu comunidad.',
  'seasonal-fireflies':'Luces vivas que flotan y parpadean con profundidad.','seasonal-aurora':'Bandas de color translúcidas que ondulan sobre la escena.','seasonal-fog':'Capas de niebla suave que cruzan la transmisión.','seasonal-embers':'Brasas luminosas y ceniza que ascienden desde la parte inferior.','seasonal-stars':'Estrellas que titilan con destellos fugaces ocasionales.','seasonal-petals':'Pétalos de colores que caen y giran con la brisa.','seasonal-bubbles':'Burbujas transparentes que suben con reflejos de color.','seasonal-digital-rain':'Columnas de símbolos luminosos con estilo tecnológico.',
  'seasonal-rain':'Lluvia transparente con gotas que golpean el cristal y escurren por la pantalla.','seasonal-snow':'Nieve continua como fondo ambiental.','seasonal-leaves':'Hojas que caen para una escena otoñal.','seasonal-wind':'Movimiento suave de viento en tu escena.',
  'pixel-reactor':'Cuatro efectos pixel art que siguen el sonido del micrófono.',
  'webcam-frame':'Un marco para integrar tu cámara.','talking-banner':'Identifica tu canal con un rótulo.',announcement:'Muestra un anuncio o mensaje de tu escena.',timer:'El tiempo restante, visible para tu audiencia.','fortune-wheel':'Gira la rueda para elegir un resultado.','point-drop':'Los regalos caen dentro de una alcancía interactiva.'
 };
 function describe(key){const family=familyByVariant.get(key);if(family)return `Elige entre ${family[2].length} variantes y personaliza su configuración.`;if(descriptions[key])return descriptions[key];return 'Personaliza este elemento para tu escena.';}
 const previewBackground=$('overlay-preview-background'),previewScreen=frame.parentElement;
 function setPreviewBackground(){previewScreen.dataset.previewBackground=previewBackground.value;try{localStorage.setItem('overlay-preview-background',previewBackground.value)}catch(_){}}
 if(previewBackground){try{const saved=localStorage.getItem('overlay-preview-background');if(['transparent','dark','light'].includes(saved))previewBackground.value=saved}catch(_){}previewBackground.onchange=setPreviewBackground;setPreviewBackground();}
 const gameControls=new Map(),gameHost=el('div',undefined,'overlay-game-controls'),appearance=el('h4','Apariencia del overlay','overlay-appearance-title');
 gameHost.hidden=true;appearance.hidden=true;
 const workbench=$('overlay-editor').querySelector('.overlay-workbench'),stage=frame.closest('.overlay-stage'),sourceActions=stage.querySelector('.overlay-actions'),editorCopy=$('overlay-editor').querySelector('.overlay-editor-heading>p'),defaultEditorCopy=editorCopy.textContent;
 workbench.before(gameHost,appearance);
 const timerSource=el('details',undefined,'timer-source-panel'),timerSourceSummary=el('summary','Fuente para transmitir');timerSource.append(timerSourceSummary);
 const piggySidebar=el('div',undefined,'piggy-sidebar');piggySidebar.hidden=true;workbench.append(piggySidebar);
 function showGameControls(key){
  for(const [game,node] of gameControls)node.hidden=game!==key;
  const active=gameControls.has(key),piggy=key==='point-drop',timer=key==='timer',pixel=key==='pixel-reactor',dropArena=gameControls.get('point-drop')?.querySelector('.drop-arena');gameHost.hidden=!active;appearance.hidden=!active||piggy||timer||pixel;if(dropArena)dropArena.hidden=piggy;
  $('overlay-editor').classList.toggle('piggy-editor',piggy);
  $('overlay-editor').classList.toggle('timer-editor',timer);if(piggy)form.hidden=true;
  piggySidebar.hidden=!piggy;
  if(timer){const node=gameControls.get(key),configuration=node?.querySelector('.timer-configuration');if(node){configuration?node.insertBefore(form,configuration):node.append(form);timerSource.append(sourceActions,code);node.append(timerSource);}}
  else{stage.append(sourceActions,code);if(piggy){piggySidebar.append(gameHost);}else{workbench.before(gameHost,appearance);workbench.insertBefore(form,piggySidebar);}}
  frame.title=piggy?'Alcancía en directo':'Vista previa con datos de ejemplo';
  const timerKeys=new Set(['canvas_format','background','text_color','accent_color','border_color','font_family','font_size','title_size','alignment','radius','opacity','show_background']);
  for(const input of controls.querySelectorAll('[data-key]'))input.closest('label').hidden=piggy&&!['canvas_format','text_color','accent_color','font_family','font_size','title_size'].includes(input.dataset.key)||timer&&!timerKeys.has(input.dataset.key)&&!input.closest('.timer-overlay-options')||pixel&&input.dataset.key!=='canvas_format'&&!pixelBox.contains(input);
  controls.querySelector('.overlay-style-section').hidden=piggy||pixel;
  const layoutGroup=controls.querySelectorAll('.overlay-control-group')[1];if(layoutGroup)layoutGroup.hidden=false;
  timerBox.hidden=!timer;webcamBox.hidden=key!=='webcam-frame';pixelBox.hidden=!pixel;
  if(key==='webcam-frame'){const applicable=new Set(['theme','accent_color','border_color','font_family','title_size','canvas_format','alignment','animation','radius','opacity','show_background','show_connection']);for(const input of controls.querySelectorAll('[data-key]'))if(!input.closest('.webcam-overlay-options'))input.closest('label').hidden=!applicable.has(input.dataset.key);}
  styleHeading.textContent=timer?'Diseños del temporizador':'Estilos rápidos';
  colorSection.querySelector('summary').textContent=timer?'Color y tipografía':'Colores y texto';
  layoutSection.querySelector('summary').textContent=timer?'Fondo y encuadre':'Distribución y elementos';
  font.closest('label').querySelector('span').textContent=timer?'Fuente de los números':'Fuente';
  fontSize.closest('label').querySelector('span').textContent=timer?'Tamaño de los números':'Contenido';
  titleSize.closest('label').querySelector('span').textContent=timer?'Tamaño del texto superior':key==='webcam-frame'?'Tamaño de etiquetas':'Títulos';
  editorCopy.textContent=key==='point-drop'?'Una sola alcancía en directo. Ajusta su caída y apariencia aquí; guarda los cambios para publicarlos.':pixel?'Cuatro modos pixel art reaccionan al micrófono. Guarda tus ajustes para publicarlos en tu fuente de navegador.':timer?'':active?'Los controles actúan en directo. La vista previa de apariencia usa datos de ejemplo; guarda el estilo para publicarlo.':defaultEditorCopy;
 }
 window.OverlayGallery={registerGameControls(key,node){
  node.removeAttribute('data-section');node.dataset.overlayGame=key;node.hidden=true;
  const hero=node.querySelector('.live-tool-hero'),heading=hero.querySelector('h2'),title=el('h4',key==='timer'?'Control del temporizador':'Control en directo');title.id='overlay-game-'+key;heading.replaceWith(title);node.setAttribute('aria-labelledby',title.id);
  if(key==='timer'){hero.querySelector('span')?.remove();hero.querySelector('p').textContent='Los cambios de tiempo se publican al instante; el diseño se aplica cuando guardas el estilo.';node.querySelector('.live-tool-subnav')?.remove();}
  node.querySelector('.overlay-link-card')?.remove();gameControls.set(key,node);gameHost.append(node);showGameControls(selected);
 }};
 const presets={dark:['#101925','#f4f7fc','#85dec5','#2c3a4b',93],light:['#f7fafc','#172331','#176951','#cbd5df',96],neon:['#080b17','#f7f7ff','#00f5d4','#9b51e0',88],minimal:['#000000','#ffffff','#ffffff','#ffffff',0]};
 const presetLabels={dark:'Cabina',light:'Luz',neon:'Pulso',minimal:'Cristal'};let selected='',settingsPanel='',settings={},settingsLoadId=0;
 const variantBox=el('section',undefined,'overlay-control-group overlay-variant-controls'),variantLabel=el('label'),variantSelect=el('select');
 variantSelect.id='overlay-variant';variantLabel.append(el('span','Variante del overlay'),variantSelect);variantBox.append(variantLabel);workbench.before(variantBox);
 function showVariants(key){const family=familyByVariant.get(key);variantBox.hidden=!family;variantSelect.replaceChildren();if(!family)return;for(const[value,label]of family[2]){const option=el('option',label);option.value=value;variantSelect.append(option);}variantSelect.value=key;}
 variantSelect.onchange=()=>select(variantSelect.value,variants.get(variantSelect.value),undefined,true);
 async function api(path,options){const r=await fetch(path,{cache:'no-store',...options}),d=await r.json();if(!r.ok)throw Error(d.error||'No se pudo completar la acción');return d}
 function field(parent,label,key,type='number',options=[]){const l=el('label'),span=el('span',label),input=type==='select'?el('select'):el('input');input.dataset.key=key;if(type==='select')for(const[value,text]of options){const o=el('option',text);o.value=value;input.append(o)}else input.type=type;l.append(span,input);parent.append(l);return input}
 const styleSection=el('section',undefined,'overlay-style-section'),presetGrid=el('div',undefined,'overlay-presets'),styleHeading=el('h4','Estilos rápidos');styleSection.append(styleHeading,presetGrid);controls.append(styleSection);
 const colorSection=el('details',undefined,'overlay-control-group'),colorGrid=el('div',undefined,'overlay-control-grid');colorSection.open=true;colorSection.append(el('summary','Colores y texto'),colorGrid);controls.append(colorSection);
 const theme=field(colorGrid,'Tema','theme','select',[['dark','Cabina'],['light','Luz'],['neon','Pulso'],['minimal','Cristal'],['custom','Personalizado']]);
 const background=field(colorGrid,'Fondo','background','color'),textColor=field(colorGrid,'Texto','text_color','color'),accent=field(colorGrid,'Acento','accent_color','color'),border=field(colorGrid,'Borde','border_color','color');
 const font=field(colorGrid,'Fuente','font_family','select',['Segoe UI','Inter','Arial','Verdana','Georgia','Trebuchet MS','Courier New','system-ui'].map(x=>[x,x])),fontSize=field(colorGrid,'Contenido','font_size'),titleSize=field(colorGrid,'Títulos','title_size');
 const layoutSection=el('details',undefined,'overlay-control-group'),layoutGrid=el('div',undefined,'overlay-control-grid');layoutSection.append(el('summary','Distribución y elementos'),layoutGrid);controls.append(layoutSection);
 const canvasFormat=field(layoutGrid,'Lienzo para transmitir','canvas_format','select',OverlayCanvas.options),alignment=field(layoutGrid,'Alineación','alignment','select',[['left','Izquierda'],['center','Centro'],['right','Derecha']]),layout=field(layoutGrid,'Columnas','layout','select',[['stack','Una'],['grid','Dos']]),animation=field(layoutGrid,'Entrada','animation','select',[['none','Ninguna'],['fade','Aparecer'],['slide','Deslizar'],['pop','Escala']]);
 const radius=field(layoutGrid,'Esquinas','radius','range'),opacity=field(layoutGrid,'Opacidad','opacity','range'),maxItems=field(layoutGrid,'Máximo visible','max_items');radius.min=0;radius.max=40;opacity.min=0;opacity.max=100;maxItems.min=1;maxItems.max=50;fontSize.min=12;fontSize.max=64;titleSize.min=10;titleSize.max=36;
 const bools={};for(const[key,label]of Object.entries({show_background:'Fondo',show_avatar:'Fotos',show_name:'Usuarios',show_time:'Hora',show_details:'Detalles',show_connection:'Estado de conexión'}))bools[key]=field(layoutGrid,label,key,'checkbox');
 const timerBox=el('section',undefined,'overlay-control-group timer-overlay-options');timerBox.hidden=true;timerBox.append(el('h4','Opciones del temporizador'));
 const timerGrid=el('div',undefined,'overlay-control-grid'),timerTitle=field(timerGrid,'Texto superior','timer_title','text'),timerFormat=field(timerGrid,'Formato del reloj','timer_format','select',[['auto','Automático'],['hms','Horas · minutos · segundos'],['ms','Minutos · segundos']]),timerDigitAnimation=field(timerGrid,'Movimiento al cambiar','timer_digit_animation','select',[['none','Sin movimiento'],['pulse','Pulso suave'],['slide','Deslizar'],['flip','Voltear cifras']]),timerAnimationSpeed=field(timerGrid,'Velocidad del movimiento','timer_animation_speed','range'),timerWarning=field(timerGrid,'Aviso visual en los últimos segundos','timer_warning_seconds'),timerGlow=field(timerGrid,'Brillo de los números','timer_glow','checkbox'),timerShowLabel=field(timerGrid,'Mostrar texto superior','timer_show_label','checkbox'),timerShowState=field(timerGrid,'Mostrar estado','timer_show_state','checkbox');timerAnimationSpeed.min=120;timerAnimationSpeed.max=1400;timerAnimationSpeed.step=40;timerWarning.min=0;timerWarning.max=3600;timerBox.append(timerGrid);controls.append(timerBox);
 const webcamBox=el('section',undefined,'overlay-control-group webcam-overlay-options');webcamBox.hidden=true;
 webcamBox.append(el('h4','Marco y etiquetas'));const webcamGrid=el('div',undefined,'overlay-control-grid');webcamBox.append(webcamGrid);controls.append(webcamBox);
 const webcamInputs=[field(webcamGrid,'Diseño del marco','frame_style','select',[['glow','Neón'],['double','Doble línea'],['corners','Esquinas']]),field(webcamGrid,'Grosor del marco','frame_width')];webcamInputs[1].min=1;webcamInputs[1].max=20;
 for(const [key,title] of [['primary','Etiqueta principal'],['secondary','Etiqueta secundaria']]){
  const group=el('div',undefined,'overlay-control-grid');webcamBox.append(el('h4',title),group);const prefix='label_'+key+'_';
  webcamInputs.push(field(group,'Mostrar etiqueta',prefix+'visible','checkbox'),field(group,'Texto',prefix+'text','text'),field(group,'Posición',prefix+'position','select',[['top-left','Arriba izquierda'],['top-right','Arriba derecha'],['bottom-left','Abajo izquierda'],['bottom-right','Abajo derecha'],['custom','Posición libre']]),field(group,'Color del texto',prefix+'color','color'),field(group,'Fondo de etiqueta',prefix+'background','color'));
  for(const [axis,title] of [['x','Horizontal (%)'],['y','Vertical (%)']]){const input=field(group,title,prefix+axis);input.min=0;input.max=100;webcamInputs.push(input);}
 }
 const pixelBox=el('section',undefined,'overlay-control-group pixel-reactor-controls');pixelBox.hidden=true;pixelBox.append(el('h4','Pixel Reactor'));
 const pixelGrid=el('div',undefined,'overlay-control-grid');pixelBox.append(pixelGrid);controls.append(pixelBox);
 const pixelInputs=[field(pixelGrid,'Modo','pixel_mode','select',[['equalizer','Ecualizador 8-bit'],['wave','Onda pixel'],['rain','Lluvia reactiva'],['aura','Aura pixel']]),field(pixelGrid,'Color principal','pixel_color','color'),field(pixelGrid,'Color secundario','pixel_secondary','color'),field(pixelGrid,'Sensibilidad','pixel_sensitivity','range'),field(pixelGrid,'Tamaño de píxel','pixel_size','range'),field(pixelGrid,'Movimiento','pixel_motion','select',[['system','Según el sistema'],['full','Animado'],['reduced','Reducido']])];pixelInputs[3].min=.5;pixelInputs[3].max=4;pixelInputs[3].step=.1;pixelInputs[4].min=3;pixelInputs[4].max=12;
 const timerDefaults={timer_title:'TIEMPO RESTANTE',timer_format:'hms',timer_warning_seconds:30,timer_show_label:true,timer_show_state:true,timer_digit_animation:'flip',timer_animation_speed:420,timer_glow:true};
 const webcamDefaults={frame_style:'glow',frame_width:8,label_primary_text:'TIKREADER',label_primary_visible:true,label_primary_position:'bottom-left',label_primary_x:0,label_primary_y:100,label_primary_color:'#132f3a',label_primary_background:'#5de0f1',label_secondary_text:'LIVE',label_secondary_visible:true,label_secondary_position:'top-right',label_secondary_x:100,label_secondary_y:0,label_secondary_color:'#132f3a',label_secondary_background:'#5de0f1'};
 const pixelDefaults={pixel_mode:'equalizer',pixel_color:'#65f2cf',pixel_secondary:'#ffcb69',pixel_sensitivity:1.8,pixel_size:6,pixel_motion:'system'};
 const normalizeSettings=(key,value)=>key==='timer'?{...timerDefaults,...value}:key==='webcam-frame'?{...webcamDefaults,...value}:key==='pixel-reactor'?{...pixelDefaults,...value}:value;
 const goalBox=el('section',undefined,'overlay-control-group');goalBox.hidden=true;controls.append(goalBox);
 const goalTitle=field(goalBox,'Título del objetivo','goal_title','text'),goalTarget=field(goalBox,'Meta','goal_target'),goalValue=field(goalBox,'Valor actual (objetivo personalizado)','goal_value'),goalGift=field(goalBox,'Nombre del regalo a contar','goal_gift','text');
 const goalSave=el('button','Guardar objetivo');goalSave.type='button';goalBox.append(goalSave);goalSave.onclick=async()=>{if(goalSave.disabled)return;if(!(window.I18n?.confirm??confirm)('¿Guardar este objetivo? El cambio se aplicará al overlay usado por tu programa de streaming.'))return;const key=selected;goalSave.disabled=true;try{await api(`/overlay-goals/${key}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:goalTitle.value,goal:Number(goalTarget.value),value:Number(goalValue.value),gift:goalGift.value})});status.textContent='Aplicado al overlay · objetivo guardado para la transmisión.'}catch(e){status.textContent=window.I18n?.t?.('No se aplicó el cambio. {error}',{error:e.message})??`No se aplicó el cambio. ${e.message}`}finally{goalSave.disabled=false}};
 async function loadGoal(key){goalBox.hidden=!/^(goal-|countdown-|gift-counter-)/.test(key);if(goalBox.hidden)return;const d=await api(`/overlay-goals/${key}`);if(selected!==key||editor.hidden)return;goalTitle.value=d.settings.title;goalTarget.value=d.settings.goal;goalValue.value=d.settings.value;goalGift.value=d.settings.gift;goalValue.parentElement.hidden=!key.includes('custom');goalGift.parentElement.hidden=!key.startsWith('gift-counter-')}
 const inputs=[theme,background,textColor,accent,border,font,fontSize,titleSize,canvasFormat,alignment,layout,animation,radius,opacity,maxItems,...Object.values(bools)],timerInputs=[timerTitle,timerFormat,timerDigitAnimation,timerAnimationSpeed,timerWarning,timerGlow,timerShowLabel,timerShowState];
 function read(){const out={};for(const input of [...inputs,...(selected==='timer'?timerInputs:selected==='webcam-frame'?webcamInputs:selected==='pixel-reactor'?pixelInputs:[])])out[input.dataset.key]=input.type==='checkbox'?input.checked:input.type==='number'||input.type==='range'?Number(input.value):input.value;return out}
 function fill(){for(const input of [...inputs,...(selected==='timer'?timerInputs:selected==='webcam-frame'?webcamInputs:selected==='pixel-reactor'?pixelInputs:[])]){const value=settings[input.dataset.key];if(input.type==='checkbox')input.checked=!!value;else if(value!==undefined)input.value=value}OverlayCanvas.apply(canvasFormat.value);markPreset()}
 function markPreset(){for(const b of presetGrid.children)b.classList.toggle('active',b.dataset.preset===theme.value)}
 function preview(){if(!selected||settingsPanel!==selected)return;const value=read();if(selected==='timer')gameControls.get('timer')?.applyOverlaySettings?.(value);frame.contentWindow?.postMessage({type:'widget-preview-settings',settings:value,goal:goalBox.hidden?null:{title:goalTitle.value,goal:Number(goalTarget.value),value:Number(goalValue.value),gift:goalGift.value}},location.origin)}
 function choosePreset(key){const p=presets[key];theme.value=key;[background.value,textColor.value,accent.value,border.value,opacity.value]=p;markPreset();preview();status.textContent=selected==='timer'?'Diseño en vista previa. Guarda para publicarlo.':'Estilo aplicado a la vista privada. Guarda para enviarlo al programa de streaming.'}
 for(const key of Object.keys(presets)){const b=el('button',undefined,'overlay-preset');b.type='button';b.dataset.preset=key;b.style.setProperty('--preset-bg',presets[key][0]);b.style.setProperty('--preset-fg',presets[key][1]);b.style.setProperty('--preset-accent',presets[key][2]);b.append(el('i'),el('span',presetLabels[key]));b.onclick=()=>choosePreset(key);presetGrid.append(b)}
 function updateStar(button,key){const active=favorites.has(key);button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',`${active?'Quitar de':'Añadir a'} favoritos: ${entries.get(key)}`);button.title=active?'Quitar de favoritos':'Añadir a favoritos';}
 function toggleFavorite(key,button){
  const wasFavorite=favorites.has(key),inFavorites=favoritesGrid.contains(button);
  if(wasFavorite)favorites.delete(key);else favorites.add(key);
  let saved=true;try{localStorage.setItem(favoriteStorage,JSON.stringify([...favorites]));}catch(_){saved=false;}
  window.dispatchEvent(new CustomEvent('tikreader:overlay-favorites',{detail:{count:favorites.size}}));
  renderFavorites();
  for(const star of grid.querySelectorAll('.overlay-favorite'))updateStar(star,star.dataset.key);
  if(inFavorites){const next=favoritesGrid.querySelector('.overlay-favorite')||$('overlay-favorites-title');next.focus({preventScroll:true});}
  $('overlay-catalog-status').textContent=`${entries.get(key)} ${wasFavorite?'quitado de':'añadido a'} favoritos.${saved?'':' No se pudo guardar en este navegador; se conservará mientras esta página siga abierta.'}`;
 }
 let activeCardPreview=null,previewRevealTimer=0;
 function stopCardPreview(cardOrFrame){
  const preview=cardOrFrame?.tagName==='IFRAME'?cardOrFrame:cardOrFrame?.querySelector?.('iframe');
  if(!preview)return;
  if(activeCardPreview===preview&&previewRevealTimer){clearTimeout(previewRevealTimer);previewRevealTimer=0;}
  if(activeCardPreview===preview)activeCardPreview=null;
  preview.dataset.previewActive='false';preview.dataset.previewLoaded='false';
  if(preview.parentElement){preview.parentElement.dataset.previewActive='false';preview.parentElement.dataset.previewReady='false';}
  const source=preview.getAttribute('src');
  if(source&&source!=='about:blank'){preview.dataset.previewSource=source;preview.src='about:blank';}
 }
 function activateCardPreview(card){
  const preview=card?.querySelector?.('iframe');
  if(!preview||document.hidden||card.hidden||preview.dataset.inViewport==='false'||!preview.dataset.previewSource)return;
  if(activeCardPreview===preview)return;
  if(activeCardPreview)stopCardPreview(activeCardPreview);
  preview.dataset.previewActive='true';preview.dataset.previewLoaded='false';
  if(preview.parentElement){preview.parentElement.dataset.previewActive='true';preview.parentElement.dataset.previewReady='false';}
  activeCardPreview=preview;preview.src=preview.dataset.previewSource;
 }
 const previewObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
   const view=entry.target;
   if(!view.isConnected){stopCardPreview(view);previewObserver.unobserve(view);continue;}
   const visible=entry.isIntersecting&&!document.hidden;
   if(view===frame){
    if(visible&&view.dataset.previewSource&&(!view.getAttribute('src')||view.getAttribute('src')==='about:blank'))view.src=view.dataset.previewSource;
    else if(!visible&&view.getAttribute('src')&&view.getAttribute('src')!=='about:blank'){view.dataset.previewSource=view.getAttribute('src');view.src='about:blank';}
   }else{
    view.dataset.inViewport=String(visible);
    if(!visible)stopCardPreview(view);
   }
  }
 });
 previewObserver.observe(frame);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&activeCardPreview)stopCardPreview(activeCardPreview);
  for(const view of [frame,...grid.querySelectorAll('iframe')]){
   if(document.hidden&&view.getAttribute('src')&&view.getAttribute('src')!=='about:blank'){
    view.dataset.previewSource=view.getAttribute('src');view.src='about:blank';
   }else if(!document.hidden){previewObserver.unobserve(view);previewObserver.observe(view);}
  }
 });
 function createCard(key,label,compact=false){
  const card=el('article',undefined,'overlay-card');card.dataset.key=key;card.classList.toggle('overlay-card-compact',compact);card.classList.toggle('selected',key===selected);
  const choose=el('button',undefined,'overlay-card-open');choose.type='button';choose.setAttribute('aria-label',`Configurar ${label}`);
  const viewport=el('span',undefined,compact?'overlay-favorite-symbol':'overlay-card-preview');if(compact){const section=sections.find(section=>section.parts.some(part=>part[2].some(item=>item[0]===key)));viewport.append(icon(section.icon));}else{
   const section=sections.find(section=>section.parts.some(part=>part[2].some(item=>item[0]===key)));
   const artwork=posterArtwork[key];
   const poster=el('span',undefined,'overlay-card-poster');poster.dataset.effect=key;poster.dataset.artwork=artwork?.icon||section?.icon||'spark';
   const mark=el('span',undefined,'overlay-card-poster-mark');mark.style.setProperty('--poster-hue',artwork?.hue??188);mark.append(icon(artwork?.icon||section?.icon||'spark'));
   poster.append(mark);
   const mini=el('iframe');mini.loading='lazy';mini.src='about:blank';mini.dataset.previewSource=key==='animation-energy-ring'?'/static/energy_ring_preview.html?preview=1&catalog=1':`/widget/${key}?preview=1&catalog=1`;mini.title=`Vista previa de ${label}`;mini.tabIndex=-1;mini.setAttribute('aria-hidden','true');mini.setAttribute('sandbox','allow-scripts allow-same-origin');mini.addEventListener('load',()=>{if(activeCardPreview!==mini||mini.dataset.previewActive!=='true'||mini.getAttribute('src')!==mini.dataset.previewSource)return;if(previewRevealTimer)clearTimeout(previewRevealTimer);previewRevealTimer=setTimeout(()=>{previewRevealTimer=0;if(activeCardPreview===mini&&mini.dataset.previewActive==='true'){mini.dataset.previewLoaded='true';viewport.dataset.previewReady='true';}},180);});viewport.append(poster,mini);previewObserver.observe(mini);card.addEventListener('pointerenter',()=>activateCardPreview(card));card.addEventListener('pointerleave',()=>stopCardPreview(card));card.addEventListener('focusin',()=>activateCardPreview(card));card.addEventListener('focusout',event=>{if(!event.relatedTarget||!card.contains(event.relatedTarget))stopCardPreview(card);});
  }
  const copy=el('span',undefined,'overlay-card-copy');copy.append(el('strong',label,'overlay-card-name'),el('span',describe(key),'overlay-card-description'),el('span','Configurar →','overlay-card-cta'));
  choose.append(viewport,copy);choose.onclick=()=>{returnKey=key;select(key,label,card);};
  const star=el('button',undefined,'overlay-favorite');star.type='button';star.dataset.key=key;star.append(icon('star'));updateStar(star,key);star.onclick=()=>toggleFavorite(key,star);
  card.append(choose,star);return card;
 }
 function renderFavorites(){
  if(activeCardPreview)stopCardPreview(activeCardPreview);
  favoritesGrid.replaceChildren();$('overlay-favorites-count').textContent=favorites.size?`${favorites.size} guardados`:'';
  if(!favorites.size){const empty=el('div',undefined,'overlay-favorites-empty');empty.append(icon('star'),el('p','Pulsa la estrella de un overlay para guardarlo aquí.'));favoritesGrid.append(empty);return;}
  for(const key of favorites)favoritesGrid.append(createCard(key,entries.get(key)));
 }
 function renderCategory(index){
  if(activeCardPreview)stopCardPreview(activeCardPreview);
  const section=sections[index];catalogMode=section.key;favoritesSection.hidden=true;resultsHeading.hidden=false;search.closest('.overlay-search').hidden=false;grid.hidden=false;
  $('overlay-results-title').textContent=section.title;$('overlay-results-description').textContent=section.description;
  $('overlay-results-count').textContent=`${section.parts.reduce((n,part)=>n+part[2].length,0)} overlays`;
  for(const view of grid.querySelectorAll('iframe'))previewObserver.unobserve(view);
  grid.replaceChildren();
  for(const [title,description,items] of section.parts){
    const group=el('section',undefined,'overlay-result-group'),heading=el('div',undefined,'overlay-group-heading'),headingTitle=el('h4',title);headingTitle.id=`overlay-group-${index}-${grid.children.length}`;group.setAttribute('aria-labelledby',headingTitle.id);heading.append(headingTitle,el('p',description));
    const cards=el('div',undefined,'overlay-card-grid');for(const [key,label] of items)cards.append(createCard(key,label));group.append(heading,cards);grid.append(group);
  }filterCards();
 }
 function filterCards(){const query=search.value.trim().toLocaleLowerCase('es');let visible=0;for(const card of grid.querySelectorAll('.overlay-card')){const show=!query||card.textContent.toLocaleLowerCase('es').includes(query);card.hidden=!show;if(!show&&activeCardPreview&&card.contains(activeCardPreview))stopCardPreview(activeCardPreview);if(show)visible++;}for(const group of grid.querySelectorAll('.overlay-result-group'))group.hidden=![...group.querySelectorAll('.overlay-card')].some(card=>!card.hidden);const total=sections.find(section=>section.key===catalogMode)?.parts.reduce((n,part)=>n+part[2].length,0)||0;$('overlay-results-count').textContent=query?`${visible} resultados`:`${total} overlays`;grid.dataset.empty=String(!visible);$('overlay-catalog-status').textContent=query&&!visible?'No hay overlays con ese nombre en esta sección. Prueba otra palabra.':'';}
 search.addEventListener('input',filterCards);
 function renderFavoritesView(){
  if(activeCardPreview)stopCardPreview(activeCardPreview);
  catalogMode='favorites';favoritesSection.hidden=false;resultsHeading.hidden=true;search.closest('.overlay-search').hidden=true;grid.hidden=true;
  $('overlay-favorites-title').textContent='Favoritos';renderFavorites();$('overlay-catalog-status').textContent=favorites.size?'Tus overlays guardados.':'Aún no tienes favoritos. Añádelos con la estrella desde Animaciones, Efectos, Herramientas o Metas.';
 }
 function showEditor(){if(activeCardPreview)stopCardPreview(activeCardPreview);catalog.hidden=true;editor.hidden=false;name.tabIndex=-1;name.focus({preventScroll:true});editor.scrollIntoView({block:'start',behavior:'auto'});}
 $('overlay-back').onclick=()=>{
  editor.hidden=true;catalog.hidden=false;
  const target=[...catalog.querySelectorAll('.overlay-card')].find(card=>card.dataset.key===returnKey)?.querySelector('.overlay-card-open')||(catalogMode==='favorites'?$('overlay-favorites-title'):$('overlay-results-title'));
  target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'auto'});
 };
 async function select(key,label,card,changingVariant=false){window.OverlayActivation?.hide();if(key==='voice-ripples'){window.Shell?.show('voice-ripples');return;}selected=key;returnKey=canonical(key);showVariants(key);settingsPanel='';form.inert=true;$('overlay-save').disabled=true;$('overlay-reset').disabled=true;OverlayCanvas.apply('horizontal');AnimationControls.select(key.startsWith('animation-')?key.slice(10):'');window.BuddiesControls?.select(key==='stream-buddies');window.SeasonalControls?.select(key.startsWith('seasonal-')?key.slice(9):'');window.EmojiControls?.select(key==='chat-emojis');window.UserInfoControls?.select(key==='user-info');showGameControls(key);for(const b of catalog.querySelectorAll('.overlay-card'))b.classList.toggle('selected',b.dataset.key===canonical(key));name.querySelector('.overlay-preview-title').textContent=entries.get(canonical(key));$('overlay-test-event').textContent='Repetir';if(!changingVariant)showEditor();const url=`${location.origin}/widget/${key}`;frame.src=key==='animation-energy-ring'?'/static/energy_ring_preview.html?preview=1':key==='point-drop'?`${url}?editor=1`:`${url}?preview=1`;OverlayCanvas.setTarget(`/widget/${key}`,{preview:key==='stream-buddies'});open.textContent='Pantalla completa';const loadId=++settingsLoadId,skipSettingsFetch=key.startsWith('animation-')||key==='user-info'||key==='chat-emojis'||key==='stream-buddies'||key.startsWith('seasonal-');loading.hidden=skipSettingsFetch;loadingStatus.textContent=skipSettingsFetch?'':'Cargando ajustes guardados...';status.textContent='';if(skipSettingsFetch){$('overlay-editor').scrollIntoView({block:'start'});return;}const isCurrent=()=>loadId===settingsLoadId&&selected===key&&!editor.hidden;try{const d=await api(`/widget-settings/${key}`);if(!isCurrent())return;settings=normalizeSettings(key,d.settings);settingsPanel=key;fill();form.inert=false;$('overlay-save').disabled=false;$('overlay-reset').disabled=false;await loadGoal(key);if(!isCurrent())return;preview();status.textContent=key==='point-drop'?'':key==='timer'?'Guarda el diseño para publicarlo en tu overlay.':'Vista previa privada · datos de ejemplo.';}catch(e){if(isCurrent())status.textContent=e.message}finally{if(loadId===settingsLoadId){loading.hidden=true;loadingStatus.textContent='';}}}
 frame.addEventListener('load',preview);form.addEventListener('input',()=>{preview();status.textContent=selected==='timer'?'Cambios sin guardar.':'Cambios sin guardar · la vista previa es privada.'});form.addEventListener('change',preview);theme.onchange=()=>presets[theme.value]?choosePreset(theme.value):markPreset();
 canvasFormat.onchange=()=>OverlayCanvas.apply(canvasFormat.value);
 form.onsubmit=async e=>{e.preventDefault();if(!selected||settingsPanel!==selected)return;const button=$('overlay-save');if(button.disabled)return;if(!(window.I18n?.confirm??confirm)('¿Guardar este estilo? Actualizará la configuración que recibe tu programa de streaming.'))return;button.disabled=true;try{const d=await api(`/widget-settings/${selected}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(read())});settings=normalizeSettings(selected,d.settings);fill();status.textContent='Aplicado al overlay · el programa de streaming recibirá esta configuración.'}catch(err){status.textContent=window.I18n?.t?.('No se aplicó el cambio. {error}',{error:err.message})??`No se aplicó el cambio. ${err.message}`}finally{button.disabled=false}};
 $('overlay-reset').onclick=async()=>{if(!selected||!(window.I18n?.confirm ?? confirm)('¿Restaurar el estilo predeterminado de este overlay?'))return;try{const d=await api(`/widget-settings/${selected}`,{method:'DELETE'});settings=normalizeSettings(selected,d.settings);fill();preview();status.textContent='Aplicado al overlay · estilo predeterminado restaurado para la transmisión.'}catch(e){status.textContent=e.message}};
 $('overlay-copy').onclick=async()=>{try{await navigator.clipboard.writeText(code.textContent);status.textContent=OverlayCanvas.current()==='vertical'?'URL 9:16 copiada.':'URL 16:9 copiada.'}catch(_){status.textContent='Selecciona y copia la dirección mostrada.'}};
 $('overlay-test-event').onclick=()=>{if(!selected)return;if(selected.startsWith('animation-'))frame.contentWindow?.postMessage({type:'animation-preview',command:'enqueue',settings:{}},location.origin);else{const source=frame.src;frame.src='about:blank';requestAnimationFrame(()=>{frame.src=source;});}status.textContent=selected.startsWith('seasonal-')?'Movimiento reiniciado únicamente en esta vista previa.':'Prueba reproducida únicamente en esta vista previa.';};
 window.addEventListener('tikreader:open-overlay',event=>{const key=event.detail?.key;if(!variants.has(key))return;const index=sections.findIndex(section=>section.parts.some(part=>part[2].some(item=>item[0]===canonical(key))));renderCategory(index);select(key,event.detail?.label||entries.get(canonical(key)));});
 window.addEventListener('tikreader:open-overlay-section',event=>{const section=event.detail?.section;editor.hidden=true;catalog.hidden=false;if(section==='favorites')renderFavoritesView();else{const index=sections.findIndex(item=>item.key===section);if(index<0)return;renderCategory(index);$('overlay-catalog-status').textContent=`Sección: ${sections[index].title}.`;}});
 renderFavorites();renderCategory(0);
})();
