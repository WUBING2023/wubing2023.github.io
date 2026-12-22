/* Chapter entrances, two star counts and the PaperSpine community directory. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
  const {sin,cos,sqrt,PI,min,max,round,exp}=Math;

  // Enter once, without taking over wheel or touch scrolling. Use an
  // animation only after intersection, so a fast jump never hides a title.
  const appear=new IntersectionObserver(rows=>{
    for(const row of rows)if(row.isIntersecting){
      const node=row.target;
      node.classList.add('arrived');
      appear.unobserve(node);
    }
  },{rootMargin:'0px 0px -3% 0px'});
  all('.study-head,.report h3,.side h2,.entries>details,.entries>.record,#contact h2,#contact .write,#contact .profile,.end').forEach(el=>appear.observe(el));


  // These marks identify affiliations reported by individuals. Do not
  // infer an institution's own use, or group the star count by affiliation.
  function community(count,box,entries){
    const directory=$('#affiliations'),keys=all('.marks button');
    const title=$('.mark-title'),caption=$('.mark-ref'),back=$('#restore-stars');
    const stage=box.parentNode,anchor=$('.mark-anchor'),label=$('.mark-description');
    const compact=matchMedia('(max-width:1120px) and (orientation:portrait),(max-width:700px) and (min-height:536px),(max-width:559px)');
    const elang=(en,zh)=>document.documentElement.lang==='en'?en:zh;
    const arrange=()=>{
      if(compact.matches){
        if(directory.parentElement!==stage)stage.append(directory);
      }else if(directory.parentElement===stage)anchor.after(directory);
    };
    arrange();compact.addEventListener('change',arrange);
    const idle=()=>elang('Choose a mark to reshape the stars.','选一个标志，看星点如何重组。');
    const action=()=>elang('Individual trials','个人试用记录');
    let locked=null,over=null,focused=null,active=null,rendered=null,automatic=null;
    let cycle=0,period=3.45,cue=0,ready=false,timer,waitForExit;
    const sequence=['tsinghua','huawei','stanford','jlu','amd','pku','spacex','sjtu','nus','fudan','deepseek','zju','ustc','tencent','ucas','nju','imperial','alibaba','whu','sysu','baidu','tongji','ntu','meituan'];
    const plotted=new Float32Array(count*2);
    let start,target,imprint,age=0,level=0,origin=0,changing=false;
    const cache=new Map();
    function sample(key){
      const image=key.querySelector('img'),id=key.dataset.mark;
      if(!image.complete)return null;
      if(!image.naturalWidth){cache.set(id,null);return null}
      if(cache.has(id))return cache.get(id);
      const [left,top,w,h]=key.dataset.box?key.dataset.box.split(',').map(Number):
        [0,0,image.naturalWidth,image.naturalHeight];
      const wide=key.parentElement.classList.contains('companies')||['nus','imperial'].includes(id);
      const width=wide?.546:.418,height=id==='meituan'?.276:wide?.29:.42;
      const ratio=Math.min(width/w,height/h);
      const dw=round(w*ratio*880),dh=round(h*ratio*880);
      const plate=document.createElement('canvas');
      plate.width=dw;plate.height=dh;
      const ink=plate.getContext('2d',{willReadFrequently:true});
      ink.imageSmoothingQuality='high';
      // For viewBox-only SVGs, a source rectangle may resolve to an empty
      // intrinsic viewport. Size the whole SVG, then read its ink band.
      if(id==='amd')ink.drawImage(image,0,-top*dh/h,dw,24*dh/h);
      else if(!key.dataset.box)ink.drawImage(image,0,0,dw,dh);
      else ink.drawImage(image,left,top,w,h,0,0,dw,dh);
      const mark={plate,points:null,opacity:wide?.13:.31,reverse:id!=='meituan'};
      cache.set(id,mark);
      // Browsers can isolate neighboring files when index.html is opened
      // directly. Keep the mark legible there without requesting pixel access.
      // The standalone edition embeds the originals and always samples them.
      if(location.protocol==='file:'&&image.src.startsWith('file:'))return mark;
      let rgba;
      try{rgba=ink.getImageData(0,0,dw,dh)}
      catch(err){if(err.name==='SecurityError')return mark;throw err}
      const data=rgba.data;
      const sum=new Float32Array(dw*dh);
      let mass=0;
      for(let j=0;j<sum.length;j++){
        const k=j*4,alpha=data[k+3]/255;
        const luma=(.245*data[k]+.65*data[k+1]+.105*data[k+2])/255;
        const fill=id==='meituan'?luma:id==='stanford'&&data[k+1]>data[k]?0:1-luma;
        const coverage=alpha*min(1,max(0,(fill-.083)*1.88));
        mass+=coverage;
        data[k]=238;data[k+1]=244;data[k+2]=250;data[k+3]=255*coverage;
        sum[j]=mass;
      }
      if(mass<10){cache.set(id,null);return null}
      // Stratified sampling preserves lettering, narrow rings and counters.
      // Use the *whole* PaperSpine cluster for each mark. The marks are
      // examples, not frequency buckets. No individuals are identified.
      const points=new Float32Array(count*2);
      for(let j=0,k=0;j<count;j++){
        const q=(j+.5+.44*sin(j*121.4173))*mass/count;
        while(k<sum.length-1&&sum[k]<q)k++;
        points[j*2]=.326+(k%dw+.5+.49*sin(j*14.63)-dw*.5)/880;
        points[j*2+1]=.265+((k/dw|0)+.5+.48*sin(j*95.6)-dh*.5)/880;
      }
      // Under the moving grains, the thinnest strokes of the seals
      // regain a little contrast only after the grains have settled.
      ink.putImageData(rgba,0,0);
      mark.points=points;
      return mark;
    }
    // Sort into matching spatial partitions. Without this permutation the
    // letters would cross one another randomly on every change of mark.
    function pair(a,b){
      const rows=Array.from({length:count},(_,i)=>i*2),order=rows.slice();
      const out=new Float32Array(count*2);
      rows.sort((i,j)=>a[i]-a[j]);order.sort((i,j)=>b[i]-b[j]);
      const step=Math.max(20,round(sqrt(count)*1.29));
      for(let i=0;i<count;i+=step){
        const x=rows.slice(i,i+step).sort((u,v)=>a[u+1]-a[v+1]);
        const y=order.slice(i,i+step).sort((u,v)=>b[u+1]-b[v+1]);
        for(let j=0;j<x.length;j++){
          const u=x[j],v=y[j];out[u]=b[v];out[u+1]=b[v+1];
        }
      }
      return out;
    }
    function name(){
      const current=active?.dataset.mark;
      const trial=active&&!['spacex','amd'].includes(current);
      const atlas=active&&!['deepseek','baidu','stanford'].includes(current);
      title.textContent=active?active.getAttribute('aria-label'):idle();
      caption.textContent=!active?'':trial&&atlas?elang('Trial records and GitHub profiles','个人试用记录及 GitHub 公开资料'):
        trial?action():elang('GitHub profiles','GitHub 公开资料');
      back.hidden=!active;
      label.classList.toggle('showing',!!active);
      label.setAttribute('aria-live',locked?'polite':'off');
    }
    function show(){
      const key=locked||focused||over||automatic;
      if(active===key)return;
      active=key;name();
      for(const b of keys)b.classList.toggle('in-view',b===key);
      box.classList.toggle('lettered',!!key);
      if(key){
        label.animate?.([{opacity:.34,translate:'0 2px'},{opacity:1,translate:'0 0'}],{duration:330,easing:'ease-out'});
      }
    }
    function expire(){
      clearTimeout(timer);automatic=null;period=6.5;cycle=0;
    }
    function pin(key){
      expire();over=null;focused=null;locked=key;
      for(const b of keys)b.setAttribute('aria-pressed',String(b===key));
      show();
    }
    function reset(){
      if(locked)waitForExit=locked;
      pin(null);
    }
    back.addEventListener('click',()=>{
      const chosen=locked,hasFocus=back.matches(':focus-visible');
      reset();
      if(chosen&&hasFocus)chosen.focus({preventScroll:true});
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!e.defaultPrevented&&active&&!$('dialog[open]')){
        const rect=box.getBoundingClientRect();
        if(rect.bottom>0&&rect.top<innerHeight){reset();e.preventDefault()}
      }
    });
    document.addEventListener('languagechange',name);
    entries[0].addEventListener('toggle',()=>{if(!compact.matches&&!entries[0].open)reset()});
    keys.forEach(key=>{
      key.addEventListener('pointerenter',e=>{
        if(e.pointerType==='touch'||locked||waitForExit===key)return;
        clearTimeout(timer);
        timer=setTimeout(()=>{expire();over=key;show()},90);
      });
      key.addEventListener('pointerleave',e=>{
        if(e.pointerType==='touch')return;
        clearTimeout(timer);
        if(waitForExit===key)waitForExit=null;
        // A brief pass over B can cancel A's exit before B has entered.
        // Release whichever preview is still visible, never a pinned mark.
        if(over)timer=setTimeout(()=>{over=null;show()},130);
      });
      key.addEventListener('focus',()=>{
        if(locked||!key.matches(':focus-visible')||waitForExit===key)return;
        expire();focused=key;show();
      });
      key.addEventListener('blur',()=>{
        if(waitForExit===key)waitForExit=null;
        if(focused===key){focused=null;show()}
      });
      key.addEventListener('click',()=>{
        if(locked===key){reset();return}
        waitForExit=null;pin(key);
        const rect=box.getBoundingClientRect(),nav=$('.mast').offsetHeight+9;
        if(rect.top<nav||rect.bottom>innerHeight-64){
          // On a short portrait screen the selected mark can be below
          // the fold. Bring the result back in full, under the fixed header.
          const y=compact.matches?rect.top-nav:rect.top<nav?rect.top-nav:rect.bottom+68-innerHeight;
          if(Math.abs(y)>2)window.scrollBy({top:y,behavior:'smooth'});
        }
      });
    });
    function tick(dt){
      if(!locked&&!over&&!focused&&(compact.matches||entries[0].open)){
        cycle+=dt;
        if(cycle>=period){
          cycle=0;
          if(automatic){automatic=null;period=3.9;}
          else{
            automatic=keys.find(b=>b.dataset.mark===sequence[cue++%sequence.length]);
            period=4.48;
          }
          show();
        }
      }
      if(ready&&active!==rendered){
        const next=active&&sample(active);
        const failed=active&&!next&&cache.has(active.dataset.mark);
        if(failed)box.dataset.missing=active.dataset.mark;
        else delete box.dataset.missing;
        if(!active||next||failed){
          start.set(plotted);
          imprint=next;
          target=next?.points?pair(start,next.points):null;
          rendered=active;
          box.dataset.figure=next?active.dataset.mark:'stars';
          age=0;origin=level;changing=true;
        }
      }
      if(!ready){start=new Float32Array(count*2);ready=true;box.dataset.figure='stars'}
      if(changing){
        age=min(1,age+dt/((locked||over||focused) ? .95 : 1.29));
        if(age===1)changing=false;
      }
      const k=age*age*(3-2*age);
      level=origin+((target?1:0)-origin)*k;
      return {plotted,start,target,k,changing,level,imprint};
    }
    return tick;
  }
  function starmap(){
    const box=$('#starmap'),canvas=box.querySelector('canvas'),ctx=canvas.getContext('2d');
    const entries=all('#open-source .entries details'),links=all('#starmap button');
    const total=entries.map(el=>Number(el.querySelector('.year').textContent.replace(/[^0-9]/g,'')));
    const tick=community(total[0],box,entries);
    let pick=-1,focus=-1,active=false,raf=0,prev=0,t=0,buffer,W,H;
    let localPlate=null,localFade=0;
    const zoom=[0,0],origin=[.336,.811],base=[.528,.327];
    let seed=445438;
    const rng=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
    const bell=()=>1.732*(rng()+rng()+rng()+rng()-2);
    const groups=total.map((count,j)=>{
      const stars=new Float32Array(count*7);
      for(let i=0;i<count;i++){
        const k=i*7,u=rng();
        const r=.03+.95*u**.92;
        const core=r<.22;
        const arm=rng()<.5?0:PI;
        const stray=rng()<.15;
        const a=stray||core?rng()*2*PI:arm+4.02*r+.19*bell();
        const spread=(stray?.103:.035+.046*r)*bell();
        const rr=max(.008,r+spread);
        stars[k]=rr>.90?.90+.124*(1-exp(-8*(rr-.90))):rr;
        stars[k+1]=a;
        stars[k+2]=bell()*(stray?.089:core?.064:.032);
        stars[k+3]=.42+.57*rng();
        stars[k+4]=.2+1.22*rng();
        stars[k+5]=6*rng();
        stars[k+6]=rng()>.986?1:0;
      }
      links[j].setAttribute('aria-controls',entriesId(j));
      return stars;
    });
    function entriesId(j){
      const id='repository-'+j;
      entries[j].id=id;return id;
    }
    function refresh(){
      for(let j=0;j<links.length;j++){
        links[j].setAttribute('aria-expanded',String(entries[j].open));
        entries[j].classList.toggle('tracked',(focus>=0?focus:pick)===j);
      }
    }
    links.forEach((btn,i)=>{
      btn.addEventListener('click',()=>{
        const row=entries[i];
        row.open=!row.open;refresh();
        const box=row.querySelector('summary').getBoundingClientRect();
        if(row.open&&(box.bottom>innerHeight*.72||box.top<70))row.scrollIntoView({block:'center',behavior:'smooth'});
      });
      entries[i].addEventListener('toggle',refresh);
      for(const target of [btn,entries[i]]){
        target.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'){pick=i;refresh();}});
        target.addEventListener('pointerleave',()=>{pick=-1;refresh();});
        target.addEventListener('focusin',()=>{focus=i;refresh();});
        target.addEventListener('focusout',()=>{focus=-1;refresh();});
      }
    });
    refresh();
    function layout(){
      const r=canvas.getBoundingClientRect();
      W=round(min(1180,max(620,r.width*max(1.8,devicePixelRatio))));
      H=round(W*.58);
      canvas.width=W;canvas.height=H;
      buffer=ctx.createImageData(W,H);
      for(let i=0;i<buffer.data.length;i+=4){
        buffer.data[i]=238;buffer.data[i+1]=244;buffer.data[i+2]=250;
      }
    }
    const emit=(pixels,addr,a)=>{
      pixels[addr]+=(255-pixels[addr])*min(1,a);
    };
    function frame(now){
      raf=0;
      const dt=prev?min(.08,(now-prev)*.001):0;prev=now;t+=dt;
      if(!buffer)layout();
      const shape=tick(dt);
      const local=shape.imprint&&!shape.target;
      if(local)localPlate=shape.imprint;
      if(localPlate){
        localFade+=((local?1:0)-localFade)*(1-exp(-dt*6));
        if(!local&&localFade<.002){localPlate=null;localFade=0}
      }
      const pixels=buffer.data;
      for(let i=3;i<pixels.length;i+=4)pixels[i]=0;
      const selected=focus>=0?focus:pick;
      for(let j=0;j<2;j++){
        const points=groups[j];
        const target=selected<0?0:selected===j?1:-.57;
        zoom[j]+=(target-zoom[j])*(1-exp(-dt*6.6));
        const k=zoom[j],p=(j?-.32:.235)+.078*sin(.48*t+j);
        const phi=(j?.71:1.01)+.132*sin(.29*t+j*2)+k*.13;
        const cosP=cos(p),sinP=sin(p),tilt=cos(phi),lift=sin(phi);
        const R=.308*W*sqrt(total[j]/total[0])*(1+.055*k);
        const cx=W*origin[j],cy=H*(base[j]+.016*sin(t*.53+j*2));
        const scale=3.26*(W/810)**1.29*(1+k*.57)*(j?1:1-localFade);
        for(let i=0;i<points.length;i+=7){
          const radius=points[i],phase=points[i+1]+t*(j?-.158:.119);
          const xx=radius*cos(phase),y=radius*sin(phase);
          const yy=y*tilt-points[i+2]*lift,z=y*lift+points[i+2]*tilt;
          const perspective=R/(1-.125*z);
          let x=cx+(xx*cosP+yy*sinP)*perspective,dy=cy+(yy*cosP-xx*sinP)*perspective;
          if(j===0){
            const n=i*2/7;
            if(shape.changing||shape.target){
              const k=shape.k;
              const spread=k*(1-k),drift=shape.level*(W/1500);
              const goalX=shape.target?shape.target[n]*W:x;
              const goalY=shape.target?shape.target[n+1]*W:dy;
              const sx=shape.start[n]*W,sy=shape.start[n+1]*W;
              x=sx*(1-k)+goalX*k+spread*(.34*(sy-goalY)+.045*W*sin(points[i+5]))+drift*sin(2.3*t+points[i+5]);
              dy=sy*(1-k)+goalY*k+spread*(.34*(goalX-sx)+.044*W*cos(points[i+5]))+drift*cos(1.73*t+points[i+5]);
            }
            shape.plotted[n]=x/W;shape.plotted[n+1]=dy/W;
          }
          if(x<2||x>=W-3||dy<2||dy>=H-3)continue;
          const u=x|0,v=dy|0,fx=x-u,fy=dy-v;
          let a=scale*points[i+3]*(.87+.52*z)*(.91+.27*sin(t*points[i+4]+points[i+5]));
          const core=1-min(1,3.4*radius);
          a*=1+.82*core;
          if(j===0&&shape.level){
            const s=shape.level;
            a=a*(1-s)+s*(W/760)**1.68*(1.25+2.2*points[i+3])*(1+.23*sin(points[i+5]+t*1.2));
          }
          const n=4*(v*W+u)+3;
          const halo=.067*a;
          emit(pixels,n-4,halo*(1-fx));emit(pixels,n+8,halo*fx);
          emit(pixels,n-4*W,halo*(1-fy));emit(pixels,n+8*W,halo*fy);
          if(points[i+6]){
            a*=1.76;
            const shine=a*.23;
            emit(pixels,n-4,shine);emit(pixels,n+4,shine);
            emit(pixels,n-W*4,shine);emit(pixels,n+W*4,shine);
          }
          emit(pixels,n,a*(1-fx)*(1-fy));emit(pixels,n+4,a*fx*(1-fy));
          emit(pixels,n+W*4,a*(1-fx)*fy);emit(pixels,n+W*4+4,a*fx*fy);
        }
      }
      ctx.putImageData(buffer,0,0);
      if(localPlate||(shape.imprint&&shape.k>.62)){
        const {plate,points,opacity,reverse}=localPlate||shape.imprint;
        const w=plate.width*W/880,h=plate.height*W/880;
        ctx.save();
        ctx.globalAlpha=points?opacity*(shape.k-.62)/.38:localFade*.96;
        if(!points&&reverse)ctx.filter='grayscale(1) invert(1) brightness(1.7)';
        ctx.drawImage(plate,.326*W-w*.5,.265*W-h*.5,w,h);
        ctx.restore();
      }
      schedule();
    }
    function schedule(){
      if(active&&!document.hidden&&!raf)raf=requestAnimationFrame(frame);
    }
    new ResizeObserver(layout).observe(box);
    new IntersectionObserver(rows=>{
      active=rows.at(-1).isIntersecting;
      if(!active){cancelAnimationFrame(raf);raf=0;prev=0;}else schedule();
    }).observe(box);
    document.addEventListener('visibilitychange',schedule);
  }
  starmap();

})();
