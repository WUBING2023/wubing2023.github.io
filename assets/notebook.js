/* The notebook uses three measured totals. The dots are anonymous slots.
   Changing the view never generates new biological data. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
  const dialog=$('#notebook'),scroll=$('.leaf-scroll');
  const en=()=>document.documentElement.lang==='en';
  const screen=$('#counter'),readout=$('#score-readout'),tally=$('.tally strong');
  const scores={base:98,swap:143,ours:144};
  let opener,guess='',which='ours',painted=0,tween;
  const dots=[];
  function draw(){
    if(dots.length)return;
    const group=document.createDocumentFragment();
    // Seven turns of light, one mark for each of the 447 places in a list.
    [40,47,56,64,72,80,88].forEach((n,ring)=>{
      const radius=104+ring*20;
      for(let i=0;i<n;i++){
        const a=(i+.25*(ring%2))*Math.PI*2/n-Math.PI*.5;
        const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
        dot.setAttribute('cx',(radius*Math.cos(a)).toFixed(2));
        dot.setAttribute('cy',(radius*Math.sin(a)).toFixed(2));
        dot.setAttribute('r','4.04');
        group.appendChild(dot);dots.push(dot);
      }
    });
    screen.appendChild(group);
  }
  function paint(n){
    const lo=Math.min(n,painted),hi=Math.max(n,painted);
    for(let i=lo;i<hi;i++)dots[i].classList.toggle('lit',i<n);
    if(painted!==n)tally.textContent=String(n);
    painted=n;
  }
  function score(key,fresh=false,reveal=false){
    which=key;draw();
    cancelAnimationFrame(tween);
    if(fresh)paint(0);
    for(const btn of all('[data-case]'))btn.setAttribute('aria-pressed',String(btn.dataset.case===key));
    const target=scores[key],label=$('[data-case="'+key+'"]').textContent;
    const start=painted,at=performance.now(),duration=reveal?1160:fresh?700:390;
    readout.textContent=en()?label+' found '+target+' matches in 447 pairs.':label+' 在 447 对中命中 '+target+' 对。';
    const single=guess && (key==='swap'||key==='ours');
    $('.dot-key').hidden=!!single;
    $('.single-key').hidden=!single;
    dots[143].classList.toggle('last-hit',!!single);
    const ease=t=>1-(1-t)**3;
    const tick=now=>{
      const t=Math.min(1,Math.max(0,(now-at)/duration));
      // Replay the comparison from its measured baseline. With the old
      // ranking held fixed, exactly 45 new slots light up in the third ring.
      let n=start+(target-start)*ease(t);
      if(reveal){
        const back=ease(Math.min(1,t/.22)),forward=ease(Math.max(0,(t-.43)/.57));
        n=start+(scores.base-start)*back+(target-scores.base)*forward;
      }
      paint(Math.round(n));
      if(t<1)tween=requestAnimationFrame(tick);
    };
    tween=requestAnimationFrame(tick);
  }
  function setGuess(key){
    guess=key;
    $('.before-swap').hidden=!!key;$('.after-swap').hidden=!key;
    $('[data-case="swap"]').hidden=!key;
    for(const msg of all('[data-why]'))msg.hidden=msg.dataset.why!==key;
    scroll.scrollTop=0;
    score(key?'swap':'ours',false,!!key);
    (key?$('#finding'):$('[data-guess]')).focus({preventScroll:true});
  }
  for(const btn of all('button[data-note="result"]'))btn.addEventListener('click',()=>{
    if(dialog.open)return;
    opener=btn;
    dialog.showModal();
    scroll.scrollTop=0;
    score(which,true);
    $('.leaf-close').focus({preventScroll:true});
  });
  for(const btn of all('[data-case]'))btn.addEventListener('click',()=>score(btn.dataset.case));
  for(const btn of all('[data-guess]'))btn.addEventListener('click',()=>setGuess(btn.dataset.guess));
  $('[data-reset]').addEventListener('click',()=>setGuess(''));
  $('.leaf-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    cancelAnimationFrame(tween);
    if(opener?.isConnected)opener.focus({preventScroll:true});
  });
  function subjects(){
    const subject=en()?'Functional Kernel and TxPert comparison':'Functional Kernel 与 TxPert 的筛选结果';
    const reply=$('a[data-reply="result"]');
    reply.href=reply.href.split('?')[0]+'?subject='+encodeURIComponent(subject);
    if(dialog.open)score(which);
  }
  document.addEventListener('languagechange',subjects);
  subjects();
})();
