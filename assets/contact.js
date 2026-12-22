/* Two particle membranes. A signal crosses the gap and propagates
   along the receiving surface. The underlying 3D samples stay the same as they turn. */
(() => {
  'use strict';
  const hit=document.querySelector('#exchange');
  const canvas=hit.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:true});
  const {min,max,sin,cos,abs,sqrt,exp,round,PI}=Math;
  const clamp=x=>max(0,min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const tau=2*PI;
  let seed=271892;
  function rng(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed*2.3283064365386963e-10;
  }
  // A closed, wrinkled 3D lipid surface, with stationary detail at every
  // scale. Compute surface normals once; rotate normals with the geometry.
  function skin(x,y,z,u){
    const g=sin(4.83*x+3.2*y+1.2*z+u)*cos(4.8*z-3.46*y+u);
    const h=sin(10.6*z-4.5*x+4.6*y+g*2.3+u);
    const b=cos(13.2*x+8.14*y+4.5*z-h+u);
    const fold=sin(24*x-18*y+10*z+4*g+1.9*h);
    return 1+.044*g+.026*h+.026*b+.011*fold+.0068*sin(51*y+30*x-33*z+h*5+2*fold);
  }
  const layer=(n,u)=>({u,n,size:0,points:new Float32Array(n*8)});
  const bodies=[layer(34000,1.7),layer(73000,.1)];
  function grow(body,n){
    const {points:data,u}=body;
    const step=.0007;
    const until=min(body.n,body.size+n);
    for(let i=body.size;i<until;i++){
      const j=i*8,p=tau*rng(),z=rng()*2-1,r=sqrt(1-z*z);
      const x=r*cos(p),y=r*sin(p),f=skin(x,y,z,u);
      const gx=(skin(x+step,y,z,u)-f)/step,gy=(skin(x,y+step,z,u)-f)/step,gz=(skin(x,y,z+step,u)-f)/step;
      const h=f+x*gx+y*gy+z*gz;
      const nx=h*x-gx,ny=h*y-gy,nz=h*z-gz;
      const scale=1/sqrt(nx*nx+ny*ny+nz*nz);
      const kind=rng(),grain=(rng()+rng()+rng()-1.5)*.017;
      let q=f+grain,brightness=.67+.77*rng();
      if(kind<.102){q*=.76+.23*rng();brightness*=.45}
      else if(kind<.155){q+=.032+rng()**3*.13;brightness*=.64}
      else if(kind<.33){q*=.945;brightness*=.69}
      data[j]=q*x;data[j+1]=q*y;data[j+2]=q*z;
      data[j+3]=nx*scale;data[j+4]=ny*scale;data[j+5]=nz*scale;
      data[j+6]=brightness;data[j+7]=rng();
    }
    body.size=until;
  }
  let live=false,near=false,frame=0,prev=0,elapsed=0,pulse=-5,pending=.82,pressed=-4;
  let width=0,height=0,pixels,surface,sizeChanged=true;
  let mouseX=0,mouseY=0,mx=0,my=0;
  function fit(){
    const r=hit.getBoundingClientRect();
    const dpr=min(2.8,max(1.68,devicePixelRatio));
    const next=max(380,min(1420,round(r.width*dpr)));
    if(next!==width){
      width=canvas.width=next;
      height=canvas.height=round(.84*width);
      surface=ctx.createImageData(width,height);
      pixels=surface.data;
      for(let i=0;i<pixels.length;i+=4){
        pixels[i]=238;pixels[i+1]=242;pixels[i+2]=246;
      }
    }
    sizeChanged=false;
  }
  function emit(j,a){pixels[j]+=(255-pixels[j])*min(1,a)}
  function dot(x,y,a){
    if(a<.006||x<2||x>=width-3||y<2||y>=height-3)return;
    const i=x|0,j=y|0,p=x-i,q=y-j,t=4*(j*width+i)+3;
    emit(t,a*(1-p)*(1-q));
    emit(t+4,a*p*(1-q));
    emit(t+width*4,a*(1-p)*q);
    emit(t+width*4+4,a*p*q);
    if(a>1.41){
      const r=min(.51,.077*a);
      emit(t-4,r*(1-p));emit(t+8,r*p);emit(t-width*4,r*(1-q));emit(t+width*8,r*q);
    }
  }
  const pack=[];
  for(let i=0;i<830;i++){
    const u=rng()*tau,k=2*rng()-1,r=sqrt(1-k*k)*(.69+.34*rng());
    pack.push([r*cos(u),r*sin(u),k,rng()]);
  }
  // Intracellular structures use the same orientation as the membranes.
  // A fine pleated rim surrounds a denser core on each side.
  function interior(side){
    const n=side?22800:11800,f=new Float32Array(4*n);
    for(let i=0;i<n;i++){
      const phase=rng()*tau,h=2*rng()-1,l=sqrt(1-h*h);
      let gx=l*cos(phase),gy=l*sin(phase),gz=h;
      const grain=rng()-.5;
      const at=i*4;
      if(i<.55*n){
        const r=(.38+.014*grain)*skin(gx,gy,gz,side+.7);
        f[at  ]=r*(1.27*gx-.24*gy)+(side?.128:-.136);
        f[at+1]=r*(.18*gx+.94*gy)+(side?-.05:.096);
        f[at+2]=r*.96*gz+.114;
        f[at+3]=.18+.095*rng();
      }else if(i<.84*n){
        const ribbon=i%6;
        const p=phase*.38+1.23+side*PI-.76;
        const q=p*2.6+side;
        const rad=.58+.034*ribbon+.046*sin(5*p)+.019*sin(8.7*p+side)+.019*grain;
        f[at  ]=rad*cos(p);
        f[at+1]=rad*sin(p);
        f[at+2]=.26*sin(q)+.05*ribbon+.018*grain;
        f[at+3]=.14+.045*grain;
      }else{
        // Small folded vesicles offset from the central body.
        const j=i%5,p=.46+2.4*j+.38*side;
        const r=.039+.012*j+.004*grain;
        f[at  ]=r*gx+.69*cos(p);
        f[at+1]=r*gy+.71*sin(p);
        f[at+2]=r*gz+.28*sin(p*5);
        f[at+3]=.135+.097*rng();
      }
    }
    return f;
  }
  function render(t){
    if(sizeChanged)fit();
    for(let i=3;i<pixels.length;i+=4)pixels[i]=0;
    const age=t-pulse;
    // A pair poised on one oblique axis. Movement takes place on the
    // surfaces and in the gap, always clear of the address and controls.
    const angle=-.545+.066*sin(t*.33)+my*.065,c=cos(angle),s=sin(angle);
    const phase=smooth((age-.45)/2.79);
    const open=.086+.01*sin(t*.83)-.036*sin(PI*phase);
    const reach=.915;
    const x0=.5-.0475*(c+1.2)*reach+.004*sin(t*.37);
    const y0=.42+.0475*(1.2-s)*reach+.005*sin(t*.29+.2);
    const flash=clamp(1-(t-pressed)/.8);
    const light=.18+.16*cos(t*.33);
    const density=(width/1020)**1.85;
    for(let side=0;side<2;side++){
      const body=bodies[side],v=body.points,dir=side?-1:1;
      const radius=(side?.279:.184)*reach;
      const centre=radius+open*.5;
      const ox=x0-dir*centre*c,oy=y0-dir*centre*s;
      const a=dir*(.085*t+.046*sin(.6*t)+mx*.125)+body.u;
      const b=.62*sin(.148*t+body.u)+my*.125;
      const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
      const mag=density*(side?.95:.94)*min(3,body.n/body.size);
      const flow=side?age-2.42:age-.45;
      const interiorGlow=smooth((flow+.19)/.57)*(1-smooth((flow-.48)/1.3));
      if(body.inside){
        const g=body.inside;
        for(let j=0;j<g.length;j+=4){
          const za=g[j+2]*ca-g[j]*sa;
          const px=g[j]*ca+g[j+2]*sa,py=g[j+1]*cb-za*sb,pz=za*cb+g[j+1]*sb;
          const m=radius*(1+.056*pz);
          dot(width*(ox+px*m),width*(oy+py*m),g[j+3]*(.77+.36*pz+.47*interiorGlow)*mag);
        }
      }
      const ring=flow*.785;
      const shine=smooth(flow/.22)*(1-smooth((flow-1.32)/1.2));
      const contraction=side?phase:1-phase;
      const bud=.031*(side?1-smooth((age-2.1)/.36):smooth(age/.42))*contraction;
      for(let i=0;i<body.size*8;i+=8){
        const uz=v[i+2]*ca-v[i]*sa;
        let px=v[i]*ca+v[i+2]*sa,py=v[i+1]*cb-uz*sb;
        const pz=uz*cb+v[i+1]*sb;
        const nz0=v[i+5]*ca-v[i+3]*sa;
        const nx=v[i+3]*ca+v[i+5]*sa,ny=v[i+4]*cb-nz0*sb,nz=nz0*cb+v[i+4]*sb;
        const along=dir*(px*c+py*s);
        const facing=1-along;
        const rim=max(0,1-abs(nz));
        const edge=max(0,1-abs(pz));
        const tangent=-.56*nx-.72*ny+.41*nz;
        const spec=max(0,.5+tangent*.5);
        const r2=rim*rim,e2=edge*edge,s2=spec*spec,s6=s2*s2*s2;
        const silver=.043+.44*r2*r2+.46*e2*e2*edge+.91*s6*s6;
        const nearFace=smooth((along-.65)*3.1);
        let illumination=silver*(.52+light+(.21-.145*py)+.2*(pz+1))+.17*nearFace;
        let distortion=0;
        // Smooth the opposing faces around the contact site. Preserve the
        // projected membrane silhouette through a complete rotation.
        if(along>.65){
          const m=sqrt(px*px+py*py+pz*pz);
          distortion=(1/m-1)*nearFace;
          const focus=clamp(1-(1-along/m)*26);
          distortion+=bud*focus*focus;
          illumination+=(.58+flash*1.8)*focus;
        }
        if(shine>0&&abs(facing-ring)<.25){
          const d=(facing-ring)*12.7;
          const wave=shine/(1+d*d);
          distortion+=.045*wave;
          illumination+=wave*(.46+edge*.53);
        }
        const lens=1+distortion+.052*pz;
        const x=width*(ox+px*radius*lens),y=width*(oy+py*radius*lens);
        const glint=v[i+7]>.989?2.75:1;
        dot(x,y,illumination*v[i+6]*mag*glint);
      }
    }
    if(age>=0&&age<4.18){
      const amp=smooth(age/.91)*(1-smooth((age-2.85)/1.18));
      const crossed=(phase-.5)*open;
      const u=crossed-.098*(1-smooth(age/1.59))+.134*smooth((age-2.07)/1.71);
      const dx=x0+u*c,dy=y0+u*s;
      const sn=sin(phase*tau)*.005;
      const rr=.0166*(.23+.77*amp);
      const turn=t*1.8,ct=cos(turn),st=sin(turn);
      const release=smooth((age-2.84)/1.23);
      const dispersion=rr+release*.067;
      for(const p of pack){
        const k=p[0]*ct+p[2]*st;
        dot(width*(dx+dispersion*k),width*(dy+sn+dispersion*p[1]),(.42+1.13*p[3])*amp);
      }
    }
    ctx.putImageData(surface,0,0);
  }
  function step(stamp){
    frame=0;
    if(!near||document.hidden)return;
    const dt=prev?min(.072,(stamp-prev)/1000):0;prev=stamp;
    const building=bodies[1].size<bodies[1].n;
    if(building){
      grow(bodies[0],3200);grow(bodies[1],6760);
      for(let i=0;i<2;i++)if(!bodies[i].inside)bodies[i].inside=interior(i);
    }
    if(live){
      elapsed+=dt;
      if(elapsed>=pending){pulse=elapsed;pending=pulse+7.8}
      const k=1-exp(-dt*5);
      mx+=k*(mouseX-mx);my+=k*(mouseY-my);
      render(elapsed);
    }
    if(building||live)frame=requestAnimationFrame(step);
    else prev=0;
  }
  function schedule(){
    if(!document.hidden&&near&&(live||bodies[1].size<bodies[1].n)){
      if(!frame)frame=requestAnimationFrame(step);
    }else{
      cancelAnimationFrame(frame);frame=0;prev=0;
    }
  }
  function transmit(){
    pressed=elapsed;
    pending=max(elapsed,pulse+4.18);
  }
  hit.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return;
    const r=canvas.getBoundingClientRect();
    mouseX=(e.clientX-r.left)/r.width-.5;mouseY=(e.clientY-r.top)/r.height-.5;
  });
  hit.addEventListener('pointerleave',()=>{mouseX=mouseY=0});
  hit.addEventListener('click',transmit);
  document.querySelector('#contact .write').addEventListener('click',transmit);
  new ResizeObserver(()=>{sizeChanged=true;schedule()}).observe(hit);
  new IntersectionObserver(rows=>{near=rows.at(-1).isIntersecting;schedule()},{rootMargin:'80% 0px'}).observe(hit);
  new IntersectionObserver(rows=>{live=rows.at(-1).isIntersecting;schedule()}).observe(hit);
  document.addEventListener('visibilitychange',schedule);
})();
