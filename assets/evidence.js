/* Measured results. The figures consume the printed aggregate values.
   The order of dots is illustrative; no individual records are stored. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
  const E=(en,zh)=>document.documentElement.lang==='en'?en:zh;
  const {max,min,cos,sin,PI,abs,sqrt}=Math,TAU=PI*2;
  const clamp=n=>max(0,min(1,n));
  const ease=n=>{n=clamp(n);return n*n*(3-2*n)};
  const press=(b,on)=>b.setAttribute('aria-pressed',String(on));
  function toggle(btn){
    const on=btn.getAttribute('aria-pressed')!=='true';
    press(btn,on);
    const options=btn.querySelectorAll('span');
    options[0].hidden=on;options[1].hidden=!on;
    return on;
  }
  function fit(btn){
    if(!matchMedia('(max-width:1120px) and (orientation:portrait),(max-width:920px)').matches)return;
    const fig=btn.closest('.spread').querySelector('figure');
    const bottom=fig.getBoundingClientRect().bottom-innerHeight;
    if(bottom>-16){
      const available=btn.getBoundingClientRect().top-$('.mast').offsetHeight-12;
      window.scrollBy({top:max(0,min(bottom+24,available)),behavior:'smooth'});
    }
  }

  // One disk per task. The solid and outlined forms remain distinct in
  // monochrome at 320px and when enlarged.
  function tasks(){
    const grid=$('.grid32'),counts=$('.tasks figcaption b').textContent.split('/').map(Number);
    const group=document.createDocumentFragment();
    for(let i=0;i<counts[1];i++){
      const full=i<counts[0];
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('aria-hidden','true');
      svg.setAttribute('class',full?'won':'open');
      svg.style.setProperty('--order',(i%16)+Math.floor(i/16)*3);
      let border='',dots='';
      const k=1.57*i+.16*i*i;
      for(let j=0;j<78;j++){
        const a=j*TAU/78,r=28+.91*sin(a*5+k)+.63*cos(3*a-k)+.36*sin(12*a-k);
        border+=(j?'L':'M')+(32+r*cos(a)).toFixed(2)+' '+(32+r*sin(a)).toFixed(2);
      }
      if(full)for(let j=1;j<=131;j++){
        const a=j*2.399963+k,r=25*sqrt(j/132);
        const amp=(.35+.55*(sin(a-k)+1)*.5+.57*(r/25)**3).toFixed(2);
        dots+='M'+(32+r*cos(a)).toFixed(1)+' '+(32+r*sin(a)).toFixed(1)+'h'+amp;
      }
      svg.innerHTML='<path d="'+border+'Z" class="membrane"/>'+(full?
        '<path d="'+dots+'" fill="none" stroke="var(--bg)" stroke-opacity=".65" stroke-linecap="round" stroke-width="1.45"/>':'');
      group.appendChild(svg);
    }
    grid.replaceChildren(group);
  }
  tasks();
  $('.inspect-cell').addEventListener('click',e=>{
    const on=toggle(e.currentTarget);
    $('.tasks').hidden=on;$('.means').hidden=!on;
    fit(e.currentTarget);
  });

  // A point plot, not two cropped bars. The same two values move on one
  // calibrated ruler. There is a fixed reference at zero in the full view.
  function comparison(chart){
    const control=chart.querySelector('.scale-toggle'),ticks=chart.querySelector('.scale-ticks');
    const rail=chart.querySelector('.caliper');
    const low=Number(chart.dataset.low),high=Number(chart.dataset.high);
    const labels=['faint','lead'].map(key=>Number(chart.querySelector('.'+key+' b').textContent));
    function scale(wide){
      const start=wide?-1:low,end=wide?1:high;
      const position=x=>100*(x-start)/(end-start)+'%';
      rail.style.setProperty('--lo',position(labels[0]));
      rail.style.setProperty('--hi',position(labels[1]));
      const divisions=wide?40:30;
      const marks=document.createDocumentFragment();
      for(let i=0;i<=divisions;i++){
        const x=start+(end-start)*i/divisions;
        const mark=document.createElement('i');
        mark.style.left=(100*i/divisions)+'%';
        if(i%10===0){
          mark.textContent=wide?String(x).replace('-','−'):x.toFixed(2);
          if(x===0)mark.className='zero';
        }else if(i%5===0)mark.className='medium';
        marks.appendChild(mark);
      }
      ticks.replaceChildren(marks);
      rail.dataset.scale=wide?'full':'detail';
    }
    control.addEventListener('click',()=>scale(toggle(control)));
    scale(false);
  }
  all('.scale-chart').forEach(comparison);

  // Each sample keeps its responder status and group as the whole cohort
  // splits. All four counts are sufficient to reconstruct both views.
  const paper=$('#patient-figure'),matrix=$('#patients'),ctx=matrix.getContext('2d');
  const separate=$('.inspect-disease'),focus=$('.patient-count'),remaining=$('.other-count');
  // VERA-Patient v1.0.0, results/studies.csv, summed by model and condition.
  const cohorts={clinical:{selected:123,pft:118},rna:{selected:114,pft:113}};
  const choices=all('#patient-figure [data-case]');
  const allN=957,hit=295,top=198,rest=allN-top;
  let inputs='clinical',topHit=cohorts[inputs].selected,restHit=hit-topHit;
  const ratio=(a,b)=>(100*a/b).toFixed(1)+'%';
  let subset=false,amount=0,shown=0,visible=false,tick=0,last=0;
  function field(n,cx,cy,inside,outside){
    const cloud=[];
    // Uniform area density in a hollow disk. Sort by angle so that the
    // dark points form a readable fraction without binning the samples.
    for(let i=0;i<n;i++){
      const t=(i*.61803398875+.0013)%1,theta=t*TAU-PI/2;
      const r=sqrt(inside**2+(outside**2-inside**2)*(i+.5)/n);
      cloud.push({x:cx+r*cos(theta),y:cy+r*sin(theta),t});
    }
    return cloud.sort((a,b)=>a.t-b.t);
  }
  const whole=field(allN,600,385,177,360);
  const parts=[field(top,241,385,129,214),field(rest,842,385,146,329)];
  // Within each response class, assign the left-most samples to the
  // smaller group. Limit line crossings by preserving vertical order.
  const samples=[];
  function rebuild(){
    samples.length=0;
    for(const responder of [true,false]){
      const source=responder?whole.slice(0,hit):whole.slice(hit);
      source.sort((a,b)=>a.x-b.x);
      for(let group=0;group<2;group++){
        const end=group?restHit:topHit;
        const dest=responder?parts[group].slice(0,end):parts[group].slice(end);
        const start=source.splice(0,dest.length);
        const fromTop=(a,b)=>a.y-b.y;
        start.sort(fromTop);dest.sort(fromTop);
        for(let i=0;i<start.length;i++)samples.push({a:start[i],b:dest[i],responder,group});
      }
    }
  }
  rebuild();
  function render(){
    // The readout belongs to a settled group. Hide the old count before
    // its dots separate; never let labels and moving samples obscure each other.
    const showText=ease((shown-.28)/.38)*ease((.21-abs(amount-Number(subset)))/.18);
    focus.style.opacity=showText;remaining.style.opacity=subset?showText:0;
    ctx.clearRect(0,0,matrix.width,matrix.height);
    for(let pass=0;pass<2;pass++){
      ctx.beginPath();
      const filled=pass===1;
      for(const item of samples){
        if(item.responder!==filled)continue;
        const {a,b,group}=item;
        const k=ease((amount-.13*a.t)/.87);
        const flow=4*k*(1-k),enter=ease((shown-a.t*.38)/.62);
        const dx=b.x-a.x,dy=b.y-a.y,dir=group?1:-1;
        const fan=(a.t*TAU+dir*1.2);
        const x=a.x+k*dx+flow*(dir*13-.13*dy+22*sin(fan))+(1-enter)*.08*(a.x-600);
        const y=a.y+k*dy+flow*(.08*dx+22*cos(fan))+(1-enter)*.067*(a.y-385);
        const radius=(filled?6.56:5.43)*(.15+.85*enter)*(1-.18*flow);
        ctx.moveTo(x+radius,y);ctx.arc(x,y,radius,0,TAU);
      }
      ctx.fillStyle=filled?'#1a1d20':'#bfc1be';ctx.fill();
    }
  }
  function draw(now){
    tick=0;
    const dt=last?min(70,now-last):16;last=now;
    shown=clamp(shown+dt/1060);
    amount=clamp(amount+(subset?1:-1)*dt/950);
    render();
    if(visible&&(shown<1||amount!==+subset))tick=requestAnimationFrame(draw);
    else last=0;
  }
  function animate(){
    if(visible&&!tick)tick=requestAnimationFrame(draw);
  }
  function label(){
    if(amount!==+subset){focus.style.opacity=0;remaining.style.opacity=0;}
    focus.querySelector('b').textContent=subset?ratio(topHit,top):ratio(hit,allN);
    focus.querySelector('span').textContent=subset?E('Top fifth','前五分之一'):E('All samples','全部样本');
    remaining.querySelector('b').textContent=ratio(restHit,rest);
    remaining.setAttribute('aria-hidden',String(!subset));
    paper.querySelector('.unselected').setAttribute('aria-hidden',String(!subset));
    paper.querySelector('figcaption b').textContent=subset?topHit+' / '+top:hit+' / '+allN;
    paper.querySelector('figcaption span').textContent=subset?E('Responders in the top fifth','前五分之一中应答的样本'):
      E('Responders in all samples','全部样本中应答的样本');
    paper.querySelector('.unselected span').textContent=E('Responders in the rest','其余样本中应答的样本');
    paper.querySelector('.unselected b').textContent=restHit+' / '+rest;
    paper.classList.toggle('split',subset);
    const which=inputs==='clinical'?E('With clinical data','加入可用临床指标'):E('RNA and cancer type','仅用 RNA 与癌种');
    paper.querySelector('.match-count').textContent=which+' · '+E('Top fifth','前五分之一')+
      ' · VERA-Patient '+topHit+'/'+top+' · '+E('Local COMPASS PFT','本地重训 COMPASS PFT')+' '+cohorts[inputs].pft+'/'+top;
    const hitArea=$('.sample-toggle');
    press(hitArea,subset);
    hitArea.setAttribute('aria-label',subset?E('Show all samples','回看全部样本'):E('Separate the top fifth','分开看前五分之一和其余样本'));
  }
  separate.addEventListener('click',e=>{
    subset=toggle(e.currentTarget);label();animate();fit(e.currentTarget);
  });
  $('.sample-toggle').addEventListener('click',()=>separate.click());
  for(const button of choices)button.addEventListener('click',()=>{
    inputs=button.dataset.case;
    for(const b of choices)press(b,b===button);
    topHit=cohorts[inputs].selected;
    restHit=hit-topHit;
    rebuild();
    if(!subset)subset=toggle(separate);
    label();animate();
  });
  const options=all('.visit-grid button'),caption=$('#visit-figure figcaption');
  const total=options.reduce((n,b)=>n+Number(b.textContent),0);
  function describeVisit(){
    const active=options.find(b=>b.getAttribute('aria-pressed')==='true');
    caption.querySelector('span').textContent=E(active.dataset.en,active.dataset.cn);
    caption.querySelector('b').textContent=active.textContent+' / '+total;
  }
  options.forEach(button=>{
    const count=Number(button.textContent);
    const dots=document.createElementNS('http://www.w3.org/2000/svg','svg');
    dots.setAttribute('viewBox','0 0 88 72');
    dots.setAttribute('aria-hidden','true');
    for(let i=0;i<count;i++){
      const dot=document.createElementNS(dots.namespaceURI,'circle');
      dot.setAttribute('cx',4+8*(i%11));dot.setAttribute('cy',4+8*Math.floor(i/11));
      dot.setAttribute('r',2.16);dots.appendChild(dot);
    }
    button.appendChild(dots);
    button.addEventListener('click',()=>{
      options.forEach(b=>press(b,b===button));describeVisit();
    });
  });
  describeVisit();
  document.addEventListener('languagechange',()=>{label();describeVisit()});
  label();
  new IntersectionObserver(entries=>{
    visible=entries.at(-1).isIntersecting;
    if(visible)animate();
    else{cancelAnimationFrame(tick);tick=0;last=0;}
  },{threshold:.05}).observe(matrix);
  const observe=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){e.target.classList.add('seen');observe.unobserve(e.target);}
  },{threshold:.12});
  all('.spread figure').forEach(el=>observe.observe(el));
})();
