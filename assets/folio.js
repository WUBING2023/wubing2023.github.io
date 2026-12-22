(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const root=document.documentElement, english=()=>root.lang==='en';
  const choose=(en,zh)=>english()?en:zh;
  const label=(el,text)=>el.setAttribute('aria-label',text);
  const press=(el,state)=>el.setAttribute('aria-pressed',String(state));
  const notice=$('.notice');
  const view=$('#cell-view'), drive=$('#drive');
  const menu=$('#menu'), bio=$('#bio-long'), work=$('#work'),home=$('#home');
  const sheets=[menu,bio], studies=$('.studies'), mast=$('.mast');
  const original=all('[data-zh]').map(el=>[el,el.textContent]);
  const labels=all('[data-label]').map(el=>[el,el.getAttribute('aria-label')]);
  const compact=matchMedia('(max-width:940px) and (orientation:portrait),(max-width:700px)');
  const data=window.lensState={values:[0,0,0],index:-1,reveal:1,instant:false,command:0};

  // Native scroll controls every chapter. Remember the same place when the copy reflows.
  function header(){
    const box=studies.getBoundingClientRect();
    const at=scrollY > innerHeight*(compact.matches?.072:.165);
    root.classList.toggle('beyond',at);
    const edge=mast.offsetHeight*.5;
    root.classList.toggle('paper',box.top<=edge && box.bottom>edge);
  }
  window.addEventListener('scroll',header,{passive:true});
  window.addEventListener('resize',header);
  window.addEventListener('pageshow',header);
  const refresh=()=>document.dispatchEvent(new Event('folioresize'));
  function modeName(){
    const dark=root.dataset.theme==='dark';
    const theme=$('#theme');
    theme.title=dark?choose('Use light mode','切换到浅色模式'):choose('Use dark mode','切换到深色模式');
    label(theme,theme.title);
    $('#language').title=choose('Switch to Chinese','切换到英文');
    $('#language span').lang=choose('zh-CN','en');
    $('meta[name=theme-color]').content=dark?'#030405':'#efefea';
  }
  function reword(){
    const anchors=all('#home,#work,.study,.archive,#contact');
    const anchor=anchors.filter(el=>el.getBoundingClientRect().top<innerHeight*.35).pop();
    const prev=anchor?.getBoundingClientRect().top;
    root.lang=english()?'zh-CN':'en';
    for(const [el,en] of original)el.textContent=choose(en,el.dataset.zh);
    for(const [el,en] of labels)label(el,choose(en,el.dataset.label));
    modeName(); updateValues(); syncView(view.value);
    document.dispatchEvent(new Event('languagechange'));
    if(anchor)window.scrollBy({top:anchor.getBoundingClientRect().top-prev,behavior:'instant'});
    header(); refresh();
  }
  $('#theme').addEventListener('click',()=>{
    root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
    try{localStorage.setItem('bw:lab-theme',root.dataset.theme);} catch{}
    modeName(); refresh();
  });
  $('#language').addEventListener('click',reword);
  all('#menu-links a').forEach((a,i)=>a.style.setProperty('--i',i));
  sheets.forEach(panel=>{
    const opener=$('button[aria-controls="'+panel.id+'"]');
    opener.addEventListener('click',()=>{panel.showModal(); panel.scrollTop=0;});
    panel.addEventListener('click',event=>{
      if(event.target===panel||event.target.closest('.exit,a'))panel.close();
    });
    panel.addEventListener('close',()=>{refresh();header()});
  });
  document.addEventListener('click',event=>{
    const a=event.target.closest('a[href^="#"]');
    if(!a || event.altKey||event.shiftKey||event.ctrlKey||event.metaKey) return;
    const dest=$(a.getAttribute('href'));
    if(!dest)return;
    // Only explicit chapter navigation glides. Focus and native scrolling inside
    // an open control must not start a second animation under a fingertip.
    const hash=a.getAttribute('href');
    try {
      if(location.hash!==hash)history.pushState(null,'',hash);
      event.preventDefault();
      dest.scrollIntoView({behavior:'smooth',block:'start'});
    } catch { /* Let the browser perform its normal hash jump. */ }
    dest.setAttribute('tabindex','-1');
    dest.focus({preventScroll:true});
    dest.addEventListener('blur',()=>dest.removeAttribute('tabindex'),{once:true});
  });

  const network=window.BinWuNetwork,genes=all('[data-gene]');
  let which=1,before=100;
  const samples=Array.from({length:101},(_,i)=>network.forward(i/100).values);
  const exact=network.exact;
  function calculation(terms,y){
    const result=terms.filter(Boolean).map((v,i)=>
      (v<0?(i?' − ':'−'):i?' + ':'')+exact(v)).join('')||'0';
    const eq=Math.abs(Number(network.signed(y).replace('−','-'))-y)<.000001?' = ':' ≈ ';
    return 'Δx'+'₁₂₃'[which]+' = '+result+eq+network.signed(y);
  }
  function syncView(n){
    view.value=n;data.shown=Number(view.value);
    view.style.setProperty('--percent',view.value+'%');
    const v=Number(view.value);
    all('[data-cell-view]').forEach(btn=>press(btn,+btn.dataset.cellView===v));
    view.setAttribute('aria-valuetext',choose(v+'% model, '+(100-v)+'% cell',v+'% 模型，'+(100-v)+'% 细胞'));
  }
  data.syncView=syncView;
  function setView(n,instant=false,acquire=true){
    const entered=1-work.getBoundingClientRect().top/home.clientHeight;
    if(acquire)data.stopAt=Math.min(.963,Math.max(.268,entered-.002));
    data.reveal=Number(n)/100;data.instant=instant;data.command++;
    if(instant)syncView(n);
  }
  function updateValues(){
    const c=drive.valueAsNumber/100;
    $('#amplitude').textContent=c.toFixed(2);
    drive.style.setProperty('--percent',drive.value+'%');
    drive.setAttribute('aria-valuetext',c.toFixed(2));
    const result=network.forward(c);
    if(data.frame&&data.frame.layers[0][1]!==c)data.pulse=true;
    data.frame=result;
    data.values=result.values;
    genes.forEach((btn,i)=>{
      btn.querySelector('strong').textContent=network.signed(result.values[i]);
      const py=y=>29-36*y;
      const line=btn.querySelector('.response');
      if(!line.hasAttribute('d'))line.setAttribute('d',samples.map((row,j)=>
        (j?'L':'M')+(2+j*1.36).toFixed(2)+' '+py(row[i]).toFixed(3)).join(' '));
      const dot=btn.querySelector('circle');
      dot.setAttribute('cx',2+c*136);dot.setAttribute('cy',py(result.values[i]));
      press(btn,which===i);
    });
    $('#calculation').textContent=calculation(result.terms[which],result.values[which]);
    $('#sign-change').hidden=which!==2;
    $('#model-note').hidden=which===2;
    data.index=$('#model-demo').hidden?-1:which;
    if(data.index<0)data.hover=-1;
    const names=genes.map(btn=>btn.querySelector('span').textContent+' '+btn.querySelector('strong').textContent);
    $('#end-frame').setAttribute('aria-description',choose(
      'Illustrative predictions. ','预测示例。')+names.join(', ')+choose('. Use keys 1 to 3 to examine each gene.','。按数字键 1 至 3 查看相应基因。'));
    all('button[data-signal]').forEach(btn=>press(btn,+btn.dataset.signal===+drive.value));
  }
  function showExample(on){
    const question=$('#question'),demo=$('#model-demo');
    if(on)before=Math.round(data.reveal*100);
    question.hidden=on; demo.hidden=!on;
    $('#inspect-model').setAttribute('aria-expanded',String(on));
    setView(on?100:before); updateValues(); refresh();
    (on?drive:$('#inspect-model')).focus({preventScroll:true});
    const r=work.getBoundingClientRect();
    // Keep the instrument and the newly opened control in the same viewport.
    if(Math.abs(r.top)>3) work.scrollIntoView({block:'start',behavior:'smooth'});
  }
  $('#inspect-model').addEventListener('click',()=>showExample(true));
  $('#close-model').addEventListener('click',()=>showExample(false));
  all('[data-cell-view]').forEach(btn=>btn.addEventListener('click',()=>setView(btn.dataset.cellView)));
  genes.forEach((btn,i)=>btn.addEventListener('click',()=>{which=i;updateValues();setView(100)}));
  all('[data-signal]').forEach(btn=>btn.addEventListener('click',()=>{
    drive.value=btn.dataset.signal; updateValues();setView(100);
  }));
  view.addEventListener('input',()=>setView(view.value,true));
  drive.addEventListener('input',()=>{updateValues();if(data.reveal<1)setView(100)});
  // On the artwork, horizontal movement controls the representation. Vertical
  // swipes remain native scrolling, including iOS pointer cancellation.
  const surface=$('#end-frame');
  let brush=null,ignoreClick=false;
  function endpoint(px,py){
    if((data.progress??0)<.80)return -1;
    const r=$('#plate').getBoundingClientRect();
    return network.endpoint((px-r.left)/r.width,(py-r.top)/r.height,r.width);
  }
  surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    ignoreClick=false;
    brush={id:e.pointerId,x:e.clientX,y:e.clientY,width:surface.getBoundingClientRect().width,prev:Math.round((data.progress??1)*100)};
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('touchmove',e=>{
    if(!brush||e.touches.length!==1||!e.cancelable)return;
    const p=e.touches[0];
    if(Math.abs(p.clientX-brush.x)>Math.abs(p.clientY-brush.y))e.preventDefault();
  },{passive:false});
  surface.addEventListener('pointermove',e=>{
    if(!brush){
      if(e.pointerType==='mouse'){
        data.hover=endpoint(e.clientX,e.clientY);
        surface.style.cursor=data.hover<0?'ew-resize':'pointer';
      }
      return;
    }
    if(brush.id!==e.pointerId)return;
    const dx=e.clientX-brush.x,dy=e.clientY-brush.y;
    if(!ignoreClick && (Math.abs(dx)<5 || Math.abs(dx)<Math.abs(dy)))return;
    ignoreClick=true;
    data.hover=-1;
    setView(Math.max(0,Math.min(100,Math.round(brush.prev+dx*160/brush.width))),true);
  });
  surface.addEventListener('pointerleave',()=>{data.hover=-1});
  surface.addEventListener('lostpointercapture',()=>{brush=null});
  surface.addEventListener('pointercancel',()=>{brush=null;ignoreClick=true});
  // A synthetic click may be cancelled just after a touch drag. Commit a
  // tap on its own pointer-up. Keyboard activation uses the separate click.
  function chooseSurface(id){
    data.hover=-1;
    if(id<0){
      const from=data.moving?data.reveal:(data.progress??1);
      setView(from>.49?0:100);return;
    }
    which=id;
    if($('#model-demo').hidden)showExample(true);
    else{updateValues();setView(100)}
  }
  surface.addEventListener('pointerup',e=>{
    if(!brush || e.pointerId!==brush.id)return;
    const tap=!ignoreClick && Math.hypot(e.clientX-brush.x,e.clientY-brush.y)<8;
    brush=null;
    if(tap)chooseSurface(endpoint(e.clientX,e.clientY));
  });
  surface.addEventListener('click',e=>{if(e.detail===0)chooseSurface(-1)});
  surface.addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey||!/^[123]$/.test(event.key))return;
    event.preventDefault();chooseSurface(Number(event.key)-1);
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||$('dialog[open]'))return;
    if(!$('#model-demo').hidden && work.getBoundingClientRect().top<innerHeight*.65 && work.getBoundingClientRect().bottom>innerHeight*.28){
      e.preventDefault(); showExample(false);
    }
  });

  setView(view.value,true,false);updateValues();header();modeName();
  root.dataset.ready='true';
  let hide;
  const email=$('#contact .write .copy');
  function clearCopy(){
    clearTimeout(hide);
    email.classList.remove('confirmed');
    notice.textContent='';
    notice.classList.remove('quiet');
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('a[href^="#"]'))clearCopy();
  });
  for(const button of all('[data-copy]')){
    button.addEventListener('click',async()=>{
      const text=button.dataset.copy;
      let ok=false;
      try {await navigator.clipboard.writeText(text);ok=true;}
      catch {
        const buf=document.createElement('textarea');
        buf.value=text;buf.style.cssText='position:fixed;inset:0 auto auto 0;opacity:0';
        buf.readOnly=true;
        document.body.append(buf);buf.select();
        try {ok=document.execCommand('copy');}catch{}
        buf.remove();button.focus({preventScroll:true});
      }
      clearCopy();
      if(ok&&button===email){
        email.classList.add('confirmed');
        notice.classList.add('quiet');
      }
      notice.textContent=(ok?(english()?'Copied  ':'已复制  '):(english()?'Select to copy  ':'请选中复制  '))+text;
      hide=setTimeout(clearCopy,ok?2500:9000);
    });
  }

  // Both edges of each ribbon have eight cubic segments. The two halves
  // bowls of Bin’s B open into DNA and then form the membrane and nucleus.
  function foldLogo(mark){
    if(!mark?.animate||!window.CSS?.supports('clip-path','path("M0 0H1V1Z")'))return;
    const initial=mark.querySelector('.initial'),bead=mark.querySelector('.bead');
    const nucleus=mark.querySelector('.core'),rim=mark.querySelector('.rim'),pairs=mark.querySelector('.pairs');
    const xy=d=>d.match(/-?[\d.]+/g).map(Number);
    const stem=mark.querySelector('.stem');
    const lower=xy(initial.getAttribute('d')),upper=xy(nucleus.getAttribute('d'));
    const ring=xy('M22.55 27.75C19.775 28.15 17.488 27.913 15.844 27.063 14.2 26.212 13.2 24.75 13 22.7 12.767 20.933 13.467 19.106 14.719 17.443 15.97 15.78 17.774 14.281 19.748 13.174 21.722 12.067 23.867 11.35 25.8 11.25 29.767 11.1 31.994 12.728 32.78 15.017 33.565 17.306 32.907 20.256 31.104 22.75 29.3 25.244 26.35 27.283 22.55 27.75L22.45 26C24.967 25.7 27.278 24.111 28.876 22.15 30.474 20.189 31.359 17.856 31.024 16.067 30.689 14.278 29.133 13.033 25.85 13.25 23.9 13.417 22.1 14.072 20.559 15.022 19.019 15.972 17.737 17.217 16.824 18.561 15.911 19.906 15.367 21.35 15.3 22.7 15.25 24.45 16.175 25.387 17.544 25.831 18.912 26.275 20.725 26.225 22.45 26Z');
    const cell=xy(`M23.45 6.95
      C18.85 7 17.25 8.05 14.7 11.5 12.7 14 6.6 14.1 5.55 20.5 4 26.9 9.4 28.9 14.6 31.25 18.05 32.8 19.3 34.35 23.95 34.4 29.8 34.3 30.65 30 35.3 28.2 40.5 25.85 39.65 22.2 39.15 17.85 38.55 12.3 41.15 5.2 32.65 5.9 29.45 6.05 28.65 7.05 23.05 6.95
      L23.05 4.4
      C28.35 4.45 28.7 3.7 32.45 3.45 42.7 2.8 40.65 11.1 41.5 17.1 42.55 23.2 42.7 27.15 36.6 29.9 31.3 32.45 30.35 36.55 24.3 36.65 20 36.85 17.6 34.75 13.35 33.05 7.25 30.7 1.25 28.3 3.1 19.8 4.55 12.4 10.9 11.8 13 9.7 16.1 6.75 17.15 4.55 23.45 4.4Z`);
    function contour(coords){
      const p=coords.map(v=>+v.toFixed(3)),n=p.length/2;
      return 'M'+p.slice(0,2).join(' ')+'C'+p.slice(2,n).join(' ')+
        'L'+p.slice(n,n+2).join(' ')+'C'+p.slice(n+2).join(' ')+'Z';
    }
    const mask=path=>'path("'+contour(path)+'")';
    function ribbon(path,shape){
      const rect=document.createElementNS(mark.namespaceURI,'rect');
      rect.setAttribute('class',path.getAttribute('class'));
      rect.setAttribute('width',46);
      rect.setAttribute('height',40);
      rect.style.clipPath=mask(shape);
      path.replaceWith(rect);
      return rect;
    }
    const ink=ribbon(initial,lower),core=ribbon(nucleus,upper);
    stem.style.transformOrigin='0 0';
    const period=10000;
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    const move='cubic-bezier(.77,0,.175,1)';
    const tracks=[];
    function run(el,frames){
      tracks.push(el.animate(frames,{duration:period,iterations:Infinity}));
    }
    // Cubic through the hand-drawn intermediate contour. Matching tangents
    // let the pen pass through the bend without a stop or a kink.
    function through(a,m,b,t){
      const x=2*t-1,u=Math.abs(x),k=u*u*(3-2*u),side=x<0?a:b;
      return m.map((v,i)=>v+k*(side[i]-v)+.5*(b[i]-a[i])*x*(1-u)**2);
    }
    // Keep the earlier helix's pitch, tilt, stroke weights and travelling light.
    const {sin,cos,PI,abs,min,max,exp}=Math;
    const angle=-.238,wave=2*PI/42,height=11.2;
    const project=(x,y)=>[23+cos(angle)*x-sin(angle)*y,20+sin(angle)*x+cos(angle)*y];
    const unit=x=>max(0,min(1,x));
    const ease=x=>unit(x)**2*(3-2*unit(x));
    const bars=Array.from({length:10},(_,i)=>{
      const x=(i-4.5)*4.06;
      const line=document.createElementNS(mark.namespaceURI,'path');
      line.setAttribute('d','M0 -11V11');
      pairs.appendChild(line);
      return {line,x,frames:[]};
    });
    // Offset the centreline along its normal to keep equal stroke widths
    // through both the flat peaks and steep crossings.
    function strand(phase,side){
      const edge=[];
      for(const direction of [1,-1]){
        const d=direction*.87;
        for(let i=0;i<=8;i++){
          const x=direction*(5.25*i-21),u=wave*x+phase;
          const y=side*height*sin(u),dy=side*height*wave*cos(u),len=Math.hypot(1,dy);
          const tx=x+d*dy/len,ty=y-d/len;
          const step=direction*1.75*(1-d*y*wave*wave/len**3);
          if(i)edge.push(...project(tx-step,ty-step*dy));
          edge.push(...project(tx,ty));
          if(i<8)edge.push(...project(tx+step,ty+step*dy));
        }
      }
      return edge;
    }
    // At the hand-off, the two strands open on opposite sides of a pair
    // of tilted arcs. Each can close without crossing the other.
    function arc(rx,ry,end,side){
      const edge=[];
      for(const direction of [1,-1]){
        const a=rx-1.17*side*direction,b=ry-1.17*side*direction;
        for(let i=0;i<=8;i++){
          const t=direction*end*(i/4-1),step=direction*end/12;
          const x=a*sin(t),y=side*b*cos(t);
          const dx=step*a*cos(t),dy=-step*side*b*sin(t);
          if(i)edge.push(...project(x-dx,y-dy));
          edge.push(...project(x,y));
          if(i<8)edge.push(...project(x+dx,y+dy));
        }
      }
      return edge;
    }
    function enclose(a,m,b,t){
      const p=through(a,m,b,t);
      // As the end turns inward, preserve its width about the centreline.
      for(const i of [0,2,46,48]){
        const j=98-i,dx=p[j]-p[i],dy=p[j+1]-p[i+1];
        const f=.5*max(0,1.74/max(.01,Math.hypot(dx,dy))-1);
        p[i]-=dx*f; p[j]+=dx*f;
        p[i+1]-=dy*f; p[j+1]+=dy*f;
      }
      return p;
    }
    function helix(t){
      const phase=1.39*cos(PI*t),x=18.5-37*t;
      return {back:strand(phase,-1),front:strand(phase,1),phase,x,
        point:[...project(x,height*sin(wave*x+phase)),2.32]};
    }
    function play(){
      const phase=tracks[0]?.effect.getComputedTiming().progress||0;
      for(const a of tracks)a.cancel();
      tracks.length=0;
      const rest=[17.83,18.4,1,0],inside=[24.3,19.1,3.2];
      const dot=([x,y,r,opacity=1])=>({transform:'translate('+x+'px,'+y+'px) scale('+r+')',opacity});
      const outline=[],pearl=[],second=[];
      const quiet=reduced.matches;
      const set=(offset,a,b,p,mate=1,alpha=1)=>{
        const stroke={offset,clipPath:mask(a)},point={offset,...dot(p)};
        if(quiet){stroke.fillOpacity=alpha;point.opacity*=alpha;}
        outline.push(stroke);
        second.push({offset,clipPath:mask(b),fillOpacity:mate*alpha});
        pearl.push(point);
      };
      const motion=(from,to,n,at)=>{
        for(let i=0;i<=n;i++)at(i/n,i===n?to:from+(to-from)*i/n);
      };
      const fade=(el,a,b,c,d)=>run(el,[[0,0],[a,0],[b,1],[c,1],[d,0],[1,0]]
        .map(([offset,opacity])=>({offset,opacity})));
      for(const bar of bars)bar.frames.length=0;
      function pairFrame(offset,h){
        for(const {x,frames} of bars){
          const a=wave*x+h.phase,span=max(.1,abs(height*sin(a))-1.66);
          const light=.57+.24*cos(a)+.36*exp(-((x-h.x)**2)/11);
          const [px,py]=project(x,0);
          frames.push({offset,transform:'translate('+px+'px,'+py+'px) rotate('+angle+'rad) scaleY('+span/11+')',
            opacity:ease((span-.42)/2.82)*unit(light)});
        }
      }
      if(quiet){
        const h=helix(.45);
        for(const [offset,alpha] of [[0,1],[.195,1],[.23,.26]])set(offset,lower,upper,rest,1,alpha);
        for(const [offset,alpha] of [[.23,.26],[.265,1],[.51,1],[.545,.26]])
          set(offset,h.back,h.front,h.point,.8,alpha);
        for(const [offset,alpha] of [[.545,.26],[.58,1],[.82,1],[.855,.26]])
          set(offset,cell,ring,inside,1,alpha);
        for(const [offset,alpha] of [[.855,.26],[.89,1],[1,1]])set(offset,lower,upper,rest,1,alpha);
        run(stem,[[0,1],[.195,1],[.23,.26],[.231,0],[.854,0],[.855,.26],[.89,1],[1,1]]
          .map(([offset,opacity])=>({offset,opacity})));
        pairFrame(0,h);pairFrame(1,h);
        fade(pairs,.23,.27,.505,.545);
        fade(rim,.545,.585,.815,.855);
      }else{
        const outer=arc(18.1,14.85,2.22,1),inner=arc(10.7,8.2,2.02,-1);
        const last=helix(1);
        const breath=cell.map((v,i)=>v+(i%2
          ? .95*Math.sin(cell[i-1]*.24)
          : 1.18*Math.sin(cell[i+1]*.24)));
        const first=helix(0);
        const bowl=arc(16,12.8,1.43,1),arch=arc(16,12.8,1.43,-1);
        set(0,lower,upper,rest);
        // The stem draws in to the waist of the B as the two bowls unwind.
        const stemFrames=[];
        function anchor(time,a,b,open){
          const x=(b[0]+b[98])*.5,y=(b[1]+b[99])*.5;
          const dx=((a[0]+a[98])*.5-x)/30.45,dy=((a[1]+a[99])*.5-y)/30.45;
          const s=1-ease(open/.45),w=.08+.92*s;
          const m=[w,0,dx,dy,x-w*16.85-4.89*dx,y-4.89*dy];
          stemFrames.push({offset:time,opacity:1-ease((open-.23)/.21),transform:'matrix('+m.join(',')+')'});
        }
        // Retain the weight of the engraved stroke when its tips rotate
        // through a tight angle on their way from the bowls to the helix.
        function openBowl(path,curve,helix,t){
          const p=through(path,curve,helix,t);
          for(let i=0;i<=48;i+=2){
            const j=98-i,dx=p[j]-p[i],dy=p[j+1]-p[i+1];
            const k=i===0?i:i-2,l=i===48?i:i+2;
            const tx=p[l]-p[k]+p[98-l]-p[98-k],ty=p[l+1]-p[k+1]+p[99-l]-p[99-k];
            const d=Math.hypot(tx,ty)||1,nx=-ty/d,ny=tx/d;
            const f=.5*max(0,1.57-(dx*nx+dy*ny))*ease(8*t)*ease(8-8*t);
            p[i]-=nx*f;p[j]+=nx*f;p[i+1]-=ny*f;p[j+1]+=ny*f;
          }
          return p;
        }
        motion(.118,.292,48,(t,time)=>{
          const a=openBowl(lower,bowl,first.back,t),b=openBowl(upper,arch,first.front,t);
          anchor(time,a,b,t);
          const f=ease((t-.53)/.41);
          const x=(b[48]+b[50])/2,y=(b[49]+b[51])/2;
          const k=ease((t-.74)/.26);
          const point=[x+(first.point[0]-x)*k,y+(first.point[1]-y)*k,1+1.32*f,f];
          set(time,a,b,point,1-.2*ease(t));
        });
        motion(.292,.515,60,(t,time)=>{
          const h=helix(t);
          set(time,h.back,h.front,h.point,.8);
          pairFrame(time,h);
        });
        fade(pairs,.29,.323,.482,.515);
        // One strand closes into the membrane, the other into the nucleus.
        motion(.515,.625,22,(t,time)=>{
          const a=.8+.2*ease(t);
          set(time,enclose(last.back,outer,cell,t),enclose(last.front,inner,ring,t),
            through(last.point,[15.5,24.1,2.77],inside,t),a);
        });
        const drift=ring.map((v,i)=>i%2
          ? 20+1.035*(v-20)-.105*(ring[i-1]-23)
          : 23+1.035*(v-23)+.105*(ring[i+1]-20));
        motion(.625,.785,16,(t,time)=>{
          set(time,through(cell,breath,cell,t),through(ring,drift,ring,t),through(inside,[22.6,19.7,3.54],inside,t));
        });
        // Both loops open along their own curvature, then meet at the stem.
        motion(.785,.93,42,(t,time)=>{
          const f=ease(t*2.6);
          const p=inside.map((v,i)=>v+(rest[i]-v)*(i===2?f:ease(t)));
          const a=openBowl(lower,bowl,cell,1-t),b=openBowl(upper,arch,ring,1-t);
          anchor(time,a,b,1-t);
          set(time,a,b,[...p,1-f]);
        });
        run(stem,[{...stemFrames[0],offset:0},...stemFrames,{...stemFrames.at(-1),offset:1}]);
        set(1,lower,upper,rest);
        rim.style.transformOrigin='23px 20px';
        run(rim,[
          [0,0,.92,-15],[.578,0,.92,-15],[.635,1,1,0],
          [.705,1,1.04,4],[.77,1,1,0],[.814,0,.93,12],[1,0,.93,12]
        ].map(([offset,opacity,s,r])=>({offset,opacity,transform:'rotate('+r+'deg) scale('+s+')',easing:move})));
      }
      for(const {line,frames} of bars)run(line,frames);
      run(ink,outline);
      run(core,second);
      run(bead,pearl);
      if(phase)for(const a of tracks)a.currentTime=phase*period;
    }
    play();
    reduced.addEventListener?.('change',play);
  }
  foldLogo($('.brand .fold'));
})();
