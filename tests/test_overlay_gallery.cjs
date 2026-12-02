process.chdir(require('node:path').resolve(__dirname, '..'));
const fs=require('node:fs'),assert=require('node:assert/strict'),test=require('node:test');
const vm=require('node:vm');
const gallery=fs.readFileSync('web/static/overlay_gallery.js','utf8');
const shell=fs.readFileSync('web/static/shell.js','utf8');
const menuStyles=fs.readFileSync('web/static/live_refinement.css','utf8');
const sidebarStyles=fs.readFileSync('web/static/sidebar.css','utf8');
const galleryStyles=fs.readFileSync('web/static/overlay_gallery.css','utf8');
const widgetsRoute=fs.readFileSync('app/widget_routes.py','utf8');
const canvas=fs.readFileSync('web/static/overlay_canvas_controls.js','utf8');

test('point-drop runtime scripts share the refreshed cache version',()=>{
 const index=fs.readFileSync('web/templates/index.html','utf8'),widget=fs.readFileSync('web/templates/widget.html','utf8');
 for(const [source,script] of [[index,'live_games.js'],[index,'bank_editor.js'],[index,'piggy_bank.js'],[index,'overlay_gallery.js'],[index,'overlay_canvas_controls.js'],[widget,'piggy_bank.js'],[widget,'widgets.js']])
  assert.match(source,new RegExp(`/static/${script.replace('.','\\.')}\\?v=${['overlay_gallery.js','widgets.js'].includes(script)?'webcam-custom-1':'point-drop-6'}`),script);
 assert.match(index,/overlay_gallery\.css\?v=point-drop-6/);
});

test('preview actions use concise labels and editor action styling is responsive and focusable', () => {
 const index=fs.readFileSync('web/templates/index.html','utf8'),styles=fs.readFileSync('web/static/overlay_gallery.css','utf8');
 assert.match(index,/class="overlay-actions"[^>]*><a[^>]*>Pantalla completa<\/a><button[^>]*>Repetir<\/button><button[^>]*>Copiar URL<\/button>/);
 assert.match(gallery,/open\.textContent='Pantalla completa'/);
 assert.match(gallery,/\$\('overlay-test-event'\)\.textContent='Repetir'/);
 assert.match(canvas,/copy\.textContent='Copiar URL'/);
 assert.match(styles,/\.bank-editor-actions\{[^}]*display:grid[^}]*gap:\s*8px/s);
 assert.match(styles,/\.bank-editor-actions button:focus-visible/);
 assert.match(styles,/@media\(max-width:650px\)\{[^}]*\.overlay-actions/s);
});

test('empty overlay editor status is hidden without suppressing useful feedback', () => {
 const styles=fs.readFileSync('web/static/overlay_gallery.css','utf8');
 assert.ok(styles.includes('.overlay-editor>#overlay-gallery-status:empty{display:none!important}'));
 assert.ok(styles.includes('.overlay-editor>#overlay-gallery-status{')&&styles.includes('background:#09151adf'));
 assert.doesNotMatch(styles,/\.overlay-editor>#overlay-gallery-status\{[^}]*position:\s*sticky|\.overlay-editor>#overlay-gallery-status\{[^}]*bottom:/s);
 assert.ok(styles.includes('.piggy-editor .bank-editor-placement>label[hidden]{display:none!important}'));
});

test('overlay control selection clears stale status without intro notices',()=>{
 const controls=['seasonal_controls.js','emoji_controls.js','user_info_controls.js','stream_buddies_controls.js','overlay_animation_controls.js'];
 for(const file of controls){
  const source=fs.readFileSync(`web/static/${file}`,'utf8');
  const select=source.slice(source.indexOf('async function select('));
  assert.match(select,/\$\('overlay-gallery-status'\)\.textContent\s*=\s*''/);
  assert.doesNotMatch(select,/overlay-gallery-status'\)\.textContent\s*=\s*['"`][^'"`]*(?:Vista privada|Vista previa privada|personajes por colección|emojis de ejemplo|usuario de ejemplo)/);
 }
});

test('overlay navigation exposes the built-in and user package destinations',()=>{
 for(const label of ['Animaciones','Efectos','Herramientas','Metas','Favoritos','Mis overlays','Mis animaciones'])assert.match(shell,new RegExp(`"${label}"`));
 for(const key of ['animations','effects','tools','goals'])assert.match(gallery,new RegExp(`key:'${key}'`));
 const start=shell.indexOf(' const overlaySections='),end=shell.indexOf(' function focusDestination');
 assert.ok(start>=0&&end>start,'the authored route resolver must be present');
 const resolveRoute=vm.runInNewContext(`${shell.slice(start,end)};resolveRoute`,{
  views:new Map(['overlay-gallery','alerts','custom-overlays'].map(key=>[key,{}])),destinationLabels:new Map(),window:{}
 });
 for(const [key,viewKey,activeKey,section] of [
  ['overlay-gallery','overlay-gallery','overlay-favorites','favorites'],
  ...['favorites','animations','effects','tools','goals'].map(section=>[`overlay-${section}`,'overlay-gallery',`overlay-${section}`,section]),
  ['overlay-custom','custom-overlays','overlay-custom',''],
  ['overlay-my-animations','alerts','overlay-my-animations',''],
  ['animation-studio','alerts','overlay-my-animations','']
 ]){
  const route=resolveRoute(key);
  assert.ok(route,`${key} is a known destination`);
  assert.equal(route.key,key,'aliases retain their URL identity');
  assert.equal(route.viewKey,viewKey,key);
  assert.equal(route.activeKey,activeKey,key);
  assert.equal(route.overlaySection,section,key);
 }
 assert.match(gallery,/section==='favorites'\)renderFavoritesView/);
});

test('piggy bank editor hides general appearance controls and keeps its preview portrait on mobile',()=>{
 assert.match(gallery,/if\(piggy\)form\.hidden=true/);
 assert.doesNotMatch(gallery,/piggySidebar\.append\(gameHost,form\)/);
 assert.match(galleryStyles,/\.piggy-editor \.overlay-screen\{[^}]*aspect-ratio:4\/5!important/s);
 assert.doesNotMatch(galleryStyles,/\.piggy-editor \.overlay-screen\{[^}]*aspect-ratio:1;/s);
});

test('point-drop registration stays in the gallery and preserves its iframe-only scene',async()=>{
 const index=fs.readFileSync('web/templates/index.html','utf8'),games=fs.readFileSync('web/static/live_games.js','utf8'),animation=fs.readFileSync('web/static/overlay_animation_controls.js','utf8');
 class Node{
  constructor(name=''){this.name=name;this.children=[];this.dataset={};this.hidden=false;this.classList={add(){},toggle(){}};this.parentNode=null;}
  append(...nodes){for(const node of nodes){node.parentNode?.remove?.(node);node.parentNode=this;this.children.push(node);}}
  before(...nodes){for(const node of nodes){node.parentNode?.remove?.(node);node.parentNode=this.parentNode;this.parentNode?.children.push(node);}}
  insertBefore(node){this.append(node);}
  remove(node){this.children=this.children.filter(child=>child!==node);if(node)node.parentNode=null;}
  removeAttribute(){}
  setAttribute(){}
  replaceWith(node){this.replacedBy=node;}
  querySelector(selector){return this.queries?.[selector]||null;}
  querySelectorAll(selector){return selector==='.overlay-control-group'?this.matches||[]:[];}
 }
 const dynamicMount=new Node('dynamic-mount'),config=new Node('config'),gameHost=new Node('game-host'),arena=new Node('drop-arena');
 const registry=index.match(/<script id="operator-view-registry">([\s\S]*?)<\/script>/)[1];
 const section=games.match(/const section = \(key, kicker, title, copy\) => \{[\s\S]*?return node; \};/)[0];
 const shellViews=shell.slice(shell.indexOf(' const views=new Map();'),shell.indexOf(' const panes='));
 const viewContext={window:{},document:{getElementById:()=>dynamicMount},dynamicMount,config,pendingRoute:null,currentRoute:null,show(){},el:(tag,text,className)=>new Node(className||tag)};
 const dropNode=vm.runInNewContext(`${registry}; ${section}; section('point-drop','MINIJUEGO','Caída de puntos','');`,viewContext);
 const heading=new Node('h2'),hero=new Node('live-tool-hero');hero.queries={h2:heading};dropNode.queries={'.live-tool-hero':hero,'.drop-arena':arena};
 const gameControls=new Map(),registration=gallery.match(/window\.OverlayGallery=\{registerGameControls\(key,node\)\{[\s\S]*?\}\};/)[0];
 const galleryContext={window:viewContext.window,el:viewContext.el,gameControls,gameHost,selected:'',dropNode,showGameControls(){}};
 vm.runInNewContext(`${registration}; window.OverlayGallery.registerGameControls('point-drop',dropNode);`,galleryContext);
 vm.runInNewContext(`${shellViews}; window.OperatorViewRegistry.connect((key,node)=>views.get(key)===node?node:registerView(key,node));`,viewContext);

 const form=new Node('overlay-style-form'),status=new Node('overlay-gallery-status'),animationHost=new Node('animation-controls');
 const animationStart=animation.indexOf('async function select(key){'),animationEnd=animation.indexOf('\n return {select};',animationStart),animationSelect=animation.slice(animationStart,animationEnd);
 const animationContext={OverlayActivation:{show(){},hide(){}},inputs:{enabled:{}},document:{getElementById:id=>id==='overlay-style-form'?form:status},$:id=>id==='overlay-style-form'?form:status,host:animationHost,selected:'',ready:false,loaded:false};
 const selectAnimation=vm.runInNewContext(`${animationSelect}; select`,animationContext);
 const editor=new Node('overlay-editor'),workbench=new Node('workbench'),stage=new Node('stage'),piggySidebar=new Node('piggy-sidebar');editor.queries={'.overlay-workbench':workbench};
 const controlGroups=[new Node(),new Node()],controls=new Node('controls'),styleSection=new Node('style-section');controls.queries={'.overlay-style-section':styleSection};controls.matches=controlGroups;
 const label=()=>({closest:()=>({querySelector:()=>({textContent:''})})}),font=label(),fontSize=label(),titleSize=label();
 const nodes={'overlay-editor':editor,'overlay-source-resolution':new Node(),'overlay-gallery-status':status};
 const frame=new Node('iframe'),context={gameControls,gameHost,appearance:new Node('appearance'),workbench,stage,sourceActions:new Node(),code:new Node(),sourceResolution:new Node(),editorCopy:{textContent:''},defaultEditorCopy:'',piggySidebar,frame,controls,webcamBox:new Node(),timerBox:new Node(),styleHeading:{textContent:''},colorSection:{querySelector:()=>({textContent:''})},layoutSection:{querySelector:()=>({textContent:''})},font,fontSize,titleSize,$:id=>nodes[id],form,selected:'point-drop'};
 const showFunctionSource=gallery.match(/function showGameControls\(key\)\{[\s\S]*?\n \}/)[0];
 const showPointDrop=vm.runInNewContext(`${showFunctionSource}; showGameControls`,context);
 const selectPos=gallery.indexOf('async function select(key',showFunctionSource.length),showAt=gallery.indexOf('showGameControls(key)',selectPos),animationAt=gallery.indexOf('AnimationControls.select(',selectPos);
 for(const action of showAt<animationAt?['gallery','animation']:['animation','gallery']){
  if(action==='gallery')showPointDrop('point-drop');
  else await selectAnimation('');
 }
 assert.deepEqual({
  controlsRemainInGallery:dropNode.parentNode===gameHost,
  genericStyleFormVisible:!form.hidden,
  visibleScenes:Number(!frame.hidden)+Number(!arena.hidden),
 },{controlsRemainInGallery:true,genericStyleFormVisible:false,visibleScenes:1});
});

test('overlay submenu offers favorites and animations as independent destinations',()=>{
 const submenu=shell.match(/["']overlay-gallery["']\s*,\s*\[([\s\S]*?)\]\s*\]/);
 assert.ok(submenu, 'the overlay navigation submenu must exist');
 const destinations=[...submenu[1].matchAll(/["'](overlay-[\w-]+)["']/g)].map(([,key])=>key);
 assert.ok(destinations.includes('overlay-favorites'), 'favorites must be a direct overlay destination');
 assert.ok(destinations.includes('overlay-animations'), 'animations must be a direct overlay destination');
 assert.ok(shell.includes("key.startsWith('overlay-')"));
 assert.ok(shell.includes('overlaySection=key.slice(8)'));
});

test('every server overlay appears in the categorized gallery',()=>{
 const block=widgetsRoute.split('WIDGET_PANELS = {')[1].split('}')[0];
 const panels=[...block.matchAll(/["']([^"']+)["']/g)].map(x=>x[1]);
 for(const panel of panels)assert.match(gallery,new RegExp(`\\['${panel.replaceAll('-','\\-')}'\\s*,`),panel);
});

test('overlay personalization is inline without a duplicate settings shortcut',()=>{
 const template=fs.readFileSync('web/templates/index.html','utf8');
 assert.ok(!gallery.includes('showModal'));
 assert.doesNotMatch(template,/widget_customizer\.js/);
 assert.match(gallery,/overlay-style-form/);
});

test('overlay catalog offers search and a private replay control',()=>{
 const template=fs.readFileSync('web/templates/index.html','utf8');
 assert.match(template,/id="overlay-search"/);
 assert.match(template,/id="overlay-test-event"/);
 assert.match(gallery,/function filterCards\(\)/);
 assert.match(gallery,/Prueba reproducida únicamente en esta vista previa/);
});

test('Herramientas gallery contains one microphone effects preview card',()=>{
 const groups=gallery.match(/const groups=(\[[\s\S]*?\n \]);/)[1];
 const sections=gallery.match(/const sections=(\[[\s\S]*?\n \]);/)[1];
 const authored=JSON.parse(vm.runInNewContext(`JSON.stringify((()=>{const groups=${groups};return ${sections}})())`));
 const tools=authored.find(section=>section.key==='tools');
 assert.deepEqual(tools.parts,[['Audio en vivo','Personaliza la respuesta visual al sonido de tu micrófono.',[['voice-ripples','Efectos de micrófono']]]]);
 const render=gallery.match(/function renderCategory\(index\)\{[\s\S]*?\n \}/)[0];
 const createCard=gallery.match(/function createCard\(key,label,compact=false\)\{[\s\S]*?\n \}/)[0];
 assert.match(render,/cards\.append\(createCard\(key,label\)\)/);
 assert.match(createCard,/mini\.dataset\.previewSource=.*`\/widget\/\$\{key\}\?preview=1&catalog=1`/);
});

test('catalog cards animate only while hovered or focused, one at a time',()=>{
 const cardSource=gallery.match(/let activeCardPreview=null,previewRevealTimer=0;[\s\S]*?function createCard\(key,label,compact=false\)\{[\s\S]*?\n \}/);
 const cardStyles=fs.readFileSync('web/static/overlay_gallery.css','utf8');
 assert.ok(cardSource,'card preview lifecycle helpers should be present beside createCard');
 function makeNode(tag='div',text,cls){
  const attrs={},node={tagName:tag.toUpperCase(),textContent:text,className:cls||'',dataset:{},children:[],handlers:{},style:{setProperty(){}},classList:{toggle(){},add(){}},append(...children){for(const child of children){child.parentNode=this;child.parentElement=this;this.children.push(child);}},setAttribute(key,value){attrs[key]=value;},getAttribute(key){return attrs[key]??null;},addEventListener(name,handler){this.handlers[name]=handler;},querySelector(selector){const find=node=>{if(selector==='iframe'&&node.tagName==='IFRAME')return node;if(selector.startsWith('.')&&node.className.split(' ').includes(selector.slice(1)))return node;return node.children.map(find).find(Boolean);};return this.children.map(find).find(Boolean)||null;},contains(child){return this===child||this.children.some(node=>node===child||node.contains?.(child));}};
  Object.defineProperty(node,'src',{get(){return attrs.src??'';},set(value){attrs.src=value;}});
  return node;
 }
 const pendingTimers=new Map();let nextTimer=0;const frame=makeNode('iframe'),document={hidden:false,addEventListener(){}},artworkSource=gallery.match(/const posterArtwork=({[\s\S]*?\n });/)[1],posterArtwork=vm.runInNewContext(`(${artworkSource})`),context={document,IntersectionObserver:class{observe(){}unobserve(){}},frame,grid:{querySelectorAll(){return[];}},el:makeNode,icon:()=>makeNode('svg'),describe:key=>key,selected:'',sections:[],posterArtwork,entries:new Map(),updateStar(){},toggleFavorite(){},select(){},returnKey:'',setTimeout(fn){const id=++nextTimer;pendingTimers.set(id,fn);return id;},clearTimeout(id){pendingTimers.delete(id);},flushPreviewReveal(){for(const [id,fn] of [...pendingTimers]){pendingTimers.delete(id);fn();}}};
 const cards=vm.runInNewContext(`${cardSource[0]};[createCard('gift-surprise','Gift'),createCard('like-burst','Like')]`,context);
 const [first,second]=cards,firstPreview=first.querySelector('iframe'),secondPreview=second.querySelector('iframe'),firstViewport=first.children[0].children[0],secondViewport=second.children[0].children[0];
 assert.ok(firstViewport.querySelector('.overlay-card-poster'));
 assert.ok(secondViewport.querySelector('.overlay-card-poster'));
 assert.match(cardStyles,/\.overlay-card-preview\[data-preview-ready="true"\] \.overlay-card-poster/);
 assert.equal(firstPreview.src,'about:blank');assert.equal(secondPreview.src,'about:blank');
 first.handlers.pointerenter();
 assert.equal(firstPreview.src,'/widget/gift-surprise?preview=1&catalog=1');
 assert.equal(firstViewport.dataset.previewReady,'false');
 firstPreview.handlers.load();assert.equal(firstViewport.dataset.previewReady,'false');context.flushPreviewReveal();
 assert.equal(firstViewport.dataset.previewReady,'true');assert.equal(firstPreview.dataset.previewLoaded,'true');
 assert.equal(secondPreview.src,'about:blank');
 second.handlers.focusin();
 assert.equal(firstPreview.src,'about:blank');
 assert.equal(firstViewport.dataset.previewActive,'false');
 assert.equal(firstViewport.dataset.previewReady,'false');
 assert.equal(secondPreview.src,'/widget/like-burst?preview=1&catalog=1');
 second.handlers.pointerleave();
 assert.equal(secondPreview.src,'about:blank');
 assert.equal(secondViewport.dataset.previewActive,'false');
 context.document.hidden=true;first.handlers.pointerenter();
 assert.equal(firstPreview.src,'about:blank');
 context.document.hidden=false;firstPreview.dataset.inViewport='false';first.handlers.pointerenter();
 assert.equal(firstPreview.src,'about:blank');
 assert.match(gallery,/view\.dataset\.inViewport=String\(visible\)/);
 assert.match(gallery,/if\(document\.hidden&&activeCardPreview\)stopCardPreview\(activeCardPreview\)/);
});

test('Favorites cards use the same full preview as category cards',()=>{
 const renderFavorites=gallery.match(/function renderFavorites\(\)\{[\s\S]*?\n \}/)[0];
 assert.match(renderFavorites,/createCard\(key,entries\.get\(key\)\)/);
});

test('every Efectos card maps to distinct static artwork that survives iframe loading',()=>{
 const groups=gallery.match(/const groups=(\[[\s\S]*?\n \]);/)[1],sections=gallery.match(/const sections=(\[[\s\S]*?\n \]);/)[1];
 const effectKeys=vm.runInNewContext(`(()=>{const groups=${groups};const sections=${sections};return sections.find(section=>section.key==='effects').parts.flatMap(part=>part[2].map(([key])=>key))})()`);
 const artSource=gallery.match(/const posterArtwork=({[\s\S]*?\n });/);
 assert.ok(artSource,'every effect must declare its own poster artwork');
 const artwork=JSON.parse(vm.runInNewContext(`JSON.stringify(${artSource[1]})`));
 assert.deepEqual([...Object.keys(artwork)].sort(),[...effectKeys].sort());
 assert.equal(new Set(effectKeys.map(key=>`${artwork[key].icon}:${artwork[key].hue}`)).size,effectKeys.length);
 assert.match(gallery,/poster\.dataset\.artwork=artwork\?\.icon/);
 assert.match(gallery,/mark\.style\.setProperty\('--poster-hue'/);
 assert.doesNotMatch(gallery,/Muestra estática/);
 assert.match(gallery,/previewRevealTimer/);
 assert.match(gallery,/mini\.addEventListener\('load'/);
 const styles=fs.readFileSync('web/static/overlay_gallery.css','utf8');
 assert.match(styles,/\.overlay-card-preview\[data-preview-ready="true"\] \.overlay-card-poster/);
 assert.match(styles,/iframe\[data-preview-active="true"\]\[data-preview-loaded="true"\]/);
});

test('catalog sizing resets widget, environment, microphone, and fountain card iframes only when flagged',()=>{
 const generic=fs.readFileSync('web/static/widgets.js','utf8');
 const seasonal=fs.readFileSync('web/static/seasonal_overlay.js','utf8');
 const rainOriginal=fs.readFileSync('web/static/rain_original.js','utf8');
 const voiceRipple=fs.readFileSync('web/static/voice_ripple_widget.js','utf8');
 const likeFountain=fs.readFileSync('web/static/like_fountain.js','utf8');
 assert.match(generic,/catalog=params\.has\('catalog'\)/);
 for(const [name,source] of [['generic widget',generic],['seasonal canvas',seasonal],['original-rain widget',rainOriginal],['microphone widget',voiceRipple],['like fountain',likeFountain]]){
  assert.match(source,/if\(catalog&&window\.frameElement\?\.style\)window\.frameElement\.style\.transform='none'/,name);
 }
});

test('microphone effects preview card dispatches its panel route',async()=>{
 const dispatches=[],elements=new Map();
 const selectSource=gallery.match(/async function select\(key,label,card,changingVariant=false\)\{[^\n]+/)[0];
 const selectContext={window:{Shell:{show:key=>dispatches.push(key)}},selected:'',canonical:key=>key,showVariants(){},settingsPanel:'',form:{inert:false},
  $:id=>{if(!elements.has(id))elements.set(id,{disabled:false,textContent:'',scrollIntoView(){}});return elements.get(id);},
  OverlayCanvas:{apply(){},setTarget(){}},AnimationControls:{select(){}},showGameControls(){},catalog:{querySelectorAll:()=>[]},
  entries:new Map([['voice-ripples','Efectos de micrófono']]),name:{textContent:''},location:{origin:'http://localhost'},frame:{},open:{},status:{},editor:{hidden:false},
  showEditor(){},api:async()=>{throw new Error('No preview settings are needed for this route.')}};
 const select=vm.runInNewContext(`${selectSource};select`,selectContext);
 function makeNode(tag,text,cls){return{tag,textContent:text,className:cls,dataset:{},children:[],style:{setProperty(){}},classList:{toggle(){}},append(...nodes){this.children.push(...nodes);},setAttribute(){},addEventListener(){}};}
 let pending;
 const createCard=gallery.match(/function createCard\(key,label,compact=false\)\{[\s\S]*?\n \}/)[0];
 const card=vm.runInNewContext(`${createCard};createCard('voice-ripples','Efectos de micrófono')`,{
  el:makeNode,icon:()=>makeNode('svg'),selected:'',posterArtwork:{},previewObserver:{observe(){}},describe:()=> 'Efectos que responden a tu voz.',
  sections:[],updateStar(){},toggleFavorite(){},select:(...args)=>{pending=select(...args);},
 });
 await card.children[0].onclick();await pending;
 assert.deepEqual(dispatches,['voice-ripples']);
});

test('point-drop editor gives action feedback and refreshes its embedded widget',()=>{
 const games=fs.readFileSync('web/static/live_games.js','utf8');
 const widgets=fs.readFileSync('web/static/widgets.js','utf8');
 assert.doesNotMatch(gallery,/Alcancía en directo · los botones depositan regalos en el overlay\./);
 assert.match(games,/widget-point-drop-refresh/);
 assert.match(widgets,/widget-point-drop-refresh/);
 assert.match(games,/error\.message==='Emisión silenciada'\?'Activa la emisión para lanzar regalos\.'/);
 assert.match(games,/runDropAction\(pending,action\)/);
 for(const message of ['Guardando configuración…','Configuración guardada.','Enviando rosa de ejemplo…','Rosa de ejemplo enviada a la alcancía.','Iniciando lluvia…','Lluvia completada:','Vaciando alcancía…','Alcancía vacía y marcador reiniciado.'])assert.ok(games.includes(message),`Missing point-drop feedback: ${message}`);
 assert.match(games,/control\.disabled=true/);
});

test('point-drop synchronization accepts bank updates without runtime reference errors',async()=>{
 const games=fs.readFileSync('web/static/live_games.js','utf8'),start=games.indexOf('async function syncGames(){'),end=games.indexOf('\n  }',start)+4;
 assert.ok(start>=0&&end>start,'syncGames is present');
 const syncGames=games.slice(start,end),hydrateStart=games.indexOf('function hydrateBankState('),hydrateEnd=games.indexOf('\n  function applyInitialBankState',hydrateStart),hydrate=games.slice(hydrateStart,hydrateEnd),context={
  document:{hidden:false,activeElement:null},wheel:{hidden:false},drop:{hidden:false},gamesBusy:false,
  overlayCall:async()=>({wheel:{serial:0},drop:{shapes:[],bank:'pato',score:1,size:64,events:[]}}),
   window:{PiggyBank:{models:Object.fromEntries(['cochito','cochita','pato','oso','perro','gato','custom'].map(key=>[key,{}])),setShapes(){},prepare(_piggy,bank){this.bank=bank;},setSize(){}},dispatchEvent(event){this.lastHydration=event;}},
  CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail;}},
  spinning:false,wheelSerial:0,bankSelect:{value:'cochito'},piggy:{},dropActionBusy:false,bankStateRevision:0,
  bankState:{custom_bank_asset:null,bank_position:{x:50,y:50},bank_scale:100,entry_point:{x:50,y:16}},
  total:0,score:{textContent:''},sizePending:false,sizeSending:false,dropSize:{value:32},
  arena:{querySelectorAll(){return[];}},settledCoins:0,showDeposit(){},configNote:{textContent:''}
 };
 const publishStart=games.indexOf('function publishBankHydration('),publishEnd=games.indexOf('\n  function applyInitialBankState',publishStart),publish=games.slice(publishStart,publishEnd);
 await vm.runInNewContext(`${hydrate};${publish};${syncGames}; syncGames()`,context);
 assert.equal(context.configNote.textContent,'');
 assert.equal(context.bankSelect.value,'pato');
 assert.equal(context.window.PiggyBank.bank,'pato');
 assert.equal(context.window.lastHydration.type,'point-drop-bank-hydrated');
 assert.equal(context.window.lastHydration.detail.bank,'pato');
});

test('best gift and best streak use different ranking values',()=>{
 const widgets=fs.readFileSync('web/static/widgets.js','utf8');
 assert.match(widgets,/byGift=.*diamonds/);
 assert.match(widgets,/byStreak=.*count/);
});

test('timer controls live inside the overlay editor instead of the production menu',()=>{
 const games=fs.readFileSync('web/static/live_games.js','utf8');
 const gamesCss=fs.readFileSync('web/static/live_games.css','utf8');
 assert.doesNotMatch(shell,/"Temporizador",\s*"timer-control"/);
 assert.match(games,/registerGameControls\('timer',timer\)/);
 assert.match(games,/timer\.applyOverlaySettings=applyTimerStyle/);
 assert.match(gallery,/timer-overlay-options/);
 for(const key of ['timer_title','timer_format','timer_warning_seconds','timer_show_label','timer_show_state','timer_digit_animation','timer_animation_speed','timer_glow'])assert.match(gallery,new RegExp(key));
 assert.match(gallery,/appearance\.hidden=!active\|\|piggy\|\|timer/);
 assert.match(gallery,/node\.insertBefore\(form,configuration\)/);
 assert.match(gallery,/timerSource\.append\(sourceActions,code,sourceResolution\)/);
 assert.match(gamesCss,/\.timer-editor \.overlay-workbench\{display:none\}/);
});

test('every overlay editor offers PC and celular canvas formats',()=>{
 assert.match(canvas,/PC horizontal \(16:9\)/);
 assert.match(canvas,/Celular vertical \(9:16\)/);
 assert.match(gallery,/canvas_format/);
 assert.match(widgetsRoute,/canvas_format="horizontal"/);
 for(const file of ['overlay_animation_controls.js','stream_buddies_controls.js','seasonal_controls.js','emoji_controls.js','user_info_controls.js']){
  assert.match(fs.readFileSync('web/static/'+file,'utf8'),/OverlayCanvas/);
 }
});

test('copied overlay URL follows the selected canvas format',()=>{
 const stage={dataset:{}};
 const screen={dataset:{},closest:selector=>selector==='.overlay-stage'?stage:null};
 const nodes={
  'overlay-preview':{closest:()=>screen},
  'overlay-selected-url':{textContent:''},
  'overlay-open':{href:''},
  'overlay-copy':{textContent:''},
  'overlay-source-resolution':{textContent:''},
 };
 const window={location:{origin:'http://localhost:5000'}};
 const document={getElementById:id=>nodes[id]||null,querySelector:()=>null};
 vm.runInNewContext(
  fs.readFileSync('web/static/overlay_url.js','utf8')+'\n'+canvas,
  {window,document,URL}
 );
 window.OverlayCanvas.setTarget('/widget/chat');
 window.OverlayCanvas.apply('horizontal');
 let copied=new URL(nodes['overlay-selected-url'].textContent);
 assert.equal(copied.searchParams.get('canvas_format'),'horizontal');
 assert.equal(copied.hash,'#tikreader.local');
 window.OverlayCanvas.apply('vertical');
 assert.equal(screen.dataset.canvasFormat,'vertical');
 assert.equal(stage.dataset.canvasFormat,'vertical');
 copied=new URL(nodes['overlay-selected-url'].textContent);
 assert.equal(copied.searchParams.get('canvas_format'),'vertical');
 assert.equal(new URL(nodes['overlay-open'].href).searchParams.get('canvas_format'),'vertical');
 assert.equal(nodes['overlay-copy'].textContent,'Copiar URL');
 window.OverlayCanvas.setTarget('/widget/stream-buddies',{preview:true});
 const previewUrl=new URL(nodes['overlay-open'].href);
 assert.equal(previewUrl.searchParams.get('canvas_format'),'vertical');
 assert.equal(previewUrl.searchParams.get('preview'),'1');
});

test('effects catalog includes every ambient renderer',()=>{
 for(const key of ['fireflies','aurora','fog','embers','stars','petals','bubbles','digital-rain']){
  assert.match(gallery,new RegExp(`seasonal-${key}`),key);
 }
 const renderer=fs.readFileSync('web/static/seasonal_overlay.js','utf8');
 for(const key of ['fireflies','aurora','fog','embers','stars','petals','bubbles','digital-rain'])assert.match(renderer,new RegExp(`kind==='${key}'`),key);
});

test('bubble editor exposes separate body and reflection colors',()=>{
 const controls=fs.readFileSync('web/static/seasonal_controls.js','utf8');
 const renderer=fs.readFileSync('web/static/seasonal_overlay.js','utf8');
 assert.match(controls,/active==='bubbles'\?'Color de la burbuja':'Color principal'/);
 assert.match(controls,/active==='bubbles'\?'Color del reflejo':'Color secundario'/);
 assert.match(renderer,/body=settings\.primary_color,reflection=settings\.secondary_color/);
 assert.match(renderer,/rgba\(reflection,\.88\)/);
 assert.match(renderer,/rgba\(body,\.3\)/);
});

test('fog renderer builds organic depth layers instead of flat ellipses',()=>{
 const controls=fs.readFileSync('web/static/seasonal_controls.js','utf8');
 const renderer=fs.readFileSync('web/static/seasonal_overlay.js','utf8');
 assert.match(renderer,/fogLayers/);
 assert.match(renderer,/createImageData\(sw,sh\)/);
 assert.match(renderer,/const octaves=/);
 assert.match(renderer,/bankHeight/);
 assert.match(renderer,/globalCompositeOperation='source-over'/);
 assert.match(renderer,/1000\/30/);
 assert.match(renderer,/fogQuality/);
 assert.match(renderer,/dt\/\.7/);
 assert.match(renderer,/fog_clear_zone/);
 assert.match(controls,/Niebla baja/);
 assert.match(controls,/Niebla envolvente/);
 assert.match(controls,/Bruma cinematográfica/);
 assert.match(controls,/Mantener despejado/);
 assert.match(controls,/Densidad de la niebla/);
 assert.match(controls,/Hacia la izquierda/);
 assert.match(controls,/Visible en transmisión/);
 assert.match(controls,/Color de la niebla/);
 assert.match(controls,/Color de iluminación/);
 assert.match(controls,/values\.wind=0/);
 assert.match(controls,/inputs\.speed\.disabled/);
 assert.doesNotMatch(controls,/Probar ambiente/);
 assert.match(gallery,/selected\.startsWith\('seasonal-'\)\?'Movimiento reiniciado únicamente en esta vista previa\.'/);
});

test('webcam editor exposes relevant controls and frame styles consume corner settings',()=>{
 const css=fs.readFileSync('web/static/widgets.css','utf8');
 assert.match(gallery,/webcam-overlay-options/);assert.match(gallery,/Posición libre/);
 assert.match(gallery,/applicable.has\(input.dataset.key\)/);
 assert.match(css,/border-radius:var\(--widget-radius\);opacity:var\(--frame-opacity/);
 for(const style of ['double','corners'])assert.ok(css.includes('[data-frame-style='+style+']'));
});

test('webcam fill populates specialized controls from normalized settings',()=>{
 const source=gallery.match(/function fill\(\)\{[^\n]+/)[0];
 const text={dataset:{key:'label_primary_text'},type:'text',value:''},visible={dataset:{key:'label_primary_visible'},type:'checkbox',checked:false};
 const context={inputs:[],timerInputs:[],webcamInputs:[text,visible],selected:'webcam-frame',settings:{label_primary_text:'TIKREADER',label_primary_visible:true},OverlayCanvas:{apply(){}},canvasFormat:{value:'horizontal'},markPreset(){}};
 vm.runInNewContext(source+';fill()',context);assert.equal(text.value,'TIKREADER');assert.equal(visible.checked,true);
});
