/* The opening, the network input and the research viewer share one
   rotating cell. Scroll position controls staging in both directions. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const root=document.documentElement, stage=$('#visual'), mount=$('#mount');
  const rna=$('#rna'),air=$('#air');
  let plate=$('#plate');
  const work=$('#work'),home=$('#home'),research=$('#research');
  const slot=$('#frame-slot'),surface=$('#end-frame'),opening=$('.opening');
  const reading=$('#model-text'),control=$('.cell-control'),heroBase=$('.hero-base');
  const seed=$('#seed'), dot=$('#letter'), factor=$('#factor'), send=$('#send');
  const strand=rna.getContext('2d'), breeze=air.getContext('2d');
  const model=window.lensState;
  const {min,max,abs,round,cos,sin,sqrt,PI,exp,hypot}=Math, tau=PI*2;
  const clamp=(n,lo=0,hi=1)=>max(lo,min(n,hi));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const ease=t=>t*t*(3-2*t);
  const step=(a,b,n)=>ease(clamp((n-a)/(b-a)));
  const mix=(p,q,t)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t)];
  function curve(a,b,c,d,t){
    const p=mix(a,b,t),q=mix(b,c,t),r=mix(c,d,t);
    return mix(mix(p,q,t),mix(q,r,t),t);
  }
  function randomSource(s){
    return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296};
  }
  let W,H,begin,extent,origin,target,small,pixelRatio,x,y,s;
  let resting,contact,foothold,fromDot,travel,show,arrival,headroom,ascent;
  let clock=0,last=0,needsLayout=true,running=false,visible=true,frameHandle;
  const picked=[1,1,1];
  let pointer=[0,0],look=[0,0],scroll=-1,cursor=null;
  const shapes=window.BinWuShapes;
  let renderer=null;
  const net=window.BinWuNetwork,art=net.silver(()=>ligand(null,0,0,1,0)),paint=net.diagram(strand,art);
  const code=window.BinWuNotation.make(shapes);
  const initial=window.BinWuNotation.emitter(seed,dot);
  const writing=code.pulse;
  const pointOnScreen=(u,v)=>[x+(u-.5)*s,y+(v-.5)*s];
  function canvasSize(c,w,h,d){
    const pw=round(w*d),ph=round(h*d);
    if(c.width!==pw || c.height!==ph){c.width=pw;c.height=ph}
  }
  function layout(){
    const rect=el=>el.getBoundingClientRect();
    const e=rect(slot),h=rect(home),w=rect(work);
    W=stage.clientWidth;H=stage.clientHeight;begin=w.top-h.top;extent=w.height;
    target=[e.left+e.width/2,e.top-w.top+e.height/2,e.width];
    small=getComputedStyle(slot).position==='relative';
    origin=small?[W*.5,H*.635,min(W*1.025,H*.502)]:
      [W*.728,H*.502,min(W*.552,H*.861)];
    const d=rect(dot),heading=rect($('#name')),parent=rect($('.opening'));
    // The optical centre of the tittle in the embedded Roman face.
    const typeSize=parseFloat(getComputedStyle(dot).fontSize);
    const sx=d.left+typeSize*.1245,sy=heading.top+heading.height*.25;
    initial.layout(typeSize,min(3,devicePixelRatio||1));
    fromDot=[sx,sy-h.top-(parseFloat($('.opening').style.translate?.split(' ')[1])||0)];
    const ceiling=$('.brand').getBoundingClientRect().bottom+3;
    const floor=fromDot[1]-.139*heading.height;
    headroom=max(28,floor-ceiling);ascent=fromDot[1]-floor+.5*headroom;
    seed.style.transform='translate3d('+(sx-parent.left-26)+'px,'+(sy-parent.top-26)+'px,0)';
    mount.style.width=origin[2]+'px';
    pixelRatio=min(2,window.devicePixelRatio||1);
    canvasSize(air,176,176,max(1.75,pixelRatio));
    const R=max(780,min(1610,max(origin[2],target[2])*max(1.52,pixelRatio)));
    if(renderer?.type!=='webgl-lite'){
      canvasSize(plate,renderer?.type==='2d'?min(945,R):R,renderer?.type==='2d'?min(945,R):R,1);
      canvasSize(rna,R,R,1);
    }
    renderer?.resize();
    scroll=-1;needsLayout=false;
  }
  function position(yScroll){
    const progress=clamp(yScroll/begin);
    const z=step(small?.225:0,.998,progress);
    const extra=clamp(yScroll-begin,0,max(0,extent-H));
    x=lerp(origin[0],target[0],z);y=lerp(origin[1],target[1],z)-extra;
    s=lerp(origin[2],target[2],z);
    if(progress<.10)model.stopAt=undefined;
    travel=clamp((progress-.266)/((model.stopAt??.963)-.266));
    show=1-step(.03,small?.23:.36,progress);
    const size=origin[2];
    mount.style.transform='translate3d('+(x-size/2)+'px,'+(y-size/2)+'px,0) scale('+(s/size)+')';
    dock();
    // The touch surface follows the *visible* drawing, even between chapters.
    const dx=x-target[0],dy=yScroll>=begin?0:y-(begin-yScroll+target[1]);
    surface.style.transform=progress<=.27?'':'translate3d('+dx+'px,'+dy+'px,0) scale('+(s/target[2])+')';
    surface.style.pointerEvents=progress>.27?'auto':'none';
    if(yScroll===scroll)return;
    model.hover=-1;
    resting=[fromDot[0],fromDot[1]-yScroll];
    const lift=progress*H*(small?.866:.61);
    resting[1]+=lift;
    heroBase.style.opacity=1-step(.025,small?.19:.24,progress);
    heroBase.style.visibility=progress>(small?.19:.24)?'hidden':'';
    opening.style.translate='0 '+lift+'px';
    opening.style.opacity=1-step(.237,small?.52:.49,progress);
    opening.style.visibility=progress>(small?.52:.49)?'hidden':'';
    const enter=small?.083*H*pow2(sin(progress*PI)):.875*H*(1-progress)*step(.04,.625,progress);
    reading.style.translate='0 '+(-enter)+'px';
    reading.style.opacity=small?1:step(.203,.467,progress);
    control.style.translate=small?'0 '+(-enter)+'px':'';
    scroll=yScroll;
  }
  const pow2=x=>x*x;
  // Each point feeding the first set of units belongs to a stable patch of
  // the actual membrane. Reversing a drag returns it to its rotating position.
  function budding(n){
    const marks=new Float32Array(n*4),rng=randomSource(628);
    for(let i=0;i<n;i++){
      const q=i*4,j=i*6,x=shapes.points[j],y=shapes.points[j+1];
      marks[q]=-1;
      if(x<24||shapes.structure[q+3]>.1||rng()>.45)continue;
      const channel=clamp(round(y/91)+2,0,4),angle=rng()*tau;
      const r=.029*sqrt(1-(2*rng()-1)**2);
      marks[q]=channel;marks[q+1]=r*cos(angle);marks[q+2]=r*sin(angle);
      marks[q+3]=.04*abs(channel-2)+.112*rng();
    }
    return marks;
  }
  function cloud(){
    const gl=plate.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
    if(!gl)return null;
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    const soft=debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
    const n=soft?(small?46800:53136):small?93024:shapes.count;
    function shader(kind,src){
      const sh=gl.createShader(kind);
      gl.shaderSource(sh,src); gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      return sh;
    }
    const program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,`
      precision highp float;
      attribute vec4 anatomy, aBud;
      attribute vec3 aPoint, aBrush;
      uniform vec4 swing, uWriting;
      uniform vec3 impulse, uCell;
      uniform vec2 uSites[5];
      uniform float uTime,uProgress,uPointScale;
      varying vec2 vInk;
      #define seconds uTime
      ${shapes.light}
      void main(){
        vec3 ink=aBrush;
        vec3 pt=illuminate(aPoint,ink,false);
        vec2 xy=pt.xy/628.*uCell.z+uCell.xy;
        float sz=ink.y*uPointScale*uCell.z;
        float brightness=ink.z*min(1.,sz*sz*1.29);
        if(aBud.x>=0. && uProgress>.0) {
          float k=smoothstep(aBud.w,.26+aBud.w,uProgress);
          if(k>0.){
            vec2 target=uSites[int(aBud.x)]+aBud.yz;
            xy=mix(xy,target,k);
            xy.y+=.14*k*(1.-k)*(target.y-.5);
            brightness=mix(brightness,.061,k);
            sz=mix(sz,.84,k);
          }
        }
        if(uWriting.w>.0){
          vec2 rel=xy-.5-impulse.xy/628.;
          float wave=uWriting.z-length(rel);
          float change=mix(uWriting.x,uWriting.y,smoothstep(-.084,.084,wave));
          brightness*=1.-uWriting.w*change;
          if(brightness<.003)xy=vec2(2.);
        }
        gl_Position=vec4(xy.x*2.-1.,1.-xy.y*2.,0.,1.);
        gl_PointSize=max(sz+1.,1.62);
        vInk=vec2(clamp(ink.x,0.,1.),1.025*brightness);
      }`));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
      precision mediump float;
      varying vec2 vInk;
      void main(){
        vec2 r=gl_PointCoord-.5;
        float a=(1.-smoothstep(.019,.229,dot(r,r)))*vInk.y;
        vec3 mist=mix(vec3(.966,.976,1.),vec3(.553,.63,.713),vInk.x);
        gl_FragColor=vec4(mist*a,a);
      }`));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,budding(n),gl.STATIC_DRAW);
    const buds=gl.getAttribLocation(program,'aBud');
    gl.enableVertexAttribArray(buds);gl.vertexAttribPointer(buds,4,gl.FLOAT,false,16,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,shapes.points.subarray(0,n*6),gl.STATIC_DRAW);
    ['aPoint','aBrush'].forEach((key,i)=>{
      const a=gl.getAttribLocation(program,key);
      gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,i*12);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,shapes.structure.subarray(0,n*4),gl.STATIC_DRAW);
    const normal=gl.getAttribLocation(program,'anatomy');
    gl.enableVertexAttribArray(normal);gl.vertexAttribPointer(normal,4,gl.FLOAT,false,16,0);
    const at=key=>gl.getUniformLocation(program,'u'+key);
    const uniforms={};
    for(const key of ['Time','Progress','PointScale','Cell','Writing'])uniforms[key]=at(key);
    const anchors=at('Sites[0]'),nodes=new Float32Array(10);
    for(const key of ['swing','impulse'])uniforms[key]=gl.getUniformLocation(program,key);
    gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    function resize(){
      if(soft){
        const d=max(target[2],origin[2]);
        const size=round(min(1090,max(704,d*max(1.19,pixelRatio))));
        canvasSize(plate,size,size,1);
        const line=round(min(1152,max(710,d*max(1.49,pixelRatio))));
        canvasSize(rna,line,line,1);
      }
      gl.viewport(0,0,plate.width,plate.height);
    }
    resize();
    const glyphs=window.BinWuNotation.compositor(gl,shader,program);
    return {
      type:soft?'webgl-lite':'webgl', resize,glyphs,
      draw(t,g,p,onlyType){
        gl.clear(gl.COLOR_BUFFER_BIT);
        if(onlyType)return;
        gl.uniform1f(uniforms.Time,t);
        const tele=t*tau/12,yaw=.385*sin(tele)+.36*look[0],pitch=.23*sin(2*tele+.13)+.31*look[1];
        gl.uniform4f(uniforms.swing,cos(yaw),sin(yaw),cos(pitch),sin(pitch));
        gl.uniform3f(uniforms.impulse,(contact[0]-.5)*628,(contact[1]-.5)*628,p>=0?p*2.04:4);
        // Once the cell occupies one fifteenth of the plate a smaller,
        // stable prefix has the same projected density at a lower draw cost.
        const blend=soft?writing.strength*min(1,writing.to?step(-.1,.34,writing.radius):1-step(.36,1.04,writing.radius)):0;
        const fraction=(1-.706*step(.174,.732,g.p))*(1-.43*blend);
        const count=round(n*fraction);
        gl.uniform1f(uniforms.PointScale,plate.width/628*sqrt(shapes.count/n)*(soft?.746:.874)/fraction**.383);
        gl.uniform3f(uniforms.Cell,...g.cell);
        gl.uniform1f(uniforms.Progress,g.p);
        gl.uniform4f(uniforms.Writing,+!!writing.from,+!!writing.to,writing.radius,writing.strength);
        for(let i=0;i<5;i++){
          nodes[2*i]=g.rows[1][i][0];nodes[2*i+1]=g.rows[1][i][1];
        }
        gl.uniform2fv(anchors,nodes);
        gl.drawArrays(gl.POINTS,0,count);
      }
    };
  }
  function inkField(){
    let ctx=plate.getContext('2d');
    if(!ctx){
      const next=plate.cloneNode();
      plate.replaceWith(next);plate=next;ctx=plate.getContext('2d');
    }
    const n=small?38520:46800,marks=budding(n);
    const pts=shapes.points, normals=shapes.structure;
    let map,width;
    function resize(){
      width=min(945,plate.width);
      if(plate.width!==width)plate.width=plate.height=width;
      if(!map||map.width!==width)map=ctx.createImageData(width,width);
    }
    resize();
    function draw(time,g,pulse){
      const m=g.cell,rgba=map.data;rgba.fill(0);
      const angle=time*tau/12,yaw=.385*sin(angle)+.36*look[0],pitch=.23*sin(2*angle+.13)+.31*look[1];
      const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
      const blue=5*sin(angle),d=.98+.012*cos(2*angle);
      const count=round(n*(1-.68*step(.174,.732,g.p)));
      const power=1.32*(width/830)**2*n/count;
      for(let i=0,j=0,l=0;i<count;i++,j+=6,l+=4){
        const z=cy*pts[j+2]-sy*pts[j],depth=1+.00029*z;
        const x=depth*(cy*pts[j]+sy*pts[j+2])/628;
        const y=(depth*(cp*pts[j+1]+sp*z)*d+blue)/628;
        let px=m[0]+m[2]*x,py=m[1]+m[2]*y;
        const facing=abs(normals[l+2]*cy-normals[l]*sy);
        const light=normals[l+3]===0?.17+.93*(1-facing)**2:.81;
        const shine=pulse<0?0:1-step(.0,.062,abs(sqrt((x+.5-contact[0])**2+(y+.5-contact[1])**2)-pulse*.9));
        let b=(pts[j+5]*light*pts[j+4]+shine*.48)*1.37*m[2]**2;
        if(g.p>0&&marks[l]>=0){
          const k=step(marks[l+3],.26+marks[l+3],g.p),site=g.rows[1][marks[l]];
          px=lerp(px,site[0]+marks[l+1],k);py=lerp(py,site[1]+marks[l+2],k)+.14*k*(1-k)*(site[1]-.5);
          b=lerp(b,.022,k);
        }
        if(writing.strength){
          const dist=sqrt((px-contact[0])**2+(py-contact[1])**2);
          const fade=step(-.084,.084,writing.radius-dist);
          b*=1-writing.strength*lerp(+!!writing.from,+!!writing.to,fade);
        }
        px*=width;py*=width;
        if(px<0||py<0||px>=width-1||py>=width-1)continue;
        const xi=px|0,yi=py|0,fx=px-xi,fy=py-yi;
        const j0=(xi+width*yi)*4,alpha=b*power*2.37;
        for(let t=0;t<4;t++){
          const slot=j0+4*((t&1)+(t>>1)*width);
          const val=min(1,alpha*(t&1?fx:1-fx)*(t&2?fy:1-fy));
          rgba[slot]=239;rgba[slot+1]=244;rgba[slot+2]=248;
          rgba[slot+3]+=(255-rgba[slot+3])*val;
        }
      }
      ctx.putImageData(map,0,0);
    }
    return {type:'2d',resize,draw};
  }

  // A small rotating bundle of helices. No face or cursor follower.
  function ligand(c,px,py,size,time,opacity=1){
    if(opacity<.001)return;
    if(c){c.save();c.translate(px,py);c.scale(size,size);c.rotate(-.42+.27*sin(time*.83));}
    const segments=[],sites=[];
    const orientation=time*.87;
    function turn(x,y,z){
      if(!c)return [x,y,z];
      const a=orientation, b=.44+.22*sin(time*.51);
      const u=cos(a)*x-sin(a)*z,w=sin(a)*x+cos(a)*z;
      const v=y*cos(b)-w*sin(b),d=w*cos(b)+y*sin(b);
      return [u/(1-d*.17),v/(1-d*.17),d];
    }
    let prev;
    function segment(pt,radius,light){
      if(prev)segments.push([prev,pt,(prev[2]+pt[2])*.5,radius,light]);
      prev=pt;
    }
    function helix(i,t){
      const phase=i*PI*.5+.06*i, spin=t*tau*(3.1+(i%3)*.41)+phase;
      const h=(i%2?1-t:t)-.5;
      const radius=.46-.086*cos(h*4+i);
      return turn(radius*cos(phase)+.186*cos(spin)+h*.48*sin(phase),
              h*(1.11+.14*i)+.16*sin(phase)+.11*cos(spin+.23),
              radius*sin(phase)+.19*sin(spin)-h*.47*cos(phase));
    }
    for(let j=0;j<4;j++){
      if(j){
        const left=prev,right=helix(j,0),side=j%2===1?1:-1;
        for(let k=1;k<=18;k++){
          const t=k/18;
          segment([lerp(left[0],right[0],t)+.16*sin(PI*t)*cos(j+orientation),
                   lerp(left[1],right[1],t)+side*.23*sin(PI*t),
                   lerp(left[2],right[2],t)+.15*sin(PI*t)],.053,20);
        }
      }
      for(let k=0;k<=50;k++){
        const a=helix(j,k/50);
        segment(a,.134+.021*sin(.53*k),46*cos(k*.45+j));
        if((k+11*j)%17===0){
          const p=[a[0]*1.17+.095*cos(k),a[1]*1.18+.082*sin(k),a[2]+.061];
          segments.push([a,p,a[2],.044,-5]);sites.push(p);
        }
      }
    }
    if(!c)return segments.filter(row=>row[3]>.05).map(([a,b,z,r])=>[...b,r]);
    c.lineCap='round';c.lineJoin='round';
    segments.sort((a,b)=>a[2]-b[2]);
    for(const [a,b,z,radius,shine] of segments){
      const light=round(clamp(152+z*100+shine,45,252));
      c.globalAlpha=opacity*(.87+.112*z);
      c.strokeStyle='rgb('+light+' '+(light+2)+' '+(light+3)+')';
      c.lineWidth=radius*(1+.24*z);
      c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();
    }
    for(const [u,v,d] of sites){
      c.fillStyle='#f8f8f4';c.globalAlpha=opacity*clamp(.66+d*.57);
      c.beginPath();c.arc(u,v,.058+.019*d,0,tau);c.fill();
    }
    c.restore();
  }
  // The first electrical wave is shared. Only the stand-alone GitHub
  // print (zoom=1) continues with the old single central RNA strand.
  function relay(ctx,port,time,age,alpha,width,zoom=1){
    if(age<=0||alpha<.002)return;
    ctx.save();ctx.scale(width,width);
    const O=mix([.449,.52],[.425,.436],zoom),t=step(0,1.52,age);
    const tail=step(.5,2.25,age);
    const p1=mix(port,O,.31),p2=mix(port,O,.66);
    p1[0]-=.022;p1[1]-=.055;p2[1]+=.048;
    ctx.strokeStyle=ctx.fillStyle='#f7f8f5';ctx.lineCap='round';
    if(age<2.25){
      for(let j=0;j<6;j++){
        ctx.beginPath();
        for(let k=0;k<88;k++){
          const a=k/87,part=lerp(tail,t,a);
          let [x,y]=curve(port,p1,p2,O,part);
          const ripple=sin(part*47-age*18+j*.8)*sin(part*PI);
          y+=ripple*.011; x+=.004*ripple;
          k?ctx.lineTo(x,y):ctx.moveTo(x,y);
        }
        ctx.lineWidth=.00094;ctx.globalAlpha=.59*alpha*(1-tail);
        ctx.stroke();
      }
      const q=curve(port,p1,p2,O,t);
      ctx.globalAlpha=alpha*(1-tail);
      ctx.shadowColor='white';ctx.shadowBlur=9;
      ctx.beginPath();ctx.arc(...q,.0035,0,tau);ctx.fill();ctx.shadowBlur=0;
      ctx.globalAlpha=alpha*.75*(1-t);
      ctx.lineWidth=.0012;
      ctx.beginPath();ctx.arc(...port,.003+t*.065,0,tau);ctx.stroke();
    }
    if(!zoom){ctx.restore();return;}
    const active=step(.9,1.77,age)*alpha;
    if(active<.001){ctx.restore();return;}
    ctx.translate(...O);
    const tilt=zoom?-.45:-.16;
    ctx.rotate(tilt);
    const field=ctx.createRadialGradient(0,0,.028,0,0,.208);
    field.addColorStop(0,'rgba(0,2,3,.84)');field.addColorStop(.48,'rgba(0,2,3,.59)');field.addColorStop(1,'rgba(0,0,0,0)');
    ctx.save();ctx.scale(1,.7);
    ctx.globalAlpha=active;ctx.fillStyle=field;ctx.fillRect(-.23,-.23,.46,.46);ctx.restore();
    if(age<3.6){
      const q=step(1.18,3.6,age);
      ctx.globalAlpha=alpha*(1-q)*.55;ctx.lineWidth=.001;
      ctx.beginPath();ctx.ellipse(0,0,.197*q,.137*q,0,0,tau);ctx.stroke();
    }
    const open=step(1.18,2.86,age);
    for(let j=0;j<9;j++){
      ctx.beginPath();
      for(let i=0;i<=128;i++){
        const u=i/128,n=u-.5,env=sin(PI*u);
        const osc=sin(u*24-time*3.6+j*.29)*env;
        const x=.34*n,y=.030*osc*(1-.82*open)+.023*env*sin(7*u-time*.78+j*.14)+.034*open;
        i?ctx.lineTo(x,y):ctx.moveTo(x,y);
      }
      ctx.globalAlpha=active*(.73-j*.056);ctx.lineWidth=.0011;ctx.strokeStyle='#fff';ctx.stroke();
    }
    ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
    for(let i=0;i<4;i++){
      const n=i-1.5,scale=step(1.62+i*.205,2.41+i*.205,age);
      ctx.save();ctx.translate(n*.061,(-.013+.009*sin(i*.91+time*.69))*scale);
      ctx.rotate(-tilt);ctx.globalAlpha=scale*alpha;
      ctx.scale(.001,.001);
      ctx.font='400 43px Roman, Georgia, serif';
      ctx.fillText('ACUG'[i],0,0);ctx.restore();
    }
    ctx.restore();
  }
  // End of the shared signal artwork.
  const names=['silver','binary','actg'],packets=['protein','binary','acu'];
  let mode='idle',phase=0,autoAt=1.92,pinned=false,age=0,opacity=0,prevOpacity=0;
  let launched=0,journey=0,hold,deltaEnd=0,drag=null,lastPoint=null,returnFrom=null;
  let lastSignal,cleared=false,elapsed=0,linger=0,returnRadius=-.14,returnTarget=0;
  const transmission=2.28;
  // The same clock drives the letter, its flight and the cell. Keep any
  // requested next step through a scroll, language change or open dialog.
  const charge=.54;
  let direct=false,queued=0,queuedAt=0,inkAt=0,echo=false;
  let second=false;
  const messengers=[['cytokine','vesicle','strand'],['antibody','helix','hairpin']];
  const receptors=[[[.128,.422],[.211,.245],[.113,.557]],[[.332,.187],[.656,.201],[.489,.13]]];
  function dock(){
    contact=receptors[small?1:0][phase];
    foothold=pointOnScreen(...contact);
  }
  function describeCarrier(){
    const en=root.lang==='en';
    const item=direct?(en?['binary signal','DNA signal','silver signal']:['二进制信号','DNA 信号','银白信号'])[phase]:second?
      (en?['antibody','binary helix','RNA hairpin']:['抗体','二进制螺旋','RNA 发卡'])[phase]:
      (en?['cytokine','binary vesicle','ACU strand']:['细胞因子','二进制囊泡','ACU 单链'])[phase];
    root.dataset.messenger=direct?[second?'helix':'vesicle','dna',second?'antibody':'cytokine'][phase]:messengers[+second][phase];
    factor.title=en?'Drag the '+item+' to the membrane':'拖动'+item+'到细胞膜';
    const busy=mode==='bound'||(mode==='flight'&&pinned);
    const next=((mode==='retreat'?0:phase)+1+Number(busy)+queued)%3;
    const symbol=next===1?'01':next===2?'ACTG':en?'silver particles':'银白粒子';
    seed.setAttribute('aria-label',en?'Send '+symbol+' from the i to the cell':'从 i 向细胞发送'+(next?' ':'')+symbol);
  }
  document.addEventListener('languagechange',describeCarrier);
  function transmit(c,t,alpha){
    if(!phase){relay(c,contact,t,age,alpha,rna.width,0);return}
    if(age>=2.24||alpha<.002)return;
    const O=[.449,.52],front=step(0,1.34,age),tail=step(.42,2.24,age);
    const p1=mix(contact,O,.31),p2=mix(contact,O,.66);
    p1[0]-=.022;p1[1]-=.055;p2[1]+=.048;
    c.save();c.scale(rna.width,rna.width);
    c.strokeStyle=c.fillStyle='#f6fafb';c.lineCap='round';
    if(phase===1){
      // Three capillary waves peel off the point where the vesicle fuses.
      const oblique=Math.atan2(O[1]-contact[1],O[0]-contact[0]);
      for(let j=0;j<3;j++){
        const u=clamp((age-j*.148)/1.68);
        if(u===0||u===1)continue;
        const width=.011+.351*(1-(1-u)**1.54);
        const p=mix(contact,O,.29*u);
        c.save();c.translate(...p);c.rotate(oblique);
        const a=alpha*(1-u)*step(0,.094,u);
        c.lineWidth=.0013;c.globalAlpha=a*.68;c.beginPath();
        c.ellipse(0,0,width,width*(.71+.12*u),0,-1.38,1.38);c.stroke();
        for(let i=-18;i<=18;i++){
          const az=i*.087+.022*sin(age*6+i*.86);
          const r=width+.005*cos(7*age+i*3.1);
          c.globalAlpha=a*(.5+.42*sin(age*9+i*1.7));
          c.beginPath();c.arc(r*cos(az),r*(.71+.12*u)*sin(az),.0018+.001*cos(az*3),0,tau);c.fill();
        }
        c.restore();
      }
    }else{
      // The open strand unthreads. A pair of staggered bends reaches the
      // nucleus, followed by a small train of fading nucleotide sites.
      for(let j=-1;j<=1;j++){
        c.beginPath();
        for(let i=0;i<=84;i++){
          const u=lerp(tail,front,i/84),p=curve(contact,p1,p2,O,u);
          const offset=.036*sin(u*15.2-age*6+j*.71)*sin(PI*u);
          p[1]+=offset;p[0]-=.37*offset;
          if(i===0)c.moveTo(...p);else c.lineTo(...p);
          if(i%6===0&&j===0){
            c.globalAlpha=alpha*(1-tail)*(.72+.24*sin(i-age*7));
            c.fillRect(p[0]-.0024,p[1]-.0024,.0048,.0048);
          }
        }
        c.globalAlpha=alpha*(1-tail)*(j===0?.93:.52);c.lineWidth=j===0?.0018:.001;c.stroke();
      }
    }
    const p=curve(contact,p1,p2,O,front),light=c.createRadialGradient(...p,0,...p,.068);
    light.addColorStop(0,'#fff');light.addColorStop(.136,'rgba(234,247,255,.49)');light.addColorStop(1,'rgba(222,241,255,0)');
    c.globalAlpha=alpha*(1-tail);c.fillStyle=light;
    c.fillRect(p[0]-.07,p[1]-.07,.14,.14);
    c.restore();
  }
  describeCarrier();
  function state(name){
    if(lastSignal!==name){root.dataset.signal=name;lastSignal=name}
  }
  function rest(form,time){
    phase=form;mode='idle';age=0;opacity=0;lastPoint=null;
    if(hold)direct=false;
    if(!form){manual(false);direct=false}
    dock();describeCarrier();
    autoAt=time+(queued?.42:[2.92,2.22,2.66][form]);
    root.dataset.code=names[form];
    root.dataset.carrier='none';
  }
  root.dataset.code=names[0];
  root.dataset.carrier='none';
  function manual(on){
    pinned=on;
    send.setAttribute('aria-pressed',String(on));
    send.querySelectorAll('span').forEach((l,i)=>l.hidden=Number(on)!==i);
  }
  function release(){
    queued=0;
    if(mode==='retreat'||mode==='idle'&&!phase)return;
    manual(false);
    returnTarget=writing.to;returnRadius=writing.radius;
    mode='retreat';deltaEnd=elapsed;prevOpacity=opacity;
    returnFrom=lastPoint;describeCarrier();
  }
  function fly(manualTrigger=false,start=null,fromLetter=false){
    // A visitor can take over a slow automatic approach. Fade its last
    // rendered pose while the new signal forms, without moving it backwards.
    echo=fromLetter&&mode==='flight'&&!cleared;
    direct=fromLetter;
    manual(manualTrigger);
    inkAt=seed.hasAttribute('data-writing')?elapsed-.12:elapsed;
    hold=start;mode='flight';launched=elapsed+(direct&&!start?charge:0);linger=0;
    journey=start?clamp(hypot(start[0]-foothold[0],start[1]-foothold[1])/420,.16,.92):
      manualTrigger?1.85:(small?4.08:3.83)+.12*phase;
    lastPoint=null;age=0;
    root.dataset.carrier=direct?names[(phase+1)%3]:packets[phase];
    describeCarrier();
  }
  function sendLetter(){
    if(!renderer||mode==='dragging')return;
    if((mode==='idle'&&!queued)||(mode==='flight'&&!pinned)){
      fly(true,null,true);
      return;
    }
    // Never rewind a wave already crossing the membrane. Two more taps
    // can request the rest of a round, without an unbounded backlog.
    if(!queued)queuedAt=elapsed;
    queued=min(2,queued+1);
    describeCarrier();
  }
  function toggle(next=false){
    if(mode==='retreat')return;
    if(pinned&&!(next&&mode==='idle')){release();return}
    if(mode==='bound'){manual(true);return}
    if(mode==='flight'&&lastPoint){fly(true,lastPoint);return}
    fly(true);
  }
  send.addEventListener('click',()=>toggle());
  seed.addEventListener('click',e=>{if(e.detail===0)sendLetter()});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.defaultPrevented&&!$('dialog[open]')&&show>.02)release();
  });
  function flight(t){
    const a=resting,b=foothold;
    if(hold)return mix(hold,b,ease(t));
    if(small){
      // The clear lane below the nav is horizontal. Turn down along the
      // outside of the text, unfolding only below the end of the thesis.
      const side=W*.933,high=a[1]-ascent;
      const top=[.402*W,high],right=[side,a[1]+.039*H],knot=[side,a[1]+.143*H];
      let p;
      if(t<.198)p=curve(a,[a[0]+.016*W,high],[.28*W,high],top,t/.198);
      else if(t<.54)p=curve(top,[.621*W,high],[side,high],right,(t-.198)/.342);
      else if(t<.69)p=curve(right,[side,a[1]+.072*H],[side,a[1]+.097*H],knot,(t-.54)/.15);
      else p=curve(knot,[side,a[1]+.232*H],[b[0]+.172*W,b[1]-.063*H],b,(t-.69)/.31);
      if(phase){
        const wave=sin(PI*t)*sin(t*(phase===1?11:19));
        p[1]+=min(10,headroom*.07)*wave;
        if(t>.69)p[0]-=W*(phase===1?.038:.081)*sin(PI*(t-.69)/.31)**2;
      }
      return p;
    }
    if(phase===0){
      const q=curve(a,[a[0]+W*.082,a[1]-H*.275],[b[0]-W*.068,b[1]-H*.209],b,t);
      if(second)q[1]-=.032*H*sin(PI*t)*cos(t*PI*2.5);
      return q;
    }
    if(phase===1){
      const p=curve(a,[a[0]+.067*W,a[1]-.302*H],[b[0]-.177*W,b[1]-.05*H],b,t);
      p[1]+=H*.026*sin(PI*t)*sin(t*3.75*PI+(second?2.17:0));
      return p;
    }
    // A long coil crests over the name, then dives to the lower receptor.
    const elbow=[lerp(a[0],b[0],.798),min(a[1]-.126*H,.235*H)];
    const p=t<.652?
      curve(a,[a[0]+W*.062,a[1]-H*.316],[elbow[0]-.122*W,elbow[1]-.035*H],elbow,t/.652):
      curve(elbow,[elbow[0]+.065*W,elbow[1]+.0187*H],[b[0]-.04*W,b[1]-.119*H],b,(t-.652)/.348);
    p[1]+=H*.026*sin(PI*t)*sin(PI*t*5+(second?2.89:0));
    return p;
  }
  function inCell(px,py){
    const u=(px-x)/s,v=(py-y)/s;
    return (u*u+v*v)*3.38+u*v*1.6<1.0 || hypot(px-foothold[0],py-foothold[1])<max(36,s*.095);
  }
  function beginDrag(e){
    if(!e.isPrimary||e.button!==0||show<.05||drag)return;
    const locked=mode==='retreat'||mode==='bound';
    if(locked&&e.currentTarget!==seed)return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,down:[e.clientX,e.clientY],here:[e.clientX,e.clientY],moving:false,locked};
  }
  function moveDrag(e){
    if(!drag||drag.id!==e.pointerId||drag.locked)return;
    if(!drag.moving&&hypot(e.clientX-drag.down[0],e.clientY-drag.down[1])>6){
      drag.moving=true;mode='dragging';manual(false);queued=0;
    }
    drag.here=[e.clientX,e.clientY];
  }
  function endDrag(e){
    if(!drag||drag.id!==e.pointerId)return;
    const d=drag;drag=null;
    if(e.type!=='pointerup'){if(d.moving)release();return}
    if(!d.moving){
      if(d.locked&&hypot(e.clientX-d.down[0],e.clientY-d.down[1])>6)return;
      if(e.currentTarget===seed)sendLetter();else toggle(true);
      return;
    }
    if(!inCell(...d.here)){release();return}
    // Contact is always at the membrane, even if a finger moved right into the centre.
    const aim=pointOnScreen(.46,.46);
    const dest=hypot(d.here[0]-aim[0],d.here[1]-aim[1])<.38*s?foothold:d.here;
    fly(true,dest,direct);
  }
  [factor,seed].forEach(el=>{
    el.addEventListener('pointerdown',beginDrag);
    el.addEventListener('pointermove',moveDrag);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,endDrag);
  });
  let tap=null;
  document.addEventListener('pointerdown',e=>{
    tap=(show>.95 && e.button===0 && e.isPrimary && !e.target.closest('a,button,input,dialog') && inCell(e.clientX,e.clientY))?[e.clientX,e.clientY]:null;
  });
  document.addEventListener('pointerup',e=>{
    if(tap&&show>.95&&hypot(e.clientX-tap[0],e.clientY-tap[1])<6&&!$('dialog[open]'))toggle();
    tap=null;
  });
  document.addEventListener('pointercancel',()=>{tap=null});
  document.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'){pointer[0]=e.clientX/W-.5;pointer[1]=e.clientY/H-.5;cursor=[e.clientX,e.clientY]}
  },{passive:true});
  function signal(dt,r){
    const alpha=show*(1-step(.001,.058,r));
    // Let a visitor come back to the same intermediate frame, without
    // running three more deliveries while they read a different chapter.
    if(alpha>.005&&!$('dialog[open]'))elapsed+=dt;else dt=0;
    const time=elapsed;
    if(mode==='idle'&&time>=autoAt&&show>.98&&(!pinned||direct||queued)&&!drag&&dt>0){
      const resume=direct||queued>0;
      if(queued)queued--;
      fly(resume,null,resume);
    }
    if(mode==='flight'){
      if(drag)launched+=dt;
      else if(!pinned&&lastPoint&&cursor&&show>.9&&linger<.78){
        const d=hypot(cursor[0]-lastPoint[0],cursor[1]-lastPoint[1]);
        const wait=dt*.68*(1-step(30,74,d));
        launched+=wait;linger+=wait;
      }
      if(time-launched>=journey){mode='bound';arrival=time;age=0;opacity=1;describeCarrier()}
    }
    if(mode==='bound'){
      age=time-arrival;
      if(age>=transmission){
        if(phase===2)second=!second;
        rest((phase+1)%3,time);
      }
    }
    const carrier=direct?(phase+1)%3:phase;
    const sourceTime=time-launched;
    // Keep the type visible at its source until the same alphabet starts
    // spreading through the membrane. A queued signal can occupy it sooner.
    const charging=mode==='flight'&&direct&&!hold&&sourceTime<.26;
    const sending=direct&&!hold&&(mode==='flight'||mode==='bound');
    const waiting=queued>0&&!charging;
    const ink=waiting?step(0,.12,time-queuedAt):
      sending?step(0,.12,time-inkAt)*(1-step(.1,.46,age)):0;
    const next=mode==='retreat'?1:(phase+(mode==='idle'?1:2))%3;
    initial.paint(waiting?next:carrier,time,ink,root.dataset.theme==='light',time-(waiting?queuedAt:inkAt));
    let size=carrier?clamp(W*.095,small?81:102,141):clamp(W*.036,small?32:35,58);
    if(carrier&&small)size=clamp(min(.237*W,.112*H),68,109);
    let at=null,amount=1,target=phase;
    let radius=-.13;
    if(mode==='retreat'){
      const z=step(0,.76,time-deltaEnd);
      amount=1-z;
      opacity=prevOpacity*(1-z);
      if(returnFrom)at=age===0?mix(returnFrom,resting,z):returnFrom;
      target=returnTarget;radius=returnRadius;
      if(z>=1){rest(0,time);target=0;}
    }
    if(mode==='flight'){
      const k=clamp((time-launched)/journey);
      opacity=hold?1:step(0,.105,k);
      const u=k*.42+.58*ease(k);
      at=flight(u);
      if(!hold){
        // Form under the masthead, narrow along the margin, then unfold
        // before reaching the membrane. Keep the same set of glyphs.
        if(small){
          const across=min(size,(carrier?.85:.42)*headroom);
          const narrow=min(across,W*(carrier?.109:.056));
          size=lerp(lerp(across,narrow,step(.412,.554,k)),size,step(.677,.839,k));
        }else size=lerp(min(size,H*(carrier?.162:.061)),size,step(.44,.69,k));
        size*=.286+.714*step(.025,.25,k);
      }
      state('approaching');
    }else if(mode==='dragging'){
      at=drag.here;opacity=1;age=0;state('dragging');
    }else if(mode==='bound'){
      target=(phase+1)%3;
      radius=-.125+age*.62;
      // The carrier crosses the lit rim, contracts and feeds the filament.
      const k=step(0,1.34,age);
      const centre=[.449,.52],p1=mix(contact,centre,.31),p2=mix(contact,centre,.66);
      p1[0]-=.022;p1[1]-=.055;p2[1]+=.048;
      at=pointOnScreen(...curve(contact,p1,p2,centre,k));
      size*=1-.79*step(.041,.92,age);
      opacity=1-step(.29,1.04,age);
      state('crossing');
    }else if(mode==='idle')state(names[phase]);else state('returning');
    writing.from=phase;writing.to=target;
    writing.strength=(phase||target)?amount*alpha:0;
    writing.radius=radius;
    if(echo){
      const remainder=1-step(0,.24,sourceTime+charge);
      if(charging&&remainder>0){
        air.style.opacity=String(remainder*alpha);factor.hidden=true;
        return -1;
      }
      air.style.opacity='';echo=false;
    }
    if(!cleared){
      breeze.setTransform(1,0,0,1,0,0);breeze.clearRect(0,0,air.width,air.height);
      cleared=true;
    }
    if(at&&alpha*opacity>.002){
      lastPoint=at;
      air.style.transform='translate3d('+(at[0]-88)+'px,'+(at[1]-88)+'px,0)';
      breeze.setTransform(air.width/176,0,0,air.height/176,0,0);
      // Follow the signal clock so the carrier keeps its exact pose while offscreen.
      const hit=mode==='bound'?sin(min(1,age/.48)*PI):0;
      if(carrier){
        const bank=hold?0:(small?1.22*step(.39,.59,(time-launched)/journey):
          .86*step(.578,.784,(time-launched)/journey));
        code.molecule(breeze,88,88,size,time,opacity*alpha,carrier,small||H<515,hit,bank,
          second&&!(direct&&carrier===2),direct&&carrier===2);
      }else if(second){
        code.antibody(breeze,88,88,size,time,opacity*alpha,hit);
      }else{
        breeze.save();breeze.translate(88,88);
        breeze.rotate(.26*sin(time*1.78)-.44*hit);breeze.scale(1-.14*hit,1+.12*hit);
        art.molecule(breeze,0,0,size,time,opacity*alpha);
        breeze.restore();
      }
      cleared=false;
    }
    const hitTest=mode==='flight'&&!hold&&opacity>.22&&alpha>.4;
    if(!drag)factor.hidden=!hitTest;
    if(hitTest&&at&&!drag){
      const reach=clamp(carrier?size*.94:size*2.54,51,141);
      factor.style.transform='translate3d('+(at[0]-42)+'px,'+(at[1]-42)+'px,0) scale('+reach/84+')';
    }
    return age>0&&age<2.04&&alpha>.02?age/2.04:-1;
  }
  let annotated=false,lastLimit,signalAt=0,explain=0,shownGene=-1;
  let command=0,shown=-1,tween=null;
  function advance(dt,py){
    const goal=travel*model.reveal;
    if(shown<0)shown=goal;
    // A tap can arrive mid-scroll or halfway through another transition.
    // Always start from the image currently on screen, even if the last
    // destination was the same. A drag, in contrast, tracks the hand 1:1.
    if(command!==model.command){
      command=model.command;
      if(model.instant)shown=goal;
      tween=shown===goal?null:{from:shown,to:goal,start:clock,duration:.29+1.23*abs(goal-shown)};
    }
    if(tween && abs(goal-tween.to)<.0001){
      const t=step(0,tween.duration,clock-tween.start);
      shown=lerp(tween.from,tween.to,t);
      if(t===1)tween=null;
    }else{
      tween=null;
      // Bound a fling in either direction without intercepting scrolling.
      // The native page never waits for the canvas. Skip work entirely if
      // the illustration has already left the viewport.
      const up=1.65+2.25*(1-step(.12,.42,py/begin));
      const down=.86+1.72*step(0,.41,(py-begin)/H);
      if(py-begin>target[1]+.50*target[2])shown=goal;
      else shown+=clamp(goal-shown,-dt*up,dt*down);
    }
    model.moving=!!tween;
    return shown;
  }
  function animate(now){
    if(needsLayout)layout();
    const dt=last?min(.12,(now-last)/1000):0;last=now;
    clock+=dt;
    const py=max(0,scrollY);
    if(py!==scroll||lastLimit!==model.stopAt)position(py);
    lastLimit=model.stopAt;
    const weight=1-exp(-8*dt);
    look=look.map((n,i)=>lerp(n,pointer[i],weight));
    const r=advance(dt,py);
    if(model.pulse || (model.progress<.96 && r>=.96)){
      signalAt=clock;model.pulse=false;
    }
    model.progress=r;
    const percent=round(100*r);
    if(model.shown!==percent)model.syncView(percent);
    const active=model.index>=0?model.index:(model.hover??-1);
    if(active>=0)shownGene=active;
    explain=lerp(explain,active<0?0:1,1-exp(-13*dt));
    if(explain<.002)explain=0;
    if(explain>.998)explain=1;
    for(let i=0;i<3;i++)picked[i]=lerp(picked[i],active<0||i===active?1:.18,weight);
    const pulse=signal(dt,r);
    if(py<begin||py-begin<target[1]+target[2]/2+24){
      const g=net.geometry(r,clock,look);
      const coded=writing.strength===1 && ((writing.from&&writing.to)||(writing.to&&writing.radius>1.075)||(writing.from&&writing.radius<-.075));
      const gpu=renderer.glyphs;
      if(gpu||!coded)renderer.draw(clock,g,pulse,coded);
      const hidden=coded&&!gpu?'0':'';
      if(plate.style.opacity!==hidden)plate.style.opacity=hidden;
      if(gpu&&writing.strength>0)code.cell(strand,clock,look,contact,origin[2],gpu,plate.width);
      if(annotated||r>.001||!gpu&&writing.strength>0||age>0&&show>.001){
        strand.setTransform(1,0,0,1,0,0);
        strand.clearRect(0,0,rna.width,rna.height);
        annotated=false;
        if(!gpu&&writing.strength>0){
          code.cell(strand,clock,look,contact,origin[2],null,rna.width);
          annotated=true;
        }
        if(age>0&&show>.001&&mode==='bound'){
          transmit(strand,elapsed,show*(1-step(.001,.058,r)));
          annotated=true;
        }
        if(r>.001){paint(g,model.frame,picked,clock,s,signalAt,shownGene,explain);annotated=true}
      }
    }
    const phase=r>.998?'response':r>.002?'transfer':'cell';
    if(plate.dataset.view!==phase)plate.dataset.view=phase;
    if(running)frameHandle=requestAnimationFrame(animate);
  }
  function activity(){
    // A local single-file page can become intersecting before its embedded
    // fonts are ready. Only start the loop after the renderer exists.
    const on=!!renderer&&visible&&!document.hidden;
    if(on!==running){
      running=on;last=0;
      if(on){needsLayout=true;frameHandle=requestAnimationFrame(animate);}
      else cancelAnimationFrame(frameHandle);
    }
  }
  const away=()=>{pointer=[0,0];cursor=null;model.hover=-1};
  document.documentElement.addEventListener('pointerleave',away);
  window.addEventListener('blur',away);
  const resize=()=>{needsLayout=true};
  window.addEventListener('resize',resize,{passive:true});
  document.addEventListener('folioresize',resize);
  document.addEventListener('visibilitychange',activity);
  const observer=new ResizeObserver(resize); [work,stage,home,$('.opening')].forEach(el=>observer.observe(el));
  new IntersectionObserver(entries=>{visible=entries[entries.length-1].isIntersecting;activity()},{rootMargin:'-22px 0px'}).observe(research);
  function load(){
    layout();position(max(0,scrollY));
    try{renderer=cloud()}catch(e){console.warn('Volume unavailable',e.message)}
    if(!renderer)renderer=inkField();
    root.dataset.renderer=renderer.type;activity();
  }
  // Preserve the signal and the selected gene during a graphics reset.
  // The temporary canvas keeps projecting the exact same 3D samples.
  const gpuSurface=plate;
  gpuSurface.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    if(plate!==gpuSurface)return;
    plate=gpuSurface.cloneNode();
    gpuSurface.replaceWith(plate);
    renderer=inkField();root.dataset.renderer=renderer.type;needsLayout=true;
  });
  gpuSurface.addEventListener('webglcontextrestored',()=>{
    renderer=null;
    if(plate!==gpuSurface){plate.replaceWith(gpuSurface);plate=gpuSurface;}
    load();
  });
  document.fonts.ready.then(load);
})();
