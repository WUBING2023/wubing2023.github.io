/* Each plate belongs to its own disclosure. Move the actual controls,
   never clones, into a shared margin when the viewport has room. */
(() => {
  'use strict';
  const $=(s,el=document)=>el.querySelector(s),all=(s,el=document)=>Array.from(el.querySelectorAll(s));
  const root=document.documentElement, tr=(en,zh)=>root.lang==='en'?en:zh;
  const {PI,sin,cos,hypot,sqrt,min,max,abs,round,exp,pow}=Math,T=2*PI;
  const sat=t=>max(0,min(1,t)),mix=(a,b,u)=>a+(b-a)*u;
  const smooth=u=>u*u*(3-2*u);
  const step=(a,b,x)=>smooth(sat((x-a)/(b-a)));
  const pts=new Map(),langs=[];
  const rows=all('#projects details'),deck=$('#project-deck'),media=$('.project-media');
  const figures=rows.map(row=>$('.project-plate',row));
  const compact=matchMedia('(max-width:1120px) and (orientation:portrait),(max-width:759px),(max-width:1120px) and (max-height:545px)');
  const touchLane=matchMedia('(hover:hover) and (pointer:fine)');
  let active=0,hoverTimer,raf,previous,first=true;
  function activate(i,explicit=false){
    clearTimeout(hoverTimer);
    if(explicit&&rows[i])rows[i].open=true;
    if(!rows[i]?.open)i=rows.findIndex(row=>row.open);
    active=i;
    schedule();deck.dataset.project=rows[i]?.id||'';
    media.hidden=i<0;
    $('#plate-title').textContent=i<0?tr('Choose a project','选择一个项目'):$('summary b',rows[i]).textContent;
    rows.forEach((row,j)=>{
      row.classList.toggle('illustrated',j===i&&!compact.matches);
      const figure=figures[j];
      figure.inert=!compact.matches&&i!==j;
      figure.classList.toggle('on',i===j||compact.matches);
      if(!compact.matches&&i===j)figure.querySelectorAll('canvas').forEach(drawOnce);
    });
  }
  function distribute(){
    const inside=compact.matches;
    deck.hidden=inside;
    figures.forEach((f,i)=>{
      if(inside)$('.story',rows[i]).prepend(f);
      else media.append(f);
    });
    activate(active);
    if(!first)document.dispatchEvent(new Event('folioresize'));
    first=false;
  }
  // A deliberate hover leaves the illustration in place. A fast wheel
  // pass, a flick through several titles or a pointer exit cannot reset it.
  function follow(list,select){
    list.forEach((row,i)=>{
      const title=$('summary',row);
      // Scrolling a title under a stationary cursor fires pointerenter.
      // Only a real pointer movement can start the dwell interval.
      title.addEventListener('pointermove',e=>{
        if(!touchLane.matches||e.pointerType!=='mouse'||compact.matches||e.buttons)return;
        if(e.movementX===0&&e.movementY===0)return;
        clearTimeout(hoverTimer);
        const top=scrollY;
        if(row.open)hoverTimer=setTimeout(()=>{if(row.open&&abs(top-scrollY)<3&&title.matches(':hover'))select(i)},155);
      });
      title.addEventListener('pointerleave',()=>clearTimeout(hoverTimer));
      title.addEventListener('focus',()=>{if(row.open)select(i)});
    });
  }
  window.addEventListener('scroll',()=>clearTimeout(hoverTimer),{passive:true});
  follow(rows,activate);
  // A click fires before the native disclosure changes. Use its final
  // open state, also for keyboard toggles and script-driven navigation.
  const disclosure=new MutationObserver(changes=>{
    const opened=changes.reverse().find(change=>change.target.open)?.target;
    if(opened)activate(rows.indexOf(opened));
    else if(!rows[active]?.open)activate(-1);
  });
  rows.forEach(row=>disclosure.observe(row,{attributes:true,attributeFilter:['open']}));
  all('.project-nav button').forEach((btn,i)=>btn.addEventListener('click',()=>{
    const next=active<0?(i?0:rows.length-1):(active+rows.length+(i?1:-1))%rows.length;
    activate(next,true);
    // Moving the plate alone can leave the newly opened entry below the
    // fold. Move only as far as needed, and only for an explicit arrow.
    const row=rows[next],y=row.getBoundingClientRect().top;
    const bottom=y+$('summary',row).offsetHeight+$('.story',row).offsetHeight;
    const safeTop=parseFloat(getComputedStyle(deck.parentElement).top)||96;
    const margin=32;
    const shift=y<safeTop?y-safeTop:min(y-safeTop,max(0,bottom-innerHeight+margin));
    if(abs(shift)>2)scrollBy({top:shift,behavior:'smooth'});
  }));
  figures.forEach((f,i)=>{
    const select=()=>{if(active!==i)activate(i)};
    f.addEventListener('focusin',select);
    f.addEventListener('click',select);
  });
  function byHash(hash){
    const i=rows.findIndex(row=>hash==='#'+row.id);
    if(i>=0)activate(i,true);
  }
  document.addEventListener('click',event=>{
    const a=event.target.closest('a[href^="#"]');
    if(!a||event.altKey||event.shiftKey||event.metaKey||event.ctrlKey)return;
    byHash(a.hash);
    const row=rows.find(r=>a.hash==='#'+r.id);
    if(!row||compact.matches||!a.closest('#honors'))return;
    // At the last entry a top-aligned jump would push the sticky artwork
    // behind the masthead. Give both columns room in the same destination.
    const safe=parseFloat(getComputedStyle(deck.parentElement).top)||96;
    const full=$('summary',row).offsetHeight+$('.story',row).offsetHeight;
    const available=innerHeight-full-28;
    const offset=row.getBoundingClientRect().top-rows[0].getBoundingClientRect().top;
    const top=max(safe,min(safe+offset,available));
    row.style.scrollMarginTop=top+'px';
    // The shared navigation handler consumes the margin during this click.
    requestAnimationFrame(()=>row.style.removeProperty('scroll-margin-top'));
  },true);
  window.addEventListener('hashchange',()=>byHash(location.hash));
  compact.addEventListener('change',distribute);
  // One small animation queue for the visible plates, asleep offscreen.
  // Time is per drawing, so switching pages or scrolling never resets it.
  function draw(canvas,dt){
    const v=pts.get(canvas);
    v.t+=dt;
    const ctx=v.ctx;
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,500,340);
    ctx.save();v.draw(ctx,v.t,dt);ctx.restore();
  }
  function drawOnce(canvas){if(pts.has(canvas))draw(canvas,0)}
  function visible(canvas,v){return v.on&&!canvas.closest('[inert]')&&!document.hidden}
  function run(now){
    raf=0;
    const dt=previous?min(.09,(now-previous)*.001):0;previous=now;
    let any=false;
    pts.forEach((v,canvas)=>{
      if(!visible(canvas,v))return;
      any=true;draw(canvas,dt);
    });
    if(any)raf=requestAnimationFrame(run);else previous=0;
  }
  function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(run)}
  const watch=new IntersectionObserver(entries=>{
    for(const e of entries)pts.get(e.target).on=e.isIntersecting;
    schedule();
  },{rootMargin:'36px 0px'});
  function register(id,fn){
    const node=$(id);
    pts.set(node,{ctx:node.getContext('2d'),t:0,on:false,draw:fn});
    watch.observe(node);
  }
  function choice(host,change){
    const buttons=all('button',$(host));
    buttons.forEach((b,i)=>b.addEventListener('click',()=>{
      buttons.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)));
      change(i);schedule();
    }));
  }
  function switchState(btn,on,labels){
    btn.setAttribute('aria-pressed',String(on));
    labels[0].hidden=on;labels[1].hidden=!on;
  }
  function binary(btn,update){
    const el=$(btn),labels=all('.plate-action>span:first-child>span',el);
    el.addEventListener('click',()=>{
      const next=el.getAttribute('aria-pressed')!=='true';
      switchState(el,next,labels);update(next);schedule();
    });
  }
  function random(seed){
    return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  }
  function line(c,x1,y1,x2,y2,a=.5,w=1,color='#eff4f7'){
    c.globalAlpha=sat(a);c.strokeStyle=color;c.lineWidth=w;
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  }
  function dot(c,x,y,r,a=1,color='#fafafa'){
    c.fillStyle=color;c.globalAlpha=sat(a);c.beginPath();c.arc(x,y,r,0,T);c.fill();
  }
  function halo(c,x,y,r,a){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#fff');g.addColorStop(.17,'rgba(229,238,255,.44)');g.addColorStop(1,'rgba(206,230,255,0)');
    c.globalAlpha=sat(a);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function ink(c,str,x,y,size,alpha=1,align='center',serif=false){
    c.font=(serif?'400 ':'450 ')+size+(serif?'px Roman, Georgia,serif':'px Geist, "Microsoft YaHei", sans-serif');
    c.fillStyle='#f5f5f1';c.globalAlpha=sat(alpha);c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);
  }
  const drift=(v,target,dt,speed=7)=>{
    const d=target-v;
    return abs(d)<.0005?target:v+d*(1-exp(-dt*speed));
  };
  document.addEventListener('visibilitychange',schedule);
  document.addEventListener('languagechange',()=>{
    activate(active);
    langs.forEach(fn=>fn());schedule();
  });

  // Reusable synthetic report textures, with no source document or
  // patient identifiers. The units and values come from the demo.
  const lab=[67,84],delta=lab[1]-lab[0];
  let spread=0,opened=false;
  binary('#trace',v=>{opened=v});
  function paper(i){
    const el=document.createElement('canvas');el.width=900;el.height=612;
    const c=el.getContext('2d'),rnd=random(7301+i);
    c.scale(3,3);
    const ink=c.createLinearGradient(0,35,265,182);
    ink.addColorStop(0,'#454c52');ink.addColorStop(.23,'#191f24');ink.addColorStop(.62,'#0d1116');ink.addColorStop(1,'#373e43');
    c.fillStyle=ink;c.fillRect(0,0,300,204);
    for(let j=0;j<12400;j++){
      c.fillStyle='#d6e5f3';c.globalAlpha=rnd()*.27;
      c.fillRect(rnd()*300,rnd()*204,.8,.9);
    }
    for(let j=0;j<3;j++){
      const m=1.2+3*j;
      c.lineWidth=j===0?1.35:.62;c.strokeStyle='#fff';c.globalAlpha=j===0?.92:.36;
      c.strokeRect(m,m,300-2*m,204-2*m);
    }
    for(let k=0;k<17;k++)line(c,20+k*1.73,21,20+k*1.73,35,.82,.46+.8*rnd());
    for(let k=0;k<6;k++)line(c,252+k*5,26,252+k*5,34,.78,1+rnd());
    line(c,58,24,136,24,.93,3.2);line(c,58,32,92,32,.68,1);
    line(c,20,44,280,44,.54,1.55);
    if(i<2){
      for(let row=0;row<9;row++){
        const y=58+row*14.6;
        line(c,20,y+6,280,y+6,.25,.85);
        for(const [x,wide] of [[21,22],[60,51],[133,28],[184,36],[239,33]]){
          const end=x+wide*(.52+.48*rnd());
          for(let k=x;k<end;k+=2.67)line(c,k,y+2.72,k,y-2.4,.32+rnd()*.57,1.4);
        }
      }
    }else{
      // Engraving of the two observed values on the result sheet.
      for(let x=20;x<=280;x+=13)line(c,x,57,x,178,.18,.7);
      for(let y=57;y<=178;y+=12)line(c,20,y,280,y,.22,.7);
      for(let n=0;n<2;n++){
        const x=n?248:62,y=n?74:155;
        line(c,x,178,x,y,.76,1.6);
        line(c,20,y,x,y,.49,1);
        dot(c,x,y,8,.28);dot(c,x,y,4.2);
      }
      line(c,62,155,248,74,.95,2.7);
    }
    return el;
  }
  let paperSheets;
  register('#reports',(c,t,dt)=>{
    if(!paperSheets)paperSheets=[0,1,2].map(paper);
    spread=drift(spread,+opened,dt,4.8);
    const z=smooth(spread),v=sin(t*.93),w=cos(.68*t);
    const labels=[tr('Earlier','较早一次'),tr('Later','较晚一次'),tr('Change','变化量')];
    const nodes=[],pitch=-.244+.022*w,dy=.335+.023*v;
    for(let i=0;i<3;i++){
      const x=184+4*w+(1-i)*(4+z*5),y=170+4*v+(1-i)*(49+37*z+2*cos(t*1.1));
      const u=.743+.013*v,k=.551-.022*w;
      const point=(a,b)=>[x+(a-150)*u+(b-102)*k,y+(a-150)*pitch+(b-102)*dy];
      const p=point(0,0),focus=i===0?145.6:i===1?87.2:74;
      const node=point(248,focus);
      nodes.push(node);
      c.save();c.transform(u,pitch,k,dy,...p);
      // The fine edges retain paper thickness when the sheets fan apart.
      for(let j=4;j>0;j--){
        const b=2.35*j;
        line(c,0,204+b,300,204+b,.46-j*.067,1.3);
        line(c,300,b,300,204+b,.56-j*.064,1.5);
      }
      c.globalAlpha=(i===2?.96:.78+.17*z);c.drawImage(paperSheets[i],0,0,300,204);
      if(i!==2){
        c.fillStyle='#e3f0ff';c.globalAlpha=.25+.4*z;
        c.fillRect(20,focus-6.4,260,12.8);
        line(c,20,focus+6.4,280,focus+6.4,.65+.25*z,1.55);
        const q=(t*.31+i*.33)%1;
        halo(c,25+250*q,focus,22,.96*sin(q*PI));
      }else{
        const a=(t*.34)%1;
        halo(c,62+a*186,155-a*81,21,.9*sin(a*PI));
        dot(c,62+a*186,155-a*81,3.1,.95*sin(a*PI));
      }
      c.restore();
      const rim1=point(300,204),rim2=point(0,204);
      for(let k=0;k<75;k++){
        const u=(k+.5)/75,light=.42+.39*sin(k*.79+t*1.9);
        dot(c,mix(rim1[0],rim2[0],u),mix(rim1[1],rim2[1],u),.74+light*.24,light);
      }
    }
    for(let j=0;j<2;j++){
      const A=nodes[j],B=nodes[2],dx=+40-j*15;
      c.strokeStyle='#eaf3ff';c.globalAlpha=.41+.41*z;c.lineWidth=1;
      c.beginPath();c.moveTo(...A);c.bezierCurveTo(A[0]+dx,A[1]-6,B[0]+dx,B[1]+5,...B);c.stroke();
      for(let i=0;i<44;i++){
        const a=(t*.33+.5*j+.79+i*.005)%1,b=1-a;
        const x=A[0]*b*b*b+3*(A[0]+dx)*a*b*b+3*(B[0]+dx)*a*a*b+B[0]*a*a*a;
        const y=A[1]*b*b*b+3*(A[1]-6)*a*b*b+3*(B[1]+5)*a*a*b+B[1]*a*a*a;
        dot(c,x,y,.38+1.41*i/44,.83*i/44);
      }
    }
    for(let i=0;i<3;i++){
      const [x,y]=nodes[i],a=i===2?1:step(.05,.77,z);
      const yy=i===2?y+8:i===1?y+15:y-5;
      line(c,x,y,342,yy,.64*a);line(c,342,yy,367,yy,.64*a);
      halo(c,x,y,17,.8);dot(c,x,y,2.8,.99);
      if(a<.004)continue;
      ink(c,labels[i],383,yy-15,18,.77*a,'left');
      ink(c,i===2?'+'+delta:lab[i],380,yy+18,i===2?56:43,a,'left',true);
      if(i===2)ink(c,'µmol/L',382,yy+58,18,.77*(1-z),'left');
    }
    if(z>.01)ink(c,'µmol/L',383,300,18,z*.8,'left');
  });

  // These are counts, not task identities. Every engraved tick has
  // the same width. Dark ticks include ties as well as losses.
  const wins=[[220,220],[222,164]],baselines=['iDeepB','RBPNet'],count=222;
  let metric=0,base=0,edge=220;
  const carbonLabel=()=>{
    const actual=wins[metric][base],other=baselines[base],key=metric?'Peak AUROC':'Pearson r';
    $('#carbon-score').setAttribute('aria-label',tr(
      'CARBON scored higher than '+other+' on '+actual+' of 222 tasks by '+key+'.',
      '按 '+key+'，CARBON 在 222 个任务中有 '+actual+' 个任务超过 '+other+'。'));
  };
  choice('#carbon-metric',i=>{metric=i;carbonLabel()});
  choice('#carbon-baseline',i=>{base=i;carbonLabel()});
  langs.push(carbonLabel);
  register('#carbon-score',(c,t,dt)=>{
    const actual=wins[metric][base];
    edge=drift(edge,actual,dt,7.1);
    c.save();c.translate(250,167);
    // A taut inner scale carries the counts. The outer filaments turn
    // independently so motion cannot be mistaken for a change of score.
    for(let i=0;i<count;i++){
      const angle=T*(i+.5)/count-PI/2;
      const light=.54+.46*cos(angle*3+t*.82),won=sat(edge-i);
      const x=cos(angle),y=sin(angle),ap=.14+won*(.46+.25*light);
      const depth=sin(angle*5-t*.84)*.5+.5,twist=.081+.072*cos(angle*4+t*.79);
      const r=138+14*depth+9*light;
      const ox=cos(angle+twist),oy=sin(angle+twist);
      line(c,x*103,y*103,x*116,y*116,.116+.84*won,won?1.68:.97);
      line(c,x*118,y*118,ox*r,oy*r,ap,.9);
      for(let j=0;j<5;j++){
        const q=(j+.5)/5,ph=angle+twist*q,rad=mix(118,r,q);
        dot(c,cos(ph)*rad,sin(ph)*rad,.79,ap*(.26+.68*cos(j*.69-t*2+angle*7)**2));
      }
      dot(c,ox*r,oy*r,.75+.69*depth,ap);
    }
    const a=(edge+.04)*T/count-PI/2;
    line(c,0,-99,0,-162,.95,1.6);
    line(c,cos(a)*99,sin(a)*99,cos(a)*160,sin(a)*160,.96,1.65);
    ink(c,String(actual),0,-16,85,1,'center',true);
    ink(c,tr('of 222 tasks','共 222 项'),0,34,21,.96);
    ink(c,tr('above ','超过 ')+baselines[base],0,61,18,.78);
    c.restore();
  });

  // One fixed rank axis across all three comparisons. A smaller value is
  // better. These are the three rows shown in the original comparison.
  const models=['Distill24','S2P2','IHP'],ranks=[[1.67,4.17,3.33],[1.50,3.17,2.33],[2.33,2.17,2.83]];
  const positions=ranks[0].slice();
  let measure=0;
  function rankLabel(){
    const name=$('#rank-metric [aria-pressed=true]').textContent;
    const values=models.map((m,j)=>m+' '+ranks[measure][j].toFixed(2)).join(', ');
    $('#distill-ranks').setAttribute('aria-label',name+tr(
      ' · Mean rank on Amazon, Taxi and Taobao, lower is better. ',
      ' · Amazon、Taxi 和 Taobao 的平均名次，越小越好。')+values);
  }
  choice('#rank-metric',i=>{measure=i;rankLabel()});
  langs.push(rankLabel);
  register('#distill-ranks',(c,t,dt)=>{
    const row=ranks[measure],leader=row.indexOf(min(...row)),axis=v=>122+(v-1)*69;
    ink(c,tr('Mean rank','平均名次'),10,24,25,1,'left');
    ink(c,tr('Lower is better','越小越好'),490,24,19,.73,'right');
    for(let j=1;j<=5;j++){
      const x=axis(j);
      ink(c,j,x,68,18,.7);
      c.save();c.setLineDash([1.2,4.4]);line(c,x,87,x,277,.34,1);c.restore();
    }
    for(let j=0;j<3;j++){
      const y=110+70*j;
      const focus=leader===j?1:.61;
      positions[j]=drift(positions[j],row[j],dt,8.8);
      const x=axis(positions[j]);
      ink(c,models[j],10,y,22,focus,'left');
      ink(c,row[j].toFixed(2),490,y,34,focus,'right',true);
      line(c,122,y,398,y,.26,.95);
      const offset=(t*.35+.16*j)%1;
      for(let k=0;k<=68;k++){
        const p=122+276*k/68,dx=(p-x)/14;
        const a=exp(-dx*dx),height=1+16*a;
        line(c,p,y-height,p,y+height,.17+.71*focus*a,1);
        if(k%3===0)dot(c,p,y,.72,.4);
      }
      line(c,122,y,x,y,.62*focus,1.25);
      halo(c,x,y,19+5*sin(.93*t+j),.72*focus);
      dot(c,x,y,6.2,1,'#07090a');dot(c,x,y,4.1,focus);
      dot(c,mix(122,x,offset),y,1.86,focus*sin(PI*offset));
    }
    ink(c,'Amazon  ·  Taxi  ·  Taobao',250,308,20,.74);
  });

  // A schematic site, not a fitted material. The two camera positions
  // project the same vertices, so the active atom never jumps between sites.
  const substrate=[],edges=[];
  for(let r=-6;r<=6;r++)for(let q=-6;q<=6;q++)for(let i=0;i<2;i++){
    const x=sqrt(3)*(q+.5*r),y=1.5*r+1+i;
    if(hypot(x,y)>6.58)continue;
    for(const atom of substrate)if(abs(hypot(x-atom.x,y-atom.y)-1)<.01)edges.push([atom,substrate.length]);
    substrate.push({x,y,r:hypot(x,y)});
  }
  function sphere(bright){
    const el=document.createElement('canvas');el.width=el.height=128;
    const c=el.getContext('2d'),rnd=random(826);
    const g=c.createRadialGradient(42,35,3,63,64,63);
    const stops=bright?['#fff','#fafafa','#b7c1c9','#454d57','#171e25','#69757b','#d6e3e8']:
      ['#d9dbe0','#88939d','#484f56','#1a2025','#0d1115','#292f35','#7e8991'];
    [0,.13,.38,.69,.85,.97,1].forEach((x,i)=>g.addColorStop(x,stops[i]));
    c.beginPath();c.arc(64,64,62,0,T);c.fillStyle=g;c.fill();c.clip();
    c.fillStyle='#fff';
    for(let i=0;i<4300;i++){
      c.globalAlpha=.05+rnd()*.38;
      c.fillRect(128*rnd(),128*rnd(),.55+rnd(),.65+rnd());
    }
    return el;
  }
  let zenith=false,view=0,balls;
  binary('#catalyst',s=>{zenith=s});
  register('#lattice',(c,t,dt)=>{
    balls??=[sphere(false),sphere(true)];
    view=drift(view,+zenith,dt,4.35);
    const u=smooth(view),phi=.57+.96*u+.044*sin(.8*t),theta=t*.14-.49;
    const cp=cos(phi),sp=sin(phi),sn=sin(theta),cs=cos(theta);
    const scale=mix(34,22.8,u),mid=188-17*u;
    function project(p,h){
      const dx=p.x*cs-p.y*sn,dy=p.y*cs+p.x*sn;
      const z=dy*cp+h*sp,lens=scale/(1-.027*z);
      const y=sp*dy-cp*h;
      p.X=250+dx*lens;p.Y=mid+y*lens;p.Z=z;
      p.rim=1-step(4.38,7.1,p.r);
      p.R=lens*(p.r<1.04?.33:.245);
    }
    const metal={x:0,y:0,r:0};project(metal,2.22+.06*sin(1.96*t));
    for(const p of substrate)project(p,-.044*cos(p.r-.9*t)-.129*exp(-p.r*.47));
    const sorted=substrate.slice().sort((a,b)=>a.Z-b.Z);
    for(const [a,j] of edges){
      const b=substrate[j],light=min(a.rim,b.rim);
      const active=a.r<1.1&&b.r<1.1;
      line(c,a.X,a.Y,b.X,b.Y,light*(active?.78:.35),active?2.6:1.9);
      line(c,a.X,a.Y-1,b.X,b.Y-1,light*.24,.8);
    }
    for(const p of sorted){
      const {X:x,Y:y,R:r,rim}=p;
      const light=.77+.15*sin(p.Z*.41+.7*t);
      c.globalAlpha=sat(rim*light);
      c.drawImage(balls[p.r<1.1?1:0],x-r,y-r,r*2,r*2);
      if(p.r>1.1)continue;
      const A=(.47*t+.36*p.x+3)%1;
      line(c,x,y,metal.X,metal.Y,.41+.1*sin(t*1.42+p.x),1.1);
      dot(c,mix(x,metal.X,A),mix(y,metal.Y,A),1.74,.98*sin(A*PI));
    }
    const r=metal.R*2.47;
    halo(c,metal.X,metal.Y,r*2.66,.69);
    c.globalAlpha=1;c.drawImage(balls[1],metal.X-r,metal.Y-r,2*r,2*r);
  });

  // Keep only one copy of the original image in the portable file.
  const dialog=$('#palace-view'),scrollport=$('.guide-scroll'),large=$('img',scrollport),zoom=$('#guide-zoom');
  const preview=$('#show-palace'),close=$('#guide-close');
  function magnify(on){
    switchState(zoom,on,all('span',zoom));
    dialog.classList.toggle('zoomed',on);
    scrollport.scrollLeft=(scrollport.scrollWidth-scrollport.clientWidth)/2;
    scrollport.scrollTop=(scrollport.scrollHeight-scrollport.clientHeight)/2;
  }
  function guideAlt(){
    large.alt=tr('The Shenyang Imperial Palace guide, with three illustrated entrances to the architecture collection.',
      '沈阳故宫导览，文溯墨韵、高台帝阙、八旗雄风三个主题。');
  }
  langs.push(guideAlt);
  preview.addEventListener('click',()=>{
    const source=$('img',preview);
    if(!large.hasAttribute('src'))large.src=source.currentSrc||source.src;
    dialog.showModal();magnify(false);close.focus({preventScroll:true});
  });
  large.addEventListener('click',()=>magnify(!dialog.classList.contains('zoomed')));
  zoom.addEventListener('click',()=>magnify(!dialog.classList.contains('zoomed')));
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===scrollport)dialog.close()});
  dialog.addEventListener('close',()=>preview.focus({preventScroll:true}));

  distribute();byHash(location.hash);
  langs.forEach(f=>f());
  document.fonts.ready.then(()=>{pts.forEach((v,canvas)=>{if(visible(canvas,v))drawOnce(canvas)});schedule()});
})();
