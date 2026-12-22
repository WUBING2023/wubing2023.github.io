/* One live canvas on paper, in the page flow on phones. The current
   point in the article, rather than queued wheel events, sets the pose. */
(()=>{
  'use strict';
  const $=s=>document.querySelector(s);
  const volumes=$('#volumes'), rail=$('.volume-rail'), turntable=$('#turntable');
  const button=$('#orbit'), reset=$('#recenter'), hint=$('#gesture');
  const slots=[...volumes.querySelectorAll('.volume-slot')];
  const fire=(event,detail)=>document.dispatchEvent(new CustomEvent(event,{detail}));
  const viewer=$('#viewer'), expand=$('#expand-volume'), choices=[...viewer.querySelectorAll('[data-object]')];
  const pose={cell:0,helix:0};
  let target=0, progress=0, lastFrame=0, open=false;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const smooth=n=>{const u=clamp(n);return u*u*(3-2*u)};
  let dirty=true, compact=false, isActive=false, top=0, boundary=0, places;
  let width=0,height=0,last=-1,which='',label='',drag=null,blockClick=false;
  let needHelix=false;

  function measure(){
    const y=window.scrollY;
    compact=getComputedStyle(rail).position==='absolute';
    top=volumes.getBoundingClientRect().top+y;
    boundary=$('#genes').getBoundingClientRect().top+y;
    places=slots.map(slot=>slot.getBoundingClientRect().top+y-top);
    const w=button.clientWidth,h=button.clientHeight;
    if(w&&h&&(width!==w||height!==h)){
      width=w;height=h;fire('ink:resize',[w,h]);
    }
    dirty=false;last=-1;
  }
  function actions(){
    const turned=Math.abs(pose[which])>.001;
    hint.hidden=turned;reset.hidden=!turned;
    const mode=turned?'turned':'initial';
    if(turntable.dataset.pose!==mode)turntable.dataset.pose=mode;
  }
  function step({detail:{prepared,now}}){
    if(dirty)measure();
    const y=window.scrollY;
    if(y===last&&!needHelix&&(!open||progress===target))return;
    last=y;
    const viewport=innerHeight;
    let t;
    if(open){
      const dt=Math.min(68,Math.max(0,now-lastFrame));
      lastFrame=now;
      const direction=Math.sign(target-progress);
      progress=clamp(progress+direction*dt/930);
      t=smooth(progress);
    }else if(compact){
      const mid=y+viewport*.5-top;
      const next=mid>(places[0]+places[1]+turntable.offsetHeight)*.5?1:0;
      rail.style.top=places[next]+'px';
      t=next;
    }else{
      const d=Math.min(viewport*.25,Math.max(148,width*.32));
      t=smooth((y+viewport*.52-boundary+d)/(2*d));
    }
    if(!open)progress=compact?t:clamp((y+viewport*.52-boundary)/Math.min(viewport*.5,Math.max(296,width*.64))+.5);
    needHelix=t>0&&!prepared(1);
    if(needHelix)t=0;
    const key=t<.5?'cell':'helix';
    if(which!==key){
      which=key;actions();
      turntable.dataset.model=key;
    }
    const state=t===0?'cell':t===1?'helix':'transition';
    if(label!==state){volumes.dataset.view=label=state}
    const a=t===1?1:2,b=t===0?2:1;
    const topOfDrawing=compact?places[t>=.5?1:0]+top-y:0;
    const onscreen=open||!compact||(topOfDrawing+height>-40&&topOfDrawing<viewport+40);
    fire('ink:frame',{a,b,u:a===b?0:t,night:open?1:0,size:width,onscreen});
  }
  document.addEventListener('ink:step',step);
  const reflow=()=>{dirty=true};
  const resize=new ResizeObserver(reflow);
  [volumes,button,...slots,$('#research'),$('#cells'),$('#genes')].forEach(x=>resize.observe(x));
  for(const e of ['folioresize','languagechange'])document.addEventListener(e,reflow);
  window.addEventListener('resize',reflow,{passive:true});
  new IntersectionObserver(entries=>{
    const active=open||entries.at(-1).isIntersecting;
    if(isActive===active)return;
    isActive=active;
    reflow();fire('volume:active',active);
  },{rootMargin:'-22px 0px'}).observe(volumes);

  function choose(key){
    target=key==='helix'?1:0;
    for(const item of choices)item.setAttribute('aria-pressed',String(item.dataset.object===key));
    lastFrame=performance.now();last=-1;
  }
  expand.addEventListener('click',()=>{
    open=true;
    choose(which);
    viewer.querySelector('.viewer-stage').append(turntable);
    viewer.showModal();
    reflow();fire('volume:active',true);
  });
  for(const item of choices)item.addEventListener('click',()=>choose(item.dataset.object));
  viewer.querySelector('.exit').addEventListener('click',()=>viewer.close());
  viewer.addEventListener('close',()=>{
    open=false;drag=null;
    rail.append(turntable);
    reflow();
    expand.focus({preventScroll:true});
  });
  function turn(key,x){
    pose[key]=x;
    fire('volume:turn',pose);
    actions();
  }
  function recenter(){
    turn(which,0);
    if(document.activeElement===reset)button.focus({preventScroll:true});
  }
  reset.addEventListener('click',recenter);
  button.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    blockClick=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:pose[which],key:which};
    button.setPointerCapture(e.pointerId);
  });
  // On touch, decline only the swipe we own. Otherwise Chromium can treat
  // a turn as a kinetic pan and swallow the next tap on a different object.
  button.addEventListener('touchmove',e=>{
    if(!drag||e.touches.length!==1||!e.cancelable)return;
    const p=e.touches[0];
    if(open || Math.abs(p.clientX-drag.x)>Math.abs(p.clientY-drag.y))e.preventDefault();
  },{passive:false});
  button.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const x=e.clientX-drag.x;
    if(!blockClick && (Math.abs(x)<5||Math.abs(x)<Math.abs(e.clientY-drag.y)))return;
    blockClick=true;
    const sign=drag.key==='cell'?1:-1;
    turn(drag.key,drag.start+sign*x/Math.max(245,width)*Math.PI*2);
  });
  for(const type of ['pointerup','lostpointercapture','pointercancel']){
    button.addEventListener(type,e=>{
      if(drag&&drag.id===e.pointerId)drag=null;
    });
  }
  button.addEventListener('click',e=>{
    if(e.detail>0&&blockClick){blockClick=false;return}
    turn(which,pose[which]+(which==='cell'?1:-1)*Math.PI*.32);
  });
  button.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&open)return;
    if(e.key==='Escape'||e.key==='Home'){e.preventDefault();recenter();return;}
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();
    turn(which,pose[which]+(e.key==='ArrowLeft'?-1:1)*(which==='cell'?1:-1)*Math.PI/9);
  });
})();
