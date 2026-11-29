(()=>{
 'use strict';
 const config=JSON.parse(document.getElementById('buddies-config').textContent),stage=document.getElementById('buddies');
 const charactersById=new Map(config.characters.map(character=>[character.id,character]));
 const params=new URLSearchParams(location.search),preview=params.get('preview')==='1',catalog=params.has('catalog'),actors=new Map();
 const later=globalThis.setTimeout||globalThis.setInterval,clearLater=globalThis.clearTimeout||globalThis.clearInterval||(()=>{}),cancelFrame=globalThis.cancelAnimationFrame||(()=>{});
 let settings=config.settings,spokenNameMode=preview?readStoredTtsNameMode():config.tts_name_mode||'account',session=null,last=0,demoTick=0,staleAt=performance.now(),demoOrder=[],paused=document.hidden,frameId=0,pollTimer=0,demoTimer=0,livePush=false,renderedCatalog=false;
 let previewDirection='';
 function pool(){return config.characters.filter(c=>settings.theme==='todos'||c.theme===settings.theme);}
 function resolveTtsNameMode(value){
  let preferences={};try{const saved=typeof value==='string'?JSON.parse(value):value;if(saved&&typeof saved==='object')preferences=saved;}catch(_){}
  const modes=['account','profile','both','none'];
  if(modes.includes(preferences['tts-name-mode']))return preferences['tts-name-mode'];
  if(preferences['tts-read-name']!==undefined||preferences['tts-use-profile-name']!==undefined)return preferences['tts-read-name']===false?'none':preferences['tts-use-profile-name']?'profile':'account';
  return 'account';
 }
 function readStoredTtsNameMode(){try{return resolveTtsNameMode(localStorage.getItem('tikreader.preferences'));}catch(_){return 'account';}}
 function spokenName(member,mode){
  const accountName=String(member.user||'').replace(/^@/,'').trim(),profileName=String(member.display_name||'').replace(/^@/,'').trim();
  const names=mode==='none'?[]:mode==='profile'?[profileName||accountName]:mode==='both'?[accountName,...(profileName&&profileName!==accountName?[profileName]:[])]:[accountName];
  return names.filter(Boolean).join(' y ');
 }
  function demo(){
  const chars=pool();
  if(!chars.length)return [];
  if(!demoOrder.length)demoOrder=[...chars].sort(()=>Math.random()-.5);
   const handles=['Luna','Carlos','Sofi','Alex','Dani','Milo','Nora','Leo','Ana','Max'];
   return Array.from({length:Math.min(settings.max_friends,50)},(_,i)=>({id:'demo-'+i,sprite_seed:i,character_id:demoOrder[i%demoOrder.length].id,user:handles[i%handles.length]+(i>=handles.length?String(Math.floor(i/handles.length)+1):''),coins:Math.round((settings.coins_to_max||1000)*(1-i/Math.max(10,settings.max_friends))),comment:i===demoTick%Math.min(10,settings.max_friends)?'¡Me encanta mi personaje! ✨':'',comment_id:'demo-'+demoTick}));
 }
 function draw(members,reset=false,preservePreviewBubble=false){
  stage.dataset.format=settings.canvas_format||'horizontal';
  const nameMode=settings.show_commenter_name?spokenNameMode:'none';
  if(reset){for(const a of actors.values())a.el.remove();actors.clear();}
  stage.style.fontFamily=settings.font;stage.style.fontSize=settings.font_size+'px';stage.style.lineHeight=settings.line_spacing/100;stage.style.letterSpacing=settings.letter_spacing+'px';
   const stageWidth=Math.max(1,stage.clientWidth),stageHeight=Math.max(1,stage.clientHeight);
   const fit=Math.min(1,stageWidth*.24/settings.max_size,stageHeight*.22/settings.max_size),ids=new Set(members.map(m=>m.id));
   for(const[id,a]of actors)if(!ids.has(id)){a.el.remove();actors.delete(id);}
   let countBadge=stage.querySelector('.buddy-count');
   if(settings.show_donor_count&&members.length>=11){
    if(!countBadge){countBadge=document.createElement('div');countBadge.className='buddy-count';countBadge.setAttribute('aria-live','polite');stage.append(countBadge);}
    countBadge.textContent=members.length+'+ donadores';countBadge.dataset.outline=String(settings.donor_count_outline);
   }else countBadge?.remove();
  const chars=pool();
   members.forEach((m,i)=>{
   let a=actors.get(m.id);const fresh=!a;
    if(!a){const el=document.createElement('div'),name=document.createElement('div'),art=document.createElement('div'),img=document.createElement('img'),speech=document.createElement('div');el.className='buddy';name.className='buddy-name';art.className='buddy-art';speech.className='buddy-speech';speech.hidden=true;img.alt='';art.append(img);el.append(speech,name,art);stage.append(el);a={el,name,art,img,speech,x:0,dir:i%2?-1:1,seen:m.comment_id,until:0,speechWidth:0,walkPhase:((m.sprite_seed||i)*.61803398875)%1,stride:.25,frames:24};actors.set(m.id,a);}
   a.el.dataset.top=String(i===0);a.name.textContent=(i===0?'♛ ':'')+m.user;a.name.hidden=!settings.show_names;
    const progress=Math.min(1,Math.max(0,Number(m.coins)||0)/(settings.coins_to_max||1000));a.el.dataset.level=String(Math.min(10,1+Math.floor(progress*9)));const size=settings.base_size+(settings.max_size-settings.base_size)*Math.pow(progress,.4);a.size=size*fit;a.el.style.width=a.size+'px';a.art.style.width=a.size+'px';a.art.style.height=a.size+'px';
    const travelLimit=Math.max(0,stageWidth-a.size);a.x=fresh?((i+.5)/members.length)*travelLimit:Math.max(0,Math.min(travelLimit,a.x));
   const character=charactersById.get(m.character_id)||chars[m.sprite_seed%chars.length];
   const staticSprite=typeof character.static_sprite==='string'&&character.static_sprite.length>0;
   const gait=staticSprite?null:globalThis.BUDDY_WALK_METADATA?.[character.id];
   const idleHover=gait?.idle_hover===true;
   const idleMotion=gait?.idle_motion===true;
   const walkingOnly=gait?.walking_only===true;
   const walkSheet=!staticSprite&&character.walk_sheet===true&&gait?.source_sheet===true&&!idleHover;
   a.sheet=staticSprite?null:character.sheet;
   a.hoverIdle=idleHover;
   a.idleMotion=idleMotion;
   a.stride=gait?.stride||.25;
   a.sampleFrames=!idleHover&&Array.isArray(gait?.sample_frames)?gait.sample_frames:null;
   a.frames=staticSprite?1:(idleHover?1:(a.sampleFrames?.length|| (walkSheet?(gait.frames||24):(a.sheet?.frames||gait?.frames||24))));
   a.sourceFrames=a.sampleFrames?(gait.frames||24):a.frames;
   a.durations=walkSheet&&Array.isArray(gait.durations)&&gait.durations.length===a.frames?gait.durations:null;
   a.durationTotal=a.durations?.reduce((sum,duration)=>sum+duration,0)||0;
   a.art.dataset.anatomy=gait?.anatomy||'biped';
   if(a.sheet){
    const scale=a.size/Math.max(a.sheet.frame_width,a.sheet.frame_height);
    a.art.style.width=(a.sheet.frame_width*scale)+'px';
    a.art.style.height=(a.sheet.frame_height*scale)+'px';
   }
   a.img.style.width=(a.sheet||settings.speed>0||walkingOnly?a.sourceFrames*100:100)+'%';
   a.img.style.height=a.sheet?'400%':'100%';
   const spriteBase='/static/stream-buddies/walk-v3/'+character.id;
   const src=a.sheet?.url||(walkingOnly?spriteBase+'.png?v=marvel-walk-3':(idleHover&&settings.speed>0?spriteBase+'-idle.png?v=character-walk-1':(walkSheet?null:character.static_sprite)||(spriteBase+(settings.speed>0?'':'-idle')+'.png?v=character-walk-1')));
   a.img.style.objectFit=character.static_sprite?'contain':'';
   if(a.img.getAttribute('src')!==src)a.img.src=src;
   const name=spokenName(m,nameMode),commentText=(settings.show_commenter_name&&name?name+': ':'')+m.comment;
   if(settings.bubbles&&m.comment&&((!fresh&&m.comment_id!==a.seen)||(preview&&!preservePreviewBubble))){a.speech.textContent=commentText;a.speechWidth=0;a.until=performance.now()+settings.speech_duration*1000;}
   if(a.until>performance.now()&&a.speech.textContent!==commentText){a.speech.textContent=commentText;a.speechWidth=0;}
   a.seen=m.comment_id;if(!settings.bubbles||!m.comment)a.until=0;
  });
   scheduleFrame();
 }
  function scheduleFrame(){cancelFrame(frameId);frameId=0;if(!paused&&!renderedCatalog&&actors.size)frameId=requestAnimationFrame(animate);}
 function animate(now){const frameTime=actors.size>20?1000/30:1000/60;if(last&&now>=last&&now-last<frameTime){scheduleFrame();return;}const dt=last&&now>=last?Math.min((now-last)/1000,.05):0;last=now;const stageWidth=stage.clientWidth;
  for(const a of actors.values()){
   const limit=Math.max(0,stageWidth-a.size);a.x=Math.max(0,Math.min(limit,a.x));const before=a.x;const walkSpeed=Math.min(settings.speed,a.size*a.stride*1.8);a.x+=a.dir*walkSpeed*dt;if(a.x>=limit){a.x=limit;a.dir=-1;}if(a.x<=0){a.x=0;a.dir=1;}
   a.el.style.transform=`translate3d(${a.x}px,0,0)`;
   a.art.style.transform=a.sheet?'':(a.idleMotion&&settings.speed===0?`translateY(${Math.sin(now/900)*Math.min(2,a.size*.025)}px) scaleX(${a.dir})`:`scaleX(${a.dir})`);
   a.walkPhase=(a.walkPhase+Math.abs(a.x-before)/Math.max(1,a.size*a.stride))%1;
   let frame=0;if(settings.speed>0&&!a.hoverIdle){if(a.durations&&a.durationTotal>0){let ticks=a.walkPhase*a.durationTotal;while(frame<a.durations.length-1&&ticks>=a.durations[frame])ticks-=a.durations[frame++];}else frame=Math.floor(a.walkPhase*a.frames);}
   const direction=previewDirection||(settings.speed===0?'down':a.dir<0?'left':'right');
   const row=a.sheet?a.sheet.directions.indexOf(direction):0;
   const offsetY=row>0?`${-25*row}%`:'0';
   const spriteFrame=a.sampleFrames?.[frame]??frame;
   a.img.style.transform=`translate3d(${-spriteFrame*100/a.sourceFrames}%,${offsetY},0)`;
   a.art.dataset.frame=String(frame);a.speech.hidden=now>=a.until;
   if(!a.speech.hidden){const w=a.speechWidth||(a.speechWidth=a.speech.offsetWidth);const center=a.x+a.size/2;a.speech.style.left=(Math.max(w/2,Math.min(stageWidth-w/2,center))-a.x-w/2)+'px';}
  }
  if(catalog)renderedCatalog=true;scheduleFrame();
 }
 function queuePoll(delay=0){clearLater(pollTimer);if(!paused&&!preview)pollTimer=later(poll,delay);}
 async function poll(){if(paused||preview)return;try{const r=await fetch('/broadcast/stream-buddies',{cache:'no-store',signal:AbortSignal.timeout(4500)});if(!r.ok)throw Error();const d=await r.json();settings=d.settings;spokenNameMode=['account','profile','both','none'].includes(d.tts_name_mode)?d.tts_name_mode:'account';for(const c of d.pack_characters||[])charactersById.set(c.id,c);draw(d.muted?[]:d.members,session!==d.session);session=d.session;staleAt=performance.now();}catch(_){if(performance.now()-staleAt>5000)draw([]);}finally{queuePoll(livePush?5000:1000);}}
 function queueDemo(delay=5000){clearLater(demoTimer);if(!paused&&preview&&!catalog)demoTimer=later(()=>{demoTick++;draw(demo());queueDemo();},delay);}
 if(preview){draw(demo());queueDemo();}else queuePoll();
 function setPaused(value){paused=!!value;clearLater(pollTimer);clearLater(demoTimer);cancelFrame(frameId);if(!paused){last=performance.now();renderedCatalog=false;scheduleFrame();if(preview)queueDemo(600);else queuePoll(0);}}
 addEventListener('visibilitychange',()=>setPaused(document.hidden));addEventListener('pagehide',()=>setPaused(true),{once:true});
 addEventListener('tikreader:runtime-ready',event=>{livePush=true;event.detail?.onData?.(()=>queuePoll(0));event.detail?.lifecycle?.onPause?.(setPaused);});
 if(preview)addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='buddies-preview')return;
  if(e.data.characters){
   config.characters=e.data.characters;charactersById.clear();
   for(const c of config.characters)charactersById.set(c.id,c);
  }
  const changed=e.data.settings.theme&&e.data.settings.theme!==settings.theme;
  if(changed||e.data.characters)demoOrder=[];
  previewDirection=e.data.direction||'';settings={...settings,...e.data.settings};demoTick++;draw(demo(),Boolean(changed));
 });
 if(preview)addEventListener('storage',event=>{
  if(event.key!=='tikreader.preferences')return;
  spokenNameMode=resolveTtsNameMode(event.newValue);draw(demo(),false,true);
 });
 scheduleFrame();
})();
