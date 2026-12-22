/* Honors is a native text list. Only an explicit disclosure opens a note. */
(() => {
  'use strict';
  const section=document.getElementById('honors');
  const rows=Array.from(section.querySelectorAll('details'));
  const mast=document.querySelector('.mast');
  const rowFor=hash=>rows.find(row=>hash==='#'+row.id);
  const active=()=>rows.find(row=>row.open);
  const clamp=(y,lo,hi)=>Math.max(lo,Math.min(y,hi));

  // Opening one note may close a note above it. Keep the heading and its
  // explanation together without moving the page when both already fit.
  function place(row,top){
    if(!row.open)return;
    const box=row.getBoundingClientRect(),lo=mast.offsetHeight+12;
    const target=clamp(top??box.top,lo,innerHeight-box.height-14);
    if(Math.abs(box.top-target)>1)scrollBy({top:box.top-target,behavior:'instant'});
  }
  section.addEventListener('keydown',event=>{
    if(!event.target.matches('summary')||event.ctrlKey||event.altKey||event.metaKey)return;
    const i=rows.indexOf(event.target.parentElement),n=rows.length;
    const next={ArrowDown:(i+1)%n,ArrowUp:(i+n-1)%n,Home:0,End:n-1}[event.key];
    if(next===undefined)return;
    event.preventDefault();
    rows[next].querySelector('summary').focus();
  });
  let trip;
  section.addEventListener('click',event=>{
    const row=event.target.closest('details');
    if(!row||event.ctrlKey||event.shiftKey||event.altKey||event.metaKey)return;
    if(event.target.closest('summary')&&!row.open){
      requestAnimationFrame(()=>{
        if(!row.open)return;
        // Older browsers do not implement the shared details name.
        for(const other of rows)if(other!==row&&other.open)other.open=false;
        place(row);
      });
    }
    const link=event.target.closest('a[href^="#"]');
    if(link&&link.hash!==location.hash){
      trip={row,y:row.getBoundingClientRect().top,from:location.hash,to:link.hash};
    }
  },true);

  // The project may have expanded above this list. Restore the actual
  // source row, rather than relying on a now-stale document offset.
  function follow(event){
    const back=event&&trip&&location.hash===trip.from&&new URL(event.oldURL).hash===trip.to;
    const row=back?trip.row:rowFor(location.hash);
    if(!row)return;
    const top=back?trip.y:undefined;
    row.open=true;
    requestAnimationFrame(()=>place(row,top));
  }
  window.addEventListener('hashchange',follow);
  follow();

  // The text reflows on rotation. A resize elsewhere must never pull the
  // reader back to Honors, including when the phone's address bar moves.
  let width=innerWidth,reading=null;
  function remember(){
    if(innerWidth!==width)return;
    const row=active(),rect=row?.getBoundingClientRect();
    reading=rect&&rect.top<innerHeight*.78&&rect.bottom>mast.offsetHeight+18?row:null;
  }
  section.addEventListener('toggle',remember,true);
  window.addEventListener('scroll',remember,{passive:true});
  window.addEventListener('resize',()=>{
    if(width===innerWidth)return;
    const row=reading;
    width=innerWidth;
    if(row)requestAnimationFrame(()=>place(row));
  });
  remember();
})();
