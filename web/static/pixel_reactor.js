(()=>{
 'use strict';
 const canvas=document.getElementById('pixel-reactor-canvas');
 const ctx=canvas?.getContext('2d',{alpha:true});
 if(!canvas||!ctx)return;
 const query=new URLSearchParams(location.search),catalog=query.get('catalog')==='1';
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const defaults={pixel_mode:'equalizer',pixel_color:'#65f2cf',pixel_secondary:'#ffcb69',pixel_sensitivity:1.8,pixel_size:6,pixel_motion:'system'};
 let settings={...defaults},signal={amplitude:0,bands:Array(16).fill(0)},width=0,height=0,cols=0,rows=0,time=0,lastTime=0,frame=0,pollTimer=0,settingsTimer=0,catalogTimer=0,controller=null,settingsController=null,serverSettingsSignature='',stopped=false,previewOverride=false;
 let rain=[];
 const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,Number(value)||0));
 const color=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(value||'')?value:fallback;
 const motionReduced=()=>settings.pixel_motion==='reduced'||settings.pixel_motion==='system'&&reduced?.matches;
 function resize(){
  const bounds=canvas.getBoundingClientRect(),ratio=Math.max(1,Math.min(2,window.devicePixelRatio||1)),cell=clamp(settings.pixel_size,3,12);
  width=Math.max(1,Math.round(bounds.width*ratio));height=Math.max(1,Math.round(bounds.height*ratio));
  cols=Math.ceil(bounds.width/cell);rows=Math.ceil(bounds.height/cell);canvas.width=cols;canvas.height=rows;
  rain=Array.from({length:cols},(_,i)=>({y:(i*37)%Math.max(1,rows),speed:.3+(i%7)*.08,tail:3+(i%6)}));
 }
 function cell(x,y,tint,alpha=1){
  if(x<0||y<0||x>=cols||y>=rows)return;
  ctx.globalAlpha=clamp(alpha);ctx.fillStyle=tint;ctx.fillRect(Math.floor(x),Math.floor(y),1,1);
 }
 function blendAlpha(amount){return .12+clamp(amount)*.88;}
 function drawEqualizer(level,bands,phase){
  const count=Math.min(48,Math.max(16,Math.floor(cols/2))),gap=Math.max(1,Math.floor(cols/count)),bar=Math.max(1,gap-1),base=rows-2;
  for(let i=0;i<count;i++){
   const band=clamp(bands[Math.floor(i*bands.length/count)]||0),idle=.025+.025*(.5+.5*Math.sin(phase*.35+i*.7)),heightCells=Math.max(1,Math.round((idle+Math.max(level*.12,band))*rows*.72));
   for(let y=0;y<heightCells;y++)for(let x=0;x<bar;x++)cell(i*gap+x,base-y,y>heightCells*.72?settings.pixel_secondary:settings.pixel_color,.42+band*.58);
  }
 }
 function drawWave(level,phase){
  const cx=Math.floor(cols/2),cy=Math.floor(rows*.66),radius=Math.max(2,Math.min(cols,rows)*(.07+level*.05+(motionReduced()?0:(phase%4)*.012)));
  for(let ring=0;ring<4;ring++){
   const r=Math.floor(radius+ring*Math.max(3,rows*.12));if(r>=Math.max(cols,rows))continue;
   for(let x=-r;x<=r;x++){
    if((x+Math.floor(phase*2))%3===0){cell(cx+x,cy-r,ring%2?settings.pixel_secondary:settings.pixel_color,.58-level*.15);cell(cx+x,cy+r,settings.pixel_color,.58-level*.15);}
   }
   for(let y=-r+1;y<r;y++)if((y+Math.floor(phase*2))%3===0){cell(cx-r,cy+y,settings.pixel_color,.58-level*.15);cell(cx+r,cy+y,ring%2?settings.pixel_secondary:settings.pixel_color,.58-level*.15);}
  }
  const blocks=Math.round(level*14);for(let i=0;i<blocks;i++){const side=i%4,step=Math.floor(i/4)+2;cell(cx+(side===0?step:side===1?-step:0),cy+(side===2?step:side===3?-step:0),settings.pixel_secondary,.9);}
 }
 function drawRain(level,phase,dt){
  const pace=motionReduced()?.035:.22+level*.8;
  rain.forEach((drop,x)=>{
   drop.y+=drop.speed*pace*Math.max(.2,dt/16.7);if(drop.y>rows+drop.tail)drop.y=-Math.random()*rows*.35;
   const head=Math.floor(drop.y),length=Math.max(2,Math.round(drop.tail*(.45+level*.7)));
   for(let n=0;n<length;n++)cell(x,head-n,n===0?settings.pixel_secondary:settings.pixel_color,(1-n/length)*(.18+level*.78));
   if(level>.42&&(x+Math.floor(phase*4))%9===0)cell(x,head+2,settings.pixel_secondary,.75);
  });
 }
 function drawAura(level,phase){
  const margin=Math.max(2,Math.floor(Math.min(cols,rows)*(.05+level*.025))),step=Math.max(2,Math.floor(4+level*4));
  for(let x=margin;x<cols-margin;x+=step){
   const pulse=motionReduced()?0:Math.floor(Math.sin(phase*.8+x*.12)*2);
   for(let y=0;y<2+Math.round(level*3);y++){cell(x,margin+y+pulse,settings.pixel_color,.48+level*.42);cell(x,rows-margin-y-pulse,settings.pixel_secondary,.4+level*.48);}
  }
  for(let y=margin;y<rows-margin;y+=step){
   for(let x=0;x<2+Math.round(level*3);x++){cell(margin+x,y,settings.pixel_secondary,.4+level*.48);cell(cols-margin-x,y,settings.pixel_color,.48+level*.42);}
  }
  const bands=signal.bands||[];for(let i=0;i<bands.length;i++){
   const x=margin+Math.floor((cols-2*margin)*i/bands.length),h=Math.round(clamp(bands[i])*Math.max(2,rows*.17));
   for(let y=0;y<h;y++)cell(x,Math.floor(rows/2)-y,settings.pixel_color,.24+level*.55);
  }
 }
 function render(now){
  if(stopped||document.hidden)return;
  const dt=lastTime?Math.min(50,now-lastTime):16.7;lastTime=now;
  const reducedMotion=motionReduced(),level=clamp((signal.amplitude||0)*clamp(settings.pixel_sensitivity,.5,4),0,1),bands=(signal.bands||[]).map(v=>clamp(v*clamp(settings.pixel_sensitivity,.5,4)));
  if(!reducedMotion)time+=dt/1000;else time=0;
  ctx.clearRect(0,0,cols,rows);ctx.globalAlpha=1;
  if(settings.pixel_mode==='wave')drawWave(level,time);
  else if(settings.pixel_mode==='rain')drawRain(level,time,dt);
  else if(settings.pixel_mode==='aura')drawAura(level,time);
  else drawEqualizer(level,bands,time);
  frame=requestAnimationFrame(render);
 }
 function updateSettings(next){
  if(!next||typeof next!=='object')return;
  settings={...settings,...next};settings.pixel_color=color(settings.pixel_color,defaults.pixel_color);settings.pixel_secondary=color(settings.pixel_secondary,defaults.pixel_secondary);
  if(!['equalizer','wave','rain','aura'].includes(settings.pixel_mode))settings.pixel_mode=defaults.pixel_mode;
  if(!['system','full','reduced'].includes(settings.pixel_motion))settings.pixel_motion='system';
  resize();
 }
 async function poll(){
  if(stopped||catalog||document.hidden)return;
  const current=new AbortController();controller=current;const timeout=setTimeout(()=>current.abort(),900);
  try{const response=await fetch('/voice-ripples',{cache:'no-store',signal:current.signal});if(!response.ok)throw Error();const next=await response.json();signal={amplitude:clamp(next.amplitude),bands:Array.isArray(next.bands)?next.bands.slice(0,16).map(v=>clamp(v)):Array(16).fill(0)};}
  catch(_){signal={amplitude:0,bands:Array(16).fill(0)};}
  finally{clearTimeout(timeout);if(controller===current){controller=null;if(!stopped&&!document.hidden)pollTimer=setTimeout(poll,85);}}
 }
 async function pollSettings(){
  if(stopped||catalog||document.hidden||previewOverride)return;
  const current=new AbortController();settingsController=current;const timeout=setTimeout(()=>current.abort(),900);
  try{
   const response=await fetch('/widget-settings/pixel-reactor',{cache:'no-store',signal:current.signal});if(!response.ok)throw Error();
   const data=await response.json(),next=data?.settings;
   if(!previewOverride&&next&&typeof next==='object'){
    const signature=JSON.stringify({pixel_mode:next.pixel_mode,pixel_color:next.pixel_color,pixel_secondary:next.pixel_secondary,pixel_sensitivity:next.pixel_sensitivity,pixel_size:next.pixel_size,pixel_motion:next.pixel_motion});
    if(signature!==serverSettingsSignature){serverSettingsSignature=signature;updateSettings(next);}
   }
  }catch(_){}
  finally{clearTimeout(timeout);if(settingsController===current){settingsController=null;if(!stopped&&!document.hidden&&!previewOverride)settingsTimer=setTimeout(pollSettings,1000);}}
 }
 function visibility(){
  if(document.hidden){clearTimeout(pollTimer);pollTimer=0;clearTimeout(settingsTimer);settingsTimer=0;controller?.abort();settingsController?.abort();cancelAnimationFrame(frame);frame=0;lastTime=0;return;}
  if(!stopped){if(!catalog&&!controller&&!pollTimer)poll();if(!catalog&&!settingsController&&!settingsTimer&&!previewOverride)pollSettings();if(!frame)frame=requestAnimationFrame(render);}
 }
 addEventListener('message',event=>{if(event.origin!==location.origin||event.data?.type!=='widget-preview-settings')return;previewOverride=true;clearTimeout(settingsTimer);settingsTimer=0;settingsController?.abort();updateSettings(event.data.settings);});
 addEventListener('resize',resize);document.addEventListener('visibilitychange',visibility);
 reduced?.addEventListener?.('change',()=>{lastTime=0;});
 if(catalog){signal={amplitude:.38,bands:Array.from({length:16},(_,i)=>.18+.48*(.5+.5*Math.sin(i*.7)))};catalogTimer=setInterval(()=>{const t=performance.now()/1000;signal={amplitude:.12+.56*(.5+.5*Math.sin(t*2.7))**2,bands:Array.from({length:16},(_,i)=>.12+.7*Math.abs(Math.sin(t*2+i*.42)))};},500);}
 resize();
 if(!catalog){pollSettings();poll();}
 frame=requestAnimationFrame(render);
 addEventListener('pagehide',()=>{stopped=true;clearTimeout(pollTimer);clearTimeout(settingsTimer);clearInterval(catalogTimer);controller?.abort();settingsController?.abort();cancelAnimationFrame(frame);});
})();
