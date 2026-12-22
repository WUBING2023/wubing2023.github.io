/* A frontispiece and nine generative studies. Three views share one cell.
   All the ink on screen comes from the same set of independently projected points. */
(() => {
  'use strict';
  // Both editions use the same seeded material, section lighting and particle IDs.
  const atlas=document.getElementById('volumes');
  const canvas = document.getElementById(atlas?'specimen':'plate');
  if (!canvas) return;
  const {sin, cos, PI, sqrt, max, min, abs, pow, exp} = Math;
  const tau = PI * 2;
  const clamp = x => max(0, min(x, 1));
  const N = 135000;
  const fields = new Array(10);
  // Kept self-contained so the same deterministic sampler works in a Blob
  // worker, an offline file and a browser without worker canvas support.
  function buildPlate(index,N){
    const {sin, cos, PI, sqrt, max, min, abs, pow, exp} = Math;
    const tau=PI*2, clamp=x=>max(0,min(1,x));
    let seed;
    const rand = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const noise = () => (rand()+rand()+rand()+rand()-2)*1.732;
    function store(a,i,x,y,z,red,size,alpha) {
      i *= 6;
      a[i] = x; a[i+1] = y; a[i+2] = z;
      a[i+3] = red; a[i+4] = size; a[i+5] = alpha;
    }

    function helix(a) {
      const turn=.71, c=cos(turn),s=sin(turn);
      for(let i=0;i<N;i++){
        const cross=rand()<.29;
        let t=rand()*2-1;
        if(cross)t=Math.round(t*24)/24;
        const v=t*332;
        const phase=t*2.32*PI-.48;
        const side=rand()<.5?-1:1;
        const arm=cross?rand()*2-1:side;
        const radius=98-15*cos(t*4);
        let x=cos(phase)*radius*arm, z=sin(phase)*radius*arm, y=v;
        let w=cross?2.1:8.2;
        if(!cross && rand()<.75){
          const b=rand()*tau,h=13+3*cos(phase*11);
          x+=h*cos(b); y+=h*sin(b)*.62; z+=h*sin(b); w=2.8;
        }
        x+=noise()*w; y+=noise()*w; z+=noise()*w;
        const fil=rand()<.064?pow(rand(),2)*80:0;
        const X=x*c+y*s+noise()*fil, Y=y*c-x*s+noise()*fil;
        const front=clamp(.56+z/218);
        const pigment=cross?(arm>.05 && rand()<.78):side===1;
        const size=(.56+rand()*1.32)*(.72+front*.55);
        store(a,i,X,Y,z,pigment ? .98 : 0,size,(.26+front*.73)*(1-.46*abs(t)**8));
      }
    }

    function medusa(a) {
      const c=cos(.42), s=sin(.42);
      for(let i=0;i<N;i++){
        let x,y,z,red=0,alpha=.37+.61*rand(),size=.41+rand()*1.18;
        if(rand()<.58) {
          // Bell with radiating ribs and a corrugated, translucent margin.
          let theta=rand()*tau, u=pow(rand(),.78);
          if(rand()<.3)theta=Math.round(theta*14/PI)*PI/14+noise()*.012;
          if(rand()<.21)u=1-abs(noise())*.023;
          const rib=cos(28*theta+.6*sin(3*u));
          const r=(191+5*rib+3*sin(7*theta))*sin(u*1.72);
          x=r*cos(theta);z=r*sin(theta);
          y=-94-170*cos(u*1.72)+.21*z+11*sin(theta*6)*u**3+9*rib*u**4+noise()*1.6;
          if(z<0)alpha*=.53;
          if(rand()<.33 && u>.74)red=.94;
          if(u<.9 && rib<.9)alpha*=.52;
        } else {
          // Eight frilled arms and finer trailing tentacles.
          const n=Math.floor(rand()*22);
          const thick=n<8;
          const t=rand(), angle=n*2.399;
          const r=(thick?85:174)*(1-.63*t);
          const len=thick?288+81*sin(n*26):220+127*sin(n*4);
          const curve=t*6+angle;
          x=r*cos(angle)+43*sin(curve)*t+53*t*t+11*sin(15*t+angle);
          z=r*sin(angle)+22*cos(curve+.65)+11*sin(t*13+angle);
          y=-87+len*t+.21*z;
          if(thick){
            const w=(17+13*sin(t*53+angle))*(1-t);
            const a=t*55+n*13+noise()*.8;
            x+=w*cos(a)+noise()*3;z+=w*sin(a)+noise()*5;y+=noise()*5;
            if(n%3!==0)red=.99;
          } else { x+=noise()*1.7; y+=noise()*2.2; }
          alpha*=1-.48*t;
        }
        const d=rand()<.09?pow(rand(),2)*55:0;
        store(a,i,x*c-y*s-37+d*noise(),x*s+y*c+10+d*noise(),z*.65,red,size,alpha);
      }
    }
    // Branches taper with depth. Arc-length sampling keeps long neurites continuous.
    function neuron(a){
      const lines=[];
      let total=0;
      function grow(x,y,z,t,r,depth,thick,red){
        const twist=noise()*.43;
        let v=t;
        const count=Math.ceil(r/4);
        for(let k=0;k<count;k++){
          const f=k/count;
          v+=.145*noise()+twist/count+.058*(t-v);
          const nx=x+cos(v)*4,ny=y+sin(v)*4,nz=z+noise()*2.6;
          if((nx/327)**2+(ny/300)**2>1)return;
          const w=thick*(1-.56*f)*(1+.13*cos(k*1.8));
          total+=sqrt(w)+.19;
          lines.push({x,y,z,nx,ny,nz,w,red,limit:total,bead:rand()<.046});
          x=nx;y=ny;z=nz;
          if(depth>0 && k>3 && rand()<.069){
            grow(x,y,z,v+(rand()>.5?1:-1)*(.66+.39*rand()),r*(.24+rand()*.31),depth-2,w*.42,red);
          }
        }
        if(depth<=0 || r<9)return;
        const side=rand()<.5?-1:1;
        grow(x,y,z,v+side*(.15+.48*rand()),r*(.58+.28*rand()),depth-1,thick*.64,red);
        grow(x,y,z,v-side*(.32+.72*rand()),r*(.43+.34*rand()),depth-1,thick*.46,red && rand()>.21);
      }
      for(let b=0;b<14;b++){
        const t=b*tau/14+.23+noise()*.086;
        grow(-22+18*cos(t),6+18*sin(t),noise()*36,t,63+43*rand(),6,7+6*rand(),b===11||b===12||b===4);
      }
      for(let i=0;i<N;i++){
        let x,y,z,pigment=0,alpha=.41+.58*rand(),size=.53+1.18*rand();
        if(rand()<.138){
          const t=rand()*tau,u=rand()*2-1,core=rand()<.32;
          const r=(core?19:43+6*sin(6*t)+4*cos(9*t))*sqrt(1-u*u);
          x=-22+r*cos(t);y=6+r*sin(t);z=u*53;
          pigment=core?.98:0;alpha*=core?.84:.36;
        }else{
          const k=rand()*total;
          let lo=0,hi=lines.length-1;
          while(lo<hi){const mid=(lo+hi)>>1;if(lines[mid].limit<k)lo=mid+1;else hi=mid;}
          const b=lines[lo],u=rand(),bead=b.bead && rand()<.76;
          const d=b.w*(bead?1.5:.48)+.39;
          x=b.x+(b.nx-b.x)*u+noise()*d;y=b.y+(b.ny-b.y)*u+noise()*d;
          z=b.z+(b.nz-b.z)*u;
          pigment=b.red||bead&&rand()<.37?.98:0;
          alpha*=.6+.38*clamp((z+65)/125);
          if(bead){size*=1.4;alpha*=1.28;}
        }
        const d=rand()<.14?2+pow(rand(),2)*36:0;
        store(a,i,x+d*noise(),y+d*noise(),z,pigment,size,alpha);
      }
    }
    function pages(a){
      const tilt=-.18,c=cos(tilt),s=sin(tilt);
      for(let i=0;i<N;i++){
        const side=rand()<.5?-1:1, f=rand(), fold=Math.floor(pow(rand(),1.6)*23);
        const depth=fold/22;
        let u=rand(),v=rand(),red=0,size=.54+1.19*rand(),alpha=.44+rand()*.52;
        if(f<.42)v=rand()<.68?1:0;
        else if(f<.56)u=1;
        else if(f<.78)v=Math.round(v*22)/22;
        const width=198+depth*81;
        const arch=sin(u*PI*.93)*(87-68*depth);
        let x=side*(u*width)-58*(1-v),y=95-arch-u*(95-110*depth)+v*202-179+depth*36;
        let z=120*v-85*depth;
        if(fold===7 && side>0)red=.94;
        if(f>.56)alpha*=fold<2?.6:.18;
        if(f>.941){
          v=rand();
          x=38+v*64+u*25-11*sin(PI*v);y=-91+v*266-abs(u-.5)*22*v**10;
          z=153;red=.99;alpha=.76;
        }
        const d=rand()<.076?pow(rand(),3)*65:noise()*.95;
        store(a,i,x*c-y*s+26+d*noise(),x*s+y*c+15+d*noise(),z,red,size,alpha);
      }
    }

    function fold(a){
      for(let i=0;i<N;i++){
        const t=rand()*tau, v=rand(), r=36+13*cos(t*7+.4);
        const b=t*12+tau*(rand()<.65?Math.round(v*16)/16:v);
        let x=89*(sin(t)+2*sin(2*t)),y=84*(cos(t)-2*cos(2*t))-20,z=-139*sin(3*t);
        const dx=cos(t)+4*cos(2*t),dy=-sin(t)+4*sin(2*t);
        const L=sqrt(dx*dx+dy*dy);
        const side=r*cos(b)+noise()*1.6;
        x+=side*dy/L;y-=side*dx/L;z+=r*sin(b);
        const d=rand()<.085?pow(rand(),2)*48:.52;
        const red=sin(t*3-.2)<-.57?.98:0;
        store(a,i,x+noise()*d,y+noise()*d,z*.63,red,.52+1.25*rand(),(.65+.33*sin(b))*(.7+z/505));
      }
    }

    // Fan-shaped ginkgo with bifurcating veins, lobes and a slender curved petiole.
    function ginkgo(a){
      const slope=.39,c=cos(slope),s=sin(slope);
      const L=t=>246+27*cos(3*t)-63*exp(-87*t*t)+18*sin(5*t)-7*sin(t*17)+2*sin(t*78)-12*pow(abs(sin(9*t)),23);
      for(let i=0;i<N;i++){
        const f=rand(),leaf=rand()<.31;
        let x,y,z,alpha=.42+.46*rand(),red=0;
        if(f<.92){
          const v=sqrt(rand()), end=f<.097;
          const u=end?1-abs(noise())*.009:v;
          let theta=(rand()-.5)*2.97;
          if(f<.53){
            const n=u<.3?24:u<.68?48:96;
            theta=Math.round(theta*n)/n+noise()*.0018;
          }
          const t=theta*(.54+.46*u)+.071*sin(3*u+theta);
          const r=u*L(theta);
          x=r*sin(t);y=38-r*cos(t);z=42*u*sin(7*t)+46*u*u;
          const shade=sin(27*theta+u*.9)+.45*cos(47*theta+u*.9);
          alpha*=end?.96:(.45+.24*shade)*(f<.53?1.3:.86);
          if(leaf || theta<-.82 && theta>-1.04)red=.98;
        }else{
          const v=rand();
          x=(leaf?138:21)*v+42*v*v+noise()*(2.6-v);y=38+v*(leaf?142:216);z=8;
          if(leaf)red=.98;
        }
        if(leaf){
          const tx=x*.64,ty=(y-38)*.62;
          x=31+.23*tx-.97*ty;y=84+.97*tx+.23*ty;z+=28;
        }
        const d=rand()<.083?pow(rand(),2)*47:.73;
        store(a,i,x*c-y*s-16+noise()*d,y*c+x*s+3+noise()*d,z,red,.53+1.22*rand(),alpha);
      }
    }
    // Folded paper and the path of the last turn. Each face has its own
    // hatching and density. The crease is the only uninterrupted red plane.
    function letter(a){
      const nose=[292,-214,60], left=[-202,-68,-5], crease=[-60,17,20];
      const tail=[-47,164,-64], under=[17,78,-13], right=[162,121,82];
      const faces=[
        [nose,left,crease,.24,0],
        [nose,crease,tail,.86,.99],
        [nose,tail,under,.63,.2],
        [nose,under,right,.3,0]
      ];
      const trail=[[-334,193],[-185,104],[-164,259],[-105,207],
                   [-16,122],[-252,98],[-208,224],
                   [-175,308],[-103,228],[-61,166]];
      for(let i=0;i<N;i++){
        let x,y,z,pigment=0,opacity=.38+.57*rand(),size=.5+rand()*1.23;
        const f=rand();
        if(f<.065){
          const k=Math.floor(rand()*3)*3;
          const t=(Math.floor(11*rand())+.66*rand())/11,u=1-t;
          const at=j=>u*u*u*trail[k][j]+3*u*u*t*trail[k+1][j]+3*u*t*t*trail[k+2][j]+t*t*t*trail[k+3][j];
          const d=rand()<.8?1.24:rand()*17;
          x=at(0)+noise()*d;y=at(1)+noise()*d;z=-45;
          opacity*=.7;size*=.94;
          if(k===6)pigment=.97;
        }else{
          const k=f<.35?0:f<.57?1:f<.67?2:3;
          const [A,B,C,shade,color]=faces[k];
          let u=sqrt(rand()),v=rand();
          const edge=rand()<.14;
          if(edge){
            const side=rand();
            if(side<.39)v=0;else if(side<.78)v=1;else u=1;
          }else if(rand()<.43)v=Math.round(v*55)/55;
          const pt=j=>(1-u)*A[j]+u*((1-v)*B[j]+v*C[j]);
          x=pt(0);y=pt(1);z=pt(2);
          const hatch=.66+.34*sin(70*u+v*12);
          pigment=color;opacity*=edge?.96:shade*(.47+.7*u)*hatch;
          if(k===3 && v<.106)pigment=.99;
          const d=rand()<.08?(1+.9*u)*pow(rand(),3)*39:.52;
          x+=d*noise()-d*.73;y+=d*noise()+d*.37;
        }
        store(a,i,x+12,y-9,z,pigment,size,opacity);
      }
    }

    // The fourth component identifies the material layer for the light.
    const normals=index===9?new Float32Array(N*4):null;
    function virtualCell(a){
      const sq=x=>x*x;
      function envelope(x,y,z){
        const ripple=sin(6*x+4*y+2*z)*cos(6*y-3*z);
        const fold=sin(11*x-6*y+5*z+1.25*ripple)*cos(8*y+4*x+3*z);
        return 1+.043*sin(3*x+5*y-2*z)+.052*ripple+.024*fold+
          .011*cos(13*y+1.7*fold-9*z+3*x)+.005*sin(26*x+17*y+2.9*ripple+4.5*z);
      }
      // The radii and orientations vary in depth rather than lying on one
      // ring. The small profiles share the same silhouette and cristae.
      const bodies=[
        [-1.97,149,74,44,12,8,.32],[-1.36,191,-45,26,8,-4,-.56],
        [-.74,181,12,37,12,-8,.14],[-.39,106,-88,22,7,4,-.74],
        [.09,174,83,44,13,9,-.8],[.86,176,-73,29,10,-7,.55],
        [1.41,179,44,38,10,11,.31],[2.15,169,-96,21,7,-6,.8],
        [2.5,205,22,26,8,5,-.45],[-3.02,174,65,27,7,6,.37],
        [-2.42,181,-70,22,8,-4,-.55],[-1.16,128,-108,29,8,-9,.51],
        [.36,189,-18,21,7,-4,.45],[1.75,163,75,19,6,6,-.34]
      ];
      const satellites=[[220,-179,22,32],[-232,170,-31,21],[261,-120,-18,10],
        [-252,114,23,12],[-164,-194,7,9],[231,121,-14,14]];
      for(let i=0;i<N;i++){
        const f=rand(),t=tau*rand(),c=cos(t),s=sin(t),seed=rand();
        let x,y,z,nx=0,ny=0,nz=1,type=0,dust=.48;
        let size=.54+1.37*rand()**1.5,alpha=.55+.45*rand(),tint=.06+.20*rand();
        if(f<.437){
          // Sample the same pleated lipid surface in depth, along the outer
          // silhouette and along an inset leaflet. No mesh is composited.
          const v=seed<.24?noise()*.084:seed<.48?rand()-.5:rand()*2-1;
          const r=sqrt(max(0,1-v*v)),h=r*c,k=r*s;
          const u=envelope(h,k,v),d=.002;
          const A=(envelope(h+d,k,v)-u)/d,B=(envelope(h,k+d,v)-u)/d,C=(envelope(h,k,v+d)-u)/d;
          const m=u+h*A+k*B+v*C;
          nx=h*m-A;ny=k*m-B;nz=v*m-C;
          const inner=f<.079,b=u*(inner?.946+.015*cos(13*t+3*v):1);
          x=244*h*b-17*k+6*v; y=225*k*b+10*h-9*v; z=214*v*b;
          const glint=pow(.5+.5*cos(27*h-11*k+11*v+3*sin(8*k+4*h)),4);
          alpha*=(.72+.54*glint)*(inner?.77:1);
          if(rand()<.15){dust=1.6+rand()**2*8;size*=1.25;}
          if(rand()<.035){size*=1.57;alpha*=.9;}
          if(inner)tint+=.41;
        }else if(f<.642){
          // A dark nucleus, a bright nuclear boundary and a smaller nucleolus.
          const small=f<.458,inside=f>.579;
          const v=seed<.27?.101*noise():rand()*2-1;
          const r=sqrt(max(0,1-v*v));nx=c*r;ny=s*r;nz=v;
          const fold=sin(5*nx-4*ny+v)*cos(6*ny+5*v);
          const p=1+.089*fold+.027*cos(10*nx+12*ny+7*v+.83*sin(13*nx+3*v));
          const q=p*(small?.245:inside?rand()**.43*.96:1);
          x=-32+q*(109*nx-7*ny)+(small?11:0);
          y=12+q*(92*ny+19*nx)-(small?27:0);
          z=8+q*91*v+(small?42:0);
          const knot=sin(x*.19+2*sin(y*.17)+v)*cos(y*.31+1.8*cos(x*.12)+v);
          type=small?2.25:1;tint=small?.08:.23+.64*rand();
          if(!small&&seed<.16)tint=.07;
          const chromatin=sin(x*.118-y*.164+v*7+1.69*sin(x*.11+6*v));
          alpha*=small?.75:.68+.33*knot+.32*chromatin;
          if(inside){size*=1.19;alpha*=.66+.32*chromatin;}
          if(!small&&rand()<.084){x+=nx*5;y+=ny*5;z+=v*5;tint=.06;}
        }else if(f<.752){
          // Cisternae form open, rippled arcs, with beads on the leading edge.
          const j=Math.floor(rand()*12),layer=j%6;
          const u=rand(),w=(j<6?-1.27:2.33)+u*(j<6?2.72:1.76)-.054*layer;
          const h=sin(w*4.65+1.4*cos(w*3.1)+.29*layer);
          const r=122+8.35*layer+10*h+4*cos(11*w-.19*layer)+2.2*sin(21*w-.5*layer);
          x=-28+r*cos(w)-9*sin(w);y=12+.846*r*sin(w)+14*cos(w);
          z=26*cos(w*3+.41*layer)+16*h-18+18*(seed-.5);
          nx=cos(w);ny=sin(w);nz=0;type=3;
          tint=.12+.73*rand();dust=.51+1.44*seed**4;
          alpha*=clamp(8*min(u,1-u))*(.51+.44*sq(h));
          if(seed<.08){size*=1.51;tint=.06;}
        }else if(f<.858){
          const [b,r,depth,l,w,k,tilt]=bodies[Math.floor(rand()*bodies.length)];
          const v=rand()*2-1,outer=seed<.68;
          // Corrugated tubes with transverse cristae and rounded ends.
          const p=outer?v:Math.round(6*v)/6+.027*noise();
          const h=w*sqrt(max(0,1-p**6))*(outer?1:rand()**.54)*(.885+.088*sin(12*p+2*b)+.065*cos(9*p));
          const bend=k*(1-1.7*p*p)+2.4*sin(5*p+2*b)+h*c;
          const dx=cos(b+tilt),dy=sin(b+tilt);
          x=r*cos(b)+bend*dx-l*p*dy;
          y=r*sin(b)*.935+bend*dy+l*p*dx;
          z=depth+h*s+19*p*sin(b*4);
          nx=c*dx;ny=c*dy;nz=s;type=2;
          tint=outer?.24:.12;alpha*=outer?.74:.97;dust=.47;
        }else if(f<.919){
          // Short, flowing lines of points follow the folds of the membrane.
          const j=Math.floor(rand()*29),u=rand(),q=2.4*Math.floor(j/4);
          const w=q+u*(1.62+.65*sin(2*q))+.071*(j%4);
          const v=.30*sin(3*w+q)+.35*cos(q*3.8)+.061*sin(7*w)+.067*(j%4)+.016*seed;
          const r=sqrt(1-v*v),a=r*cos(w),b=r*sin(w);
          const m=envelope(a,b,v)-.024-.06*sin(4*w+.3*q)**2;
          x=244*a*m-17*b+6*v;y=225*b*m+10*a-9*v;z=214*v*m;
          nx=a;ny=b;nz=v;type=3;
          tint=.24;alpha*=clamp(6*min(u,1-u))*(.59+.31*cos(3*w+q));
          dust=.74;
        }else if(f<.963){
          const [a,b,g,k]=satellites[Math.floor(rand()**1.85*satellites.length)];
          const v=rand()*2-1,r=sqrt(1-v*v),m=k*(1+.047*cos(6*t+v*1.7));
          nx=c*r;ny=s*r;nz=v;
          x=a+m*nx;y=b+m*ny;z=g+m*v;type=2;
          alpha*=.71;dust=.62;
        }else{
          const v=rand()*2-1,r=sqrt(1-v*v);
          const radius=seed<.51?233+abs(noise())*23:213*rand()**.3;
          nx=c*r;ny=s*r;nz=v;
          x=1.1*radius*nx;y=radius*ny;z=radius*v;
          size*=1+rand()**6*1.72;tint=.33+.4*rand();
          alpha*=.21+.59*rand()**2;type=4;
        }
        if(rand()<.027)dust+=14*rand()**2;
        x+=dust*noise();y+=dust*noise();z+=dust*noise();
        const fade=clamp((329-abs(x))/32)*clamp((291-abs(y))/30);
        const inv=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);
        normals[4*i]=nx*inv;normals[4*i+1]=ny*inv;normals[4*i+2]=nz*inv;normals[4*i+3]=type;
        store(a,i,x,y,z,tint,size,clamp(alpha)*fade);
      }
    }

    const studies=[null,helix,null,neuron,pages,fold,medusa,ginkgo,letter,virtualCell];
    seed=92807;
    const raw=new Float32Array(N*6);
    studies[index](raw);

    // Order samples by a 2D Hilbert curve. Adjacent ranks normally occupy
    // neighbouring patches of ink, keeping the silhouette intact mid-morph.
    const bins=64, counts=new Uint32Array(bins*bins), codes=new Uint16Array(N);
    for(let i=0;i<N;i++){
      // A little ranking jitter softens the boundary between curve quadrants.
      // The actual coordinates of the rendered samples never change.
      let x=max(0,min(63,Math.floor((raw[i*6]+360+9*noise())*64/720)));
      let y=max(0,min(63,Math.floor((raw[i*6+1]+325+9*noise())*64/650)));
      let code=0;
      for(let s=32;s;s>>=1){
        const a=(x&s)?1:0,b=(y&s)?1:0;
        code+=s*s*((3*a)^b);
        if(!b){
          if(a){x=63-x;y=63-y;}
          const tmp=x;x=y;y=tmp;
        }
      }
      codes[i]=code;counts[code]++;
    }
    let sum=0;
    for(let i=0;i<counts.length;i++){
      const n=counts[i];counts[i]=sum;sum+=n;
    }
    const points=new Float32Array(N*6), structure=normals?new Float32Array(N*4):null;
    for(let i=0;i<N;i++){
      // This stride is coprime to 135,000. Any prefix samples the full drawing.
      const j=(counts[codes[i]]++*83437)%N;
      for(let k=0;k<6;k++)points[j*6+k]=raw[i*6+k];
      if(normals)for(let k=0;k<4;k++)structure[j*4+k]=normals[i*4+k];
    }
    return {index,points,structure};
  }
  // The two representations have the same anatomy and depth buffer.
  let anatomy;
  function accept({index,points,structure}){
    fields[index]=points;
    if(structure){
      anatomy=structure;
      fields[0]=fields[2]=points;
    }
  }
  // Only the cover is needed before the first paint. Keep geometry sampling
  // off the scroll thread, including when a visitor opens a deep link.
  function prepare(){
    const order=atlas?[1]:[1,3,5,4,6,7,8];
    const anchor=document.getElementById(location.hash.slice(1));
    const first=Number(anchor?.dataset.stage??anchor?.querySelector('[data-stage]')?.dataset.stage);
    if(order.includes(first))order.unshift(order.splice(order.indexOf(first),1)[0]);
    function oneAtATime(){
      while(order.length&&fields[order[0]])order.shift();
      if(!order.length)return;
      const run=()=>{accept(buildPlate(order.shift(),N));oneAtATime();};
      if(window.requestIdleCallback)requestIdleCallback(run,{timeout:480});
      else setTimeout(run,42);
    }
    if(!window.Worker)return oneAtATime();
    let url,worker;
    const release=()=>{worker?.terminate();if(url)URL.revokeObjectURL(url);};
    const fallback=()=>{release();oneAtATime();};
    try{
      const task=buildPlate.toString()+'\nonmessage=({data})=>{const out=buildPlate(data.id,data.n);postMessage(out,[out.points.buffer]);}';
      url=URL.createObjectURL(new Blob([task],{type:'text/javascript'}));
      worker=new Worker(url);
      worker.onerror=e=>{e.preventDefault();fallback();};
      worker.onmessage=e=>{
        accept(e.data);order.shift();
        if(!order.length){release();return;}
        worker.postMessage({id:order[0],n:N});
      };
      worker.postMessage({id:order[0],n:N});
    }catch{fallback();}
  }
  prepare();
  accept(buildPlate(9,N));
  const field=j=>fields[j];
  let id=9,from=9,mix=1,night=0,time=0;
  let active=!atlas,offsetX=0,offsetY=0,turn=0,turnY=0,software=false,onscreen=true;
  let width=1,height=1,scale=1,last=0,frame=0;
  let count=N,density=1,visibleSize=0,budget=1,pressureMs=0,spareMs=0;
  const prepared=j=>fields[j]!==undefined;
  let pointer=[800,800],target=[800,800],power=0,goal=0;
  let impulseAt=-10,origin=[0,0];
  const holder=canvas.parentElement;
  let viewX=0,viewY=0,lookX=0,lookY=0;
  const center=()=>{lookX=lookY=0;};
  // The whole opening scene has the same viewpoint, even over the lettering.
  if(!atlas)addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||scrollY>innerHeight*.65)return;
    lookX=(e.clientX/innerWidth-.5)*.36;
    lookY=(e.clientY/innerHeight-.5)*.31;
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',center);
  window.addEventListener('blur',center);

  const control=document.getElementById('cell-view');
  const ends=document.querySelectorAll('[data-cell-view]');
  const gentle=matchMedia('(prefers-reduced-motion: reduce)');
  const signal=document.getElementById('drive');
  let level=1,desired=1;
  const amplitude=()=>Number(signal.value)/100;
  function readControl(){
    desired=Number(control.value)/100;
    control.parentElement.style.setProperty('--at',control.value+'%');
    const en=document.documentElement.lang==='en';
    const value=Math.round(desired*100);
    control.setAttribute('aria-valuetext',en?value+'% model representation':'模型表示 '+value+'%');
    for(const end of ends){
      const on=Number(end.dataset.cellView)===value;
      end.classList.toggle('selected',on);
      end.setAttribute('aria-pressed',String(on));
    }
    document.getElementById('work').classList.toggle('structure',value===0);
  }
  if(control&&!atlas){
    control.addEventListener('input',readControl);
    document.addEventListener('languagechange',readControl);
    for(const end of ends)end.addEventListener('click',()=>{
      control.value=end.dataset.cellView;
      control.dispatchEvent(new Event('input'));
    });
    readControl();
  }

  const illumination=`
    vec3 view(vec3 a,bool study) {
      if(study){
        a.xy=mat2(.861,-.5086,.5086,.861)*a.xy;
        a.xz=mat2(.924,-.3827,.3827,.924)*a.xz;
      }
      a.xz=mat2(swing.x,-swing.y,swing.y,swing.x)*a.xz;
      a.yz=mat2(swing.z,-swing.w,swing.w,swing.z)*a.yz;
      return a;
    }
    // Density and individual point brightness define all surfaces. The
    // chapter rotates the same points and lets us look through the membrane.
    vec3 illuminate(vec3 p, inout vec3 b, bool study) {
      float t=seconds*.5235987756;
      float ripple=sin(p.x*.029-p.z*.023-t*2.);
      float breathe=sin(p.x*.011+p.y*.018+t*2.);
      float wave=cos(.022*length(p-vec3(-65.,27.,18.))-2.*t);
      float response=smoothstep(.78,1.,wave);
      float layer=anatomy.w;
      if(layer>2.5){
        float k=layer>3.5?3.8:.9;
        p.xy+=k*vec2(sin(.069*p.y+t*2.),cos(.052*p.x+t));
      }
      p.xy*=1.+.012*breathe+.007*ripple;
      p=view(p,study);
      p.xy*=1.+p.z*.00029;
      p.y+=4.8*sin(t)+2.1*breathe;
      vec3 normal=view(anatomy.xyz,study);
      float edge=1.-abs(normal.z),rim=edge*edge;
      float light=clamp(.53-.00136*p.x-.00144*p.y+.00049*p.z,0.,1.);
      float facing=clamp(.51+.0022*p.z,0.,1.);
      if(layer<.5){
        float fold=max(0.,dot(normal,vec3(-.56,-.61,.56)));
        float onEdge=clamp(.58+.42*(1.-abs(p.z)*.005),.57,1.);
        float glint=cos(.041*p.x+.028*p.y+.052*p.z+1.6*breathe-t);
        float shade=.032+.14*light+(.47+.88*light)*rim+fold*fold*fold*.71;
        shade+=.29*smoothstep(.65,1.,glint)*light+.12*response;
        b.z*=shade*onEdge*(study?.93:1.18);
        b.x+=.28*(1.-light)-.17*rim;
      }else if(layer<1.5){
        b.z*=.43+.42*rim+.26*light+.24*response;
        b.x-=.39*rim;
      }else if(layer<2.5){
        vec3 center=view(vec3(-32.,12.,8.),study);
        vec2 uv=(p.xy-center.xy)/vec2(108.,92.);
        float guard=smoothstep(.79,1.08,dot(uv,uv));
        b.z*=(.33+.67*rim+.31*light)*(.48+.94*facing);
        if(anatomy.w==2.)b.z*=mix(.08,1.,guard);
      }else if(layer<3.5){
        b.z*=(.66+.58*response)*(.54+.91*facing);
      }
      b.y*=.91+.23*facing+.13*response;
      // A tap sends one wave through the existing dots. A little delay
      // between near and far structures keeps their depth perceptible.
      if(impulse.z<1.45){
        vec2 ray=p.xy-impulse.xy;
        float r=length(ray);
        float d=(r+.18*abs(p.z)+7.*ripple-impulse.z*408.)*.028;
        float wake=exp(-d*d)*(1.-smoothstep(.79,1.45,impulse.z));
        p.xy+=ray/max(1.,r)*wake*(5.+1.8*breathe);
        b.x-=.43*wake;b.y*=1.+.5*wake;
        b.z+=wake*(.28+.32*b.z);
      }
      b.z=clamp(b.z,0.,1.);
      return p;
    }
  `;
  const vertex=`
    attribute vec3 pos0, pos1, brush0, brush1;
    attribute vec4 anatomy;
    uniform vec4 swing;
    uniform float twist;
    uniform float blend, scale, power, seconds, density, level, drive, branch;
    uniform vec2 box, mouse, plates;
    uniform vec3 impulse;
    varying vec2 ink;

${illumination}
    // A subtle response passes over the original, still rotating cell.
    vec3 representation(vec3 p, inout vec3 b, float amount){
      vec3 q=illuminate(p,b,false);
      float s=seconds*1.57079633;
      q.xy*=1.-.116*amount;
      float r=length(q.xy);
      float crest=pow(.5+.5*cos(.048*r-2.*s+.003*q.z),6.);
      float band=exp(-.00022*(q.y-(branch-1.)*115.)*(q.y-(branch-1.)*115.));
      float pulse=amount*(.14+.36*drive)*crest*(branch<0.?1.:.17+band);
      b.z*=1.-.12*amount+.69*pulse;
      b.x-=.21*pulse;
      q.xy*=1.+.024*pulse;
      return q;
    }
    vec3 breathe(vec3 p,float n,inout vec3 brush) {
      float s=seconds;
      if(n==9.||n==2.)return illuminate(p,brush,n==2.);
      if(n<.5)return representation(p,brush,level);
      if(n<1.5){
        float x=p.x*.75836-p.y*.65183;
        float a=.42*sin(.89*s)+twist;
        float d=x*(cos(a)-1.)-p.z*sin(a);
        // A narrow light travels along the helix axis and its rungs.
        float u=dot(p.xy,vec2(.65183,.75836));
        float scan=(u+434.-mod(s*167.,1020.))/42.;
        float band=exp(-scan*scan);
        brush.z*=.96+.93*band;
        brush.y*=1.+.31*band;
        brush.x*=1.-.62*band;
        p.xy+=vec2(d*.75836,-d*.65183);
      } else if(n<3.5){
        p.xy*=1.+.008*sin(length(p.xy)*.017-s*2.);
        p.y+=3.*sin(s+p.x*.013);
      } else if(n<4.5){
        p.y+=sin(.014*p.x+s*1.48)*.055*p.z;
      } else if(n<5.5){
        p.x+=.26*p.z*sin(s*.84);
        p.y+=.13*p.z*sin(s*.5);
      } else if(n<6.5){
        p.x+=sin(.016*p.y-1.37*s)*(.045*p.y+5.);
        p.y+=9.*sin(1.5*s);
      } else if(n<7.5){
        p.x+=p.y*.045*sin(s*.97);p.y-=p.x*.045*sin(s*.97);
      } else {
        float k=smoothstep(-185.,120.,p.x-p.y*.6);
        p.x+=k*14.*sin(1.33*s); p.y-=k*11.*sin(1.33*s+.8);
        p.y+=p.z*.055*cos(1.81*s);
      }
      return p;
    }
    void main(){
      bool opening=(plates.x==9.&&plates.y==0.)||(plates.y==9.&&plates.x==0.);
      vec3 b=brush0;
      vec3 p;
      float t=0.;
      float air=0.;
      if(opening){
        // No scatter, reordering, frame queues or cross-fades: one material
        // point travels between its two coordinates, also in reverse.
        float extent=plates.y==0.?blend:1.-blend;
        p=representation(pos0,b,extent*level);
        t=blend;
      }else{
        p=breathe(pos0,plates.x,b);
      }
      if(!opening&&blend>0.){
        vec2 anchor=(pos0.xy+pos1.xy)*.5;
        float h=fract(dot(anchor,vec2(.1377,.1893))+(brush0.y+brush1.y)*37.31);
        float lane=clamp(.5+dot(anchor,vec2(.00157,.00091)),0.,1.);
        float phase=mix(h,lane,.74);
        float span=.294;
        float start=(1.-span)*(plates.x>plates.y?phase:1.-phase);
        t=smoothstep(start,start+span,blend);
        if(t>0.){
          vec3 destInk=brush1;
          vec3 dest=breathe(pos1,plates.y,destInk);
          vec2 delta=dest.xy-p.xy;
          p=mix(p,dest,t);
          b=mix(b,destInk,t);
          air=4.*t*(1.-t);
          p.xy+=air*(vec2(-delta.y,delta.x)*.095*sign(plates.x-plates.y)+
            vec2(9.*sin(6.28*h+anchor.y*.015),-7.+14.*h));
        }
      }
      float wash=mix(float(plates.x==9.||plates.x==2.||plates.x==0.),float(plates.y==9.||plates.y==2.||plates.y==0.),t);
      float w=0.;
      if(power>.002){
        p.xy+=mouse*p.z*power*mix(.00023,.00032,wash);
        vec2 d=p.xy-mouse;
        w=exp(-dot(d,d)/mix(3100.,5000.,wash))*power;
        p.xy+=w*(1.-.39*wash)*(d*.85+vec2(-d.y,d.x)*.31);
      }
      vec2 v=p.xy*scale*2./box;
      gl_Position=vec4(v.x,-v.y,0.,1.);
      float s=b.y*scale*density*(1.+.12*w); gl_PointSize=max(s+1.,1.72);
      if(plates.x==3.||plates.y==3.){
        float pulse=sin(.027*length(p.xy)-seconds*1.7);
        b.x+=.51*mix(float(plates.x==3.),float(plates.y==3.),t)*(1.-b.x)*smoothstep(.94,1.,pulse);
      }
      float alpha=b.z*min(1.,s*s*1.29)*(1.-.68*air);
      ink=vec2(b.x,alpha);
    }
  `;
  const fragment=`
    precision mediump float;
    varying vec2 ink;
    uniform vec3 carbon, graphite;
    void main(){
      vec2 uv=gl_PointCoord-vec2(.5);
      float stroke=1.-smoothstep(.019,.229,dot(uv,uv));
      gl_FragColor=vec4(mix(carbon,graphite,clamp(ink.x,0.,1.)),ink.y*stroke);
    }`;
  if(atlas){
    window.BinWuShapes=Object.freeze({points:fields[9],structure:anatomy,count:N,light:illumination});
  }
  function makeRenderer(el){
    const gl=el.getContext('webgl',{alpha:true,antialias:false,depth:false,preserveDrawingBuffer:false,premultipliedAlpha:true});
    if(!gl)return null;
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    software=!!info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,src);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const buffers=[];
    const loc={};
    for(const n of ['box','mouse','power','scale','blend','seconds','plates','carbon','graphite','swing','twist','density','impulse','level','drive','branch'])loc[n]=gl.getUniformLocation(program,n);
    let sourceId=-1,targetId=-1;
    const normal=gl.getAttribLocation(program,'anatomy');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,anatomy,gl.STATIC_DRAW);
    gl.vertexAttribPointer(normal,4,gl.FLOAT,false,16,0);
    gl.enableVertexAttribArray(normal);
    const attrNames=['pos0','brush0','pos1','brush1'];
    const attrs=Object.fromEntries(attrNames.map(n=>[n,gl.getAttribLocation(program,n)]));
    function feed(j,channel) {
      if(j===2||j===0)j=9;
      if(!buffers[j]) {
        buffers[j]=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,buffers[j]);
        gl.bufferData(gl.ARRAY_BUFFER,field(j),gl.STATIC_DRAW);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers[j]);
      ['pos','brush'].forEach((s,k)=>{
        const attr=attrs[s+channel];
        gl.vertexAttribPointer(attr,3,gl.FLOAT,false,24,k*12);
        gl.enableVertexAttribArray(attr);
      });
    }
    return ()=>{
      gl.viewport(0,0,width,height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if(sourceId!==from || targetId!==id){
        sourceId=from;targetId=id;
        feed(from,0);feed(id,1);
      }
      const t=time*tau/12,yaw=.385*sin(t)+viewX+turn,pitch=.23*sin(2*t+.13)+viewY;
      gl.uniform1f(loc.twist,turnY);
      gl.uniform1f(loc.density,density);
      gl.uniform1f(loc.level,level);
      gl.uniform1f(loc.drive,amplitude());
      gl.uniform1f(loc.branch,Number(signal.dataset.branch??-1));
      gl.uniform4f(loc.swing,cos(yaw),sin(yaw),cos(pitch),sin(pitch));
      gl.uniform2f(loc.box,width,height);
      gl.uniform2f(loc.mouse,pointer[0],pointer[1]);
      gl.uniform1f(loc.power,power);
      gl.uniform3f(loc.impulse,origin[0],origin[1],time-impulseAt);
      gl.uniform1f(loc.blend,mix);
      gl.uniform1f(loc.scale,scale);
      gl.uniform1f(loc.seconds,time);
      gl.uniform2f(loc.plates,from,id);
      gl.uniform3f(loc.carbon,.04+.9*night,.056+.90*night,.078+.916*night);
      gl.uniform3f(loc.graphite,.35+.12*night,.4+.16*night,.47+.19*night);
      gl.drawArrays(gl.POINTS,0,count);
    };
  }
  let surface=canvas, renderer;
  try {renderer=makeRenderer(surface);} catch (error) {
    console.warn('Ink renderer is using Canvas 2D',error.message);
    // A GPU context can be created but fail to compile. A fresh surface is
    // needed to obtain a 2D context once WebGL has claimed the first one.
    const blank=surface.cloneNode();
    surface.replaceWith(blank);
    surface=blank;
    renderer=null;
  }

  // Canvas fallback for browsers without WebGL. Blend directly in one pixel buffer.
  let pixels;
  if(!renderer)count=44000;
  function cpu(){
    const ctx=surface.getContext('2d');
    if(!pixels || pixels.width!==width || pixels.height!==height)pixels=ctx.createImageData(width,height);
    const rgba=pixels.data;
    rgba.fill(0);
    const a=field(from), b=field(id);
    const slate=14+231*night;
    const gain=min(1.58,1+.33*(density-1));
    const opening=(from===0&&id===9)||(from===9&&id===0);
    const tx=time*tau/12,yaw=.24*sin(tx)+turn,pitch=.138*sin(2*tx+.13);
    const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
    const sway=sin(time*1.25),breath=.013*sin(time*1.74);
    const twist=.42*sin(.89*time)+turnY,cs=cos(twist),sn=sin(twist);
    const scan=(time*167)%1020-434;
    const input=amplitude(),branch=Number(signal.dataset.branch??-1);
    for(let i=0;i<count*6;i+=6){
      let u=mix;
      if(!opening && mix>0 && mix<1){
        const lane=clamp(.5+(a[i]+b[i])*.000785+(a[i+1]+b[i+1])*.000455);
        const phase=.74*lane+.26*((i*73)%701)/701;
        u=clamp((mix-.706*(from>id?phase:1-phase))/.294);
        u=u*u*(3-2*u);
      }
      const m=1-u,air=opening?0:4*u*m;
      const amount=level*((from===0?m:0)+(id===0?u:0));
      let x=a[i]*m+b[i]*u,y=a[i+1]*m+b[i+1]*u,z=a[i+2]*m+b[i+2]*u;
      if(atlas){
        const amount=(from===1?m:0)+(id===1?u:0);
        const d=((x*.75836-y*.65183)*(cs-1)-z*sn)*amount;
        x+=d*.75836;y-=d*.65183;
      }
      x+=air*((a[i+1]-b[i+1])*.109+((i*23)%27)-13)+.069*z*sway;
      y+=air*((b[i]-a[i])*.109+((i*37)%19)-18)+y*breath;
      const study=(from===2?m:0)+(id===2?u:0);
      const cover=study+(from===9||from===0?m:0)+(id===9||id===0?u:0);
      if(cover){
        const xx=x+(.5086*y-.139*x)*study;
        y-=(.5086*x+.139*y)*study;
        x=xx+(.3827*z-.076*xx)*study;
        z-=(.3827*xx+.076*z)*study;
        const nx=cy*x+sy*z,nz=cy*z-sy*x;
        x+=(nx*(1+nz*.00029)-x)*cover;
        y+=((cp*y+sp*nz)*(1+nz*.00029)+5*sin(tx)-y)*cover;
      }
      if(amount){x*=1-.116*amount;y*=1-.116*amount;}
      if(cover && time-impulseAt<1.45){
        const dx=x-origin[0],dy=y-origin[1],r=sqrt(dx*dx+dy*dy);
        const d=(r+.18*abs(z)-(time-impulseAt)*408)*.028;
        const k=cover*exp(-d*d)*5/max(r,1);
        x+=dx*k;y+=dy*k;
      }
      const dx=x-pointer[0],dy=y-pointer[1];
      if(power && dx*dx+dy*dy<19500){
        const k=exp(-(dx*dx+dy*dy)/2600)*power;
        x+=(dx+(i*137)%73-36)*k;y+=(dy+(i*37)%83-41)*k;
      }
      x=width*.5+x*scale;y=height*.5+y*scale;
      if(x<0 || y<0 || x>=width-1 || y>=height-1)continue;
      let opacity=(m*a[i+5]+u*b[i+5])*(1-.68*air);
      if(cover){
        const j=i/6*4;
        const facing=abs(anatomy[j+2]*cy-anatomy[j]*sy);
        opacity*=1-cover+cover*(anatomy[j+3]===0?.175+.9*(1-facing)**2:.87);
      }
      if(amount){
        const crest=(.5+.5*cos(.048*sqrt(x*x+y*y)-PI*time))**6;
        const band=branch<0?1:.17+exp(-.00022*(y-(branch-1)*115)**2);
        opacity*=1+amount*(-.12+.69*crest*band*(.14+.36*input));
      }
      opacity=min(1,max(0,opacity*gain));
      let h=(a[i+4]*m+b[i+4]*u)*scale*density;
      if(atlas&&(from===1||id===1)){
        const pos=(a[i]*m+b[i]*u)*.65183+(a[i+1]*m+b[i+1]*u)*.75836;
        const d=(pos-scan)/42;
        if(abs(d)<3)h*=1+.55*exp(-d*d)*((from===1?m:0)+(id===1?u:0));
      }
      const tint=a[i+3]*m+b[i+3]*u;
      const red=89+31*night,green=102+41*night,blue=120+48*night;
      const r=slate+(red-slate)*clamp(tint),g=slate+(green-slate)*clamp(tint),l=slate+(blue-slate)*clamp(tint);
      const start=((x|0)+width*(y|0))*4;
      for(let k=0;k<4;k++){
        const j=start+((k&1)+(k>>1)*width)*4;
        const fx=x-(x|0),fy=y-(y|0);
        const value=opacity*min(1,(k&1?fx:1-fx)*(k&2?fy:1-fy)*h*h*1.42);
        const op=(1-value)*rgba[j+3]/255;
        const alpha=op+value;
        if(alpha<.002)continue;
        rgba[j]=(r*value+op*rgba[j])/alpha;rgba[j+1]=(g*value+op*rgba[j+1])/alpha;
        rgba[j+2]=(l*value+op*rgba[j+2])/alpha;rgba[j+3]=alpha*255;
      }
    }
    ctx.putImageData(pixels,0,0);
  }

  function resize(w,h){
    // Work in device pixels, with extra coverage for one-pixel membranes.
    // The CPU brush covers four pixels. Excessive oversampling would make
    // these marks vanish as the drawing shrinks into a mobile chapter.
    const dpr=renderer?min(3,max(atlas?(software?1.22:1.55):2,window.devicePixelRatio||1),(atlas?(software?1000:1550):2560)/w):min(1.32,990/w);
    width=max(1,Math.round(w*dpr));height=max(1,Math.round(h*dpr));
    scale=atlas?min(width/694,height/694):min(width/720,height/650);
    if(surface.width!==width || surface.height!==height){surface.width=width;surface.height=height;}
  }
  surface.addEventListener('webglcontextlost',()=>{
    const replica=surface.cloneNode();
    surface.replaceWith(replica);
    surface=replica;
    renderer=null;count=min(count,44000);
    resize(surface.clientWidth,surface.clientHeight);
  },{once:true});

  // Pace the entire composition from one browser frame. When a device
  // cannot keep up, a stratified prefix preserves the shape at lower cost.
  function adjust(dt){
    const size=visibleSize||surface.clientWidth;
    if(dt>22){pressureMs+=min(65,dt);spareMs=0;}
    else{pressureMs=max(0,pressureMs-dt);spareMs+=dt;}
    if(pressureMs>330){budget=max(.26,budget*.80);pressureMs=0;}
    if(spareMs>1600){budget=min(1,budget+.08);spareMs=0;}
    const full=renderer?(software&&atlas?79000:N):48000;
    const need=min(1,max(.23,size/640));
    const targetCount=max(software&&atlas?30160:14000,Math.round(full*need*budget));
    count+=Math.trunc((targetCount-count)*(1-exp(-dt/130)));
    density=min(2.8,sqrt(N/count))*(software&&atlas?.867:1);
  }
  function render(now){
    frame=0;
    if(document.hidden||!active)return;
    const elapsed=last?max(0,now-last):16.67;
    const dt=min(50,elapsed);
    if(last)time+=dt*(gentle.matches?.00058:.001);
    level+=(desired-level)*(gentle.matches?1:1-exp(-dt/63));
    if(abs(level-desired)<.0002)level=desired;
    last=now;
    document.dispatchEvent(new CustomEvent('ink:step',{detail:{now,dt,prepared}}));
    adjust(elapsed);
    const k=1-exp(-dt/63),ease=1-exp(-dt/168);
    turn+=(offsetX-turn)*(1-exp(-dt/63));turnY+=(offsetY-turnY)*(1-exp(-dt/63));
    viewX+=ease*(lookX-viewX);viewY+=ease*(lookY-viewY);
    power+=(goal-power)*k;
    pointer[0]+=(target[0]-pointer[0])*k;
    pointer[1]+=(target[1]-pointer[1])*k;
    surface.modelLevel=level;
    if(onscreen){if(renderer)renderer();else cpu();}
    document.dispatchEvent(new CustomEvent('ink:draw',{detail:time}));
    if(!document.documentElement.dataset.ready)document.documentElement.dataset.ready='true';
    frame=requestAnimationFrame(render);
  }
  function schedule(){
    if(active && !frame && !document.hidden)frame=requestAnimationFrame(render);
  }
  function release(){goal=0;schedule();}
  document.addEventListener('ink:send',({detail})=>{
    if(from===9||id===9||from===0||id===0){origin=detail;impulseAt=time;goal=0;}
  });
  const point=e=>{
    if((e.pointerType==='touch' && e.type==='pointermove'))return;
    const r=surface.getBoundingClientRect();
    target=[(e.clientX-r.left-r.width/2)*width/r.width/scale,(e.clientY-r.top-r.height/2)*height/r.height/scale];
    if(e.type==='pointerdown' && e.isPrimary && (from===0||id===0||from===9||id===9||from===2||id===2)){
      origin=target.slice();impulseAt=time;
    }
    if(!goal&&power<.01)pointer=target.slice();
    goal=1;schedule();
  };
  if(atlas){
    document.addEventListener('volume:turn',({detail})=>{
      offsetX=detail.cell;offsetY=detail.helix;
    });
    document.addEventListener('volume:active',({detail})=>{
      active=detail;last=0;
      if(!active){if(frame)cancelAnimationFrame(frame);frame=0;}
      else schedule();
    });
  }else{
  holder.addEventListener('pointermove',point,{passive:true});
  holder.addEventListener('pointerdown',point,{passive:true});
  for(const ev of ['pointerleave','pointerup','pointercancel'])holder.addEventListener(ev,release);
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=0;schedule();}});
  document.addEventListener('ink:resize',e=>resize(...e.detail));
  document.addEventListener('ink:frame',e=>{
    const d=e.detail;
    if(from!==d.a||id!==d.b)goal=0;
    from=d.a;id=d.b;mix=d.u;night=d.night;
    visibleSize=d.size;onscreen=d.onscreen!==false;
  });
  schedule();
})();
