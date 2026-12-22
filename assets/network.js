/* One deliberately small, untrained network for the interactive example.
   Rows are receiving units. The same weights determine edges, pulses, the
   three response plots, the output labels and the selected sum. */
(() => {
  'use strict';
  const {min,max,sin,cos,sqrt,abs,round,PI,hypot,exp}=Math, TAU=2*PI;
  const clamp=t=>min(1,max(0,t));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  const step=(a,b,v)=>smooth(clamp((v-a)/(b-a)));
  const weights=[
    [[1,-1],[2,1],[1,1],[1,2],[-1,1]],
    [[.5,1,-1.5,0,.5],[-.5,0,.5,0,-.5],[.5,0,-1.5,1,.5],[0,-1,1,0,1]],
    [[.80,.60,-.20,.60],[.25,.85,.60,-.60],[.15,-.55,-.70,.90]]
  ];
  const accurate=n=>round(n*1e7)/1e7;
  function forward(signal,x=.40){
    const layers=[[x,signal]];
    let terms;
    for(const [l,matrix] of weights.entries()){
      terms=matrix.map(row=>row.map((w,i)=>accurate(w*layers[l][i])));
      layers.push(terms.map(row=>{
        const z=accurate(row.reduce((a,b)=>a+b,0));
        return l===2?z:max(0,z);
      }));
    }
    return {layers,terms,values:layers[3]};
  }
  const labels=[.30,.5,.70], radii=[.034,.031];
  // All coordinates are relative to the same square as the cell. The centre
  // moves with the membrane, so a strand is never drawn through the nucleus.
  function geometry(p,clock=0,look=[0,0]){
    const fold=step(.005,.765,p), push=step(.055,.765,p), release=step(.18,.824,p);
    const cell=[mix(.5,.126,fold),mix(.5,.31,fold),mix(1,.257,fold)];
    const ligand=[mix(.335,.126,step(.16,.69,p)),mix(.746,.66,fold)];
    const x1=mix(.889,.369,push), x2=mix(.896,.584,release);
    const x3=mix(.911,.788,step(.455,.866,p));
    const a=[],b=[],out=[],starts=[];
    const shift=(i,k)=>k*(.006*sin(clock*.68+i*1.8)+.012*look[0]*cos(i));
    for(let i=0;i<5;i++){
      const v=(i-2)/2,arc=v*mix(1.08,.26,step(.29,.665,p));
      const x=cell[0]+cell[2]*cos(arc)*.338;
      const y=cell[1]+cell[2]*sin(arc)*.328;
      const k=step(.013+.028*abs(v),.307+.062*abs(v),p);
      const xx=x1-.024*v*v+shift(i,k),yy=.5+v*.314+shift(i+6,k)*.53;
      a.push([mix(x,xx,k),mix(y,yy,k),k]);
      starts.push([x,y]);
    }
    for(let i=0;i<4;i++){
      const v=(i-1.5)/1.5,k=step(.272+.018*abs(v),.562+.035*abs(v),p);
      b.push([mix(x1+.043,x2-.017*v*v,step(0,.81,k))+shift(i+4,k),.50+v*mix(.185,.247,k)+shift(i+9,k)*.65,k]);
    }
    for(let i=0;i<3;i++)out.push([x3,labels[i],step(.54+.042*abs(i-1),.813+.068*abs(i-1),p)]);
    return {p,cell,ligand,starts,rows:[[cell,ligand],a,b,out],ligandAlpha:step(.223,.497,p),dna:x3};
  }
  function endpoint(u,v,size){
    if(u<.731 || u>1.018)return -1;
    const margin=min(.097,max(.072,22/size));
    return labels.findIndex(y=>abs(y-v)<=margin);
  }
  const signed=n=>{
    const decimals=n&&abs(n)<.005?3:2;
    return (n>0?'+':n<0?'−':'')+(round(abs(n)*10**decimals)/10**decimals).toFixed(decimals);
  };
  const exact=n=>abs(n).toFixed(4).replace(/(\.\d\d)00$/,'$1').replace(/(\.\d\d\d)0$/,'$1');
  function random(seed){
    return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
  }
  // Fine silver shells rather than flat symbols. Front, rim and back surfaces
  // are sampled once at high resolution and composited at the projected size.
  function pearl(seed){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=224;
    const c=canvas.getContext('2d'),rng=random(seed);
    c.translate(112,112);
    const disk=(x,y,r,ink)=>{c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
    const halo=c.createRadialGradient(0,0,54,0,0,110);
    halo.addColorStop(0,'rgba(221,237,245,.15)');halo.addColorStop(.34,'rgba(216,234,249,.045)');halo.addColorStop(1,'rgba(208,224,249,0)');
    disk(0,0,111,halo);disk(0,0,62,'#050608');
    const dust=c.createRadialGradient(-26,-29,3,0,0,65);
    dust.addColorStop(0,'#565b61');dust.addColorStop(.55,'#212328');dust.addColorStop(.85,'#0c0f13');dust.addColorStop(1,'#51575b');
    disk(0,0,62,dust);
    for(let i=0;i<2450;i++){
      const z=rng()*2-1,t=rng()*TAU,q=sqrt(1-z*z);
      const r=(61+1.55*sin(t*7+.5*seed)+1.13*cos(t*5+seed)+3.0*(rng()-.5))*q;
      const x=r*cos(t),y=r*sin(t),rad=rng();
      const spec=max(0,(-.48*x-.63*y)/62+.62*z);
      const light=.065+.55*(q**10)+.67*(spec**5)+.16*rng();
      c.globalAlpha=clamp(light);disk(x,y,.5+1.74*rad*rad,i%3?'#eef4f8':'#aebfcf');
    }
    c.globalAlpha=.5;c.strokeStyle='#f6f9fa';c.lineWidth=1.65;
    c.beginPath();c.arc(0,0,61,-3.38,-.66);c.stroke();
    return canvas;
  }
  const edges=[];
  for(const [l,matrix] of weights.entries()){
    matrix.forEach((row,j)=>row.forEach((weight,i)=>{
      if(weight)edges.push({l,i,j,weight,seed:edges.length*.738+3*i+.43*j});
    }));
  }
  function pencil(c,x,y,r,opacity=1,fill='#f7f8f8'){
    if(opacity<=.001||r<=0)return;
    c.globalAlpha=clamp(opacity);c.fillStyle=fill;
    c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  // A cubic carried by the normal of its chord. The little differences in
  // tangent keep a set of filaments optically distinct at the crossings.
  function at(edge,t,spread=0){
    const {x,y,u,v,bow}=edge, q=1-t, w=t*q;
    return [mix(x,u,t)+w*(q-t)*.19*(u-x)+w*(bow+spread)*(y-v),
      mix(y,v,smooth(t)*.72+t*.28)+w*(bow+spread)*(u-x)];
  }
  function connection(c,e,end,spread){
    const {x,y,u,v,bow}=e,dx=u-x,dy=v-y;
    const bend=(bow+spread)/3;
    const ax=x+dx*.396666667-dy*bend,ay=y+dy*.093333333+dx*bend;
    const bx=u-dx*.396666667-dy*bend,by=v-dy*.093333333+dx*bend;
    c.moveTo(x,y);
    if(end>=.999){c.bezierCurveTo(ax,ay,bx,by,u,v);return}
    const cx=mix(x,ax,end),cy=mix(y,ay,end);
    const hx=mix(ax,bx,end),hy=mix(ay,by,end);
    const ix=mix(cx,hx,end),iy=mix(cy,hy,end);
    c.bezierCurveTo(cx,cy,ix,iy,mix(ix,mix(hx,mix(bx,u,end),end),end),mix(iy,mix(hy,mix(by,v,end),end),end));
  }
  function route(g,edge){
    const {l,i,j,seed}=edge,[a,b]=[g.rows[l][i],g.rows[l+1][j]],p=g.p;
    let [x,y]=l===0&&i===0?g.starts[j]:a;
    const [u,v,k]=b;
    if(l===0&&i===1){x+=.042;y+=(j-2)*.006}
    const onset=[.038,.283,.493][l]+.014*abs(j-(2-l*.5))+.006*sin(seed)+(l===0&&i===1?.224:0);
    const end=step(onset,onset+[.246,.226,.193][l],p);
    const bow=(l===0?.064:.177)*sin(seed*1.8);
    return {x,y,u,v,end,bow,k};
  }
  // Small additive point surfaces. Project only the area actually occupied by
  // the molecule. They also run with WebGL disabled, using the same sample IDs.
  function surface(width,height){
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ink=canvas.getContext('2d'),buffer=ink.createImageData(width,height),rgba=buffer.data;
    for(let i=0;i<rgba.length;i+=4){rgba[i]=232;rgba[i+1]=240;rgba[i+2]=247}
    const reset=()=>{for(let i=3;i<rgba.length;i+=4)rgba[i]=0};
    const grain=(x,y,a)=>{
      if(a<.003 || x<0||y<0||x>=width-1||y>=height-1)return;
      const ix=x|0,iy=y|0,u=x-ix,v=y-iy;
      const p=4*(iy*width+ix)+3,q=p+4*width;
      const top=a*(1-v),bottom=a*v;
      rgba[p]+=(255-rgba[p])*(1-u)*top;
      rgba[p+4]+=(255-rgba[p+4])*u*top;
      rgba[q]+=(255-rgba[q])*(1-u)*bottom;
      rgba[q+4]+=(255-rgba[q+4])*u*bottom;
    };
    const stamp=(c,x,y,w,h,alpha=1)=>{
      ink.putImageData(buffer,0,0);c.globalAlpha=alpha;
      c.drawImage(canvas,x-w/2,y-h/2,w,h);
    };
    return {reset,grain,stamp};
  }
  function silver(signal){
    // The ligand is a single connected four-helix bundle, generated from the
    // very same centreline as the signal that leaves the dot of the i.
    const rng=random(29122),normal=()=>1.732*(rng()+rng()+rng()+rng()-2);
    const data=[],n=8440,points=signal();
    const protein=surface(184,184);
    for(let i=0;i<n;i++){
      const t=rng()*(points.length-1),idx=t|0,u=t-idx;
      const a=points[idx],b=points[idx+1],side=rng()*TAU;
      const r=(.037+.035*rng())*(b[3]<.08?.52:1);
      const fleck=rng()<.066?.097:.016;
      const x=mix(a[0],b[0],u)+r*cos(side)+fleck*normal();
      const y=mix(a[1],b[1],u)+r*sin(side)+fleck*normal();
      const z=mix(a[2],b[2],u)+r*cos(3*side)+fleck*normal();
      data.push(x,y,z,(.24+.93*rng())*(b[3]<.08?.7:1));
    }
    const chain=new Float32Array(data);
    function molecule(c,x,y,size,t,alpha){
      if(alpha<.001)return;
      protein.reset();
      const a=t*.87,b=.44+.22*sin(t*.51),ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
      for(let i=0;i<chain.length;i+=4){
        const xx=ca*chain[i]-sa*chain[i+2],z=sa*chain[i]+ca*chain[i+2];
        const yy=chain[i+1]*cb-z*sb,d=z*cb+chain[i+1]*sb;
        const zoom=70/(1-d*.17);
        protein.grain(92+xx*zoom,92+yy*zoom,chain[i+3]*(.862+.86*d));
      }
      c.save();c.translate(x,y);c.rotate(-.42+.27*sin(t*.83));
      protein.stamp(c,0,0,size*184/70,size*184/70,alpha);c.restore();
    }
    // The two backbones and rungs share a 3D axis. Subtle torsion changes
    // which strand is nearest, without moving a gene's target along the page.
    const helix=surface(149,762),pts=[],nDNA=21500;
    for(let i=0;i<nDNA;i++){
      const bridge=rng()<.245;
      const y=bridge?round((rng()-.5)*42)/60:(rng()-.5)*.727;
      const phi=y*TAU/.20-.09,side=rng()<.5?1:-1,angle=TAU*rng();
      const width=(.0385-.002*cos(6*y))* (bridge?(rng()*2-1):side);
      const r=bridge?.0008:.0044+.0011*cos(11*phi);
      const mist=rng()<.073?.0105:bridge?.00065:.00174;
      const xx=sin(phi)*width+r*cos(angle)+mist*normal();
      const yy=y+.73*r*sin(angle)+mist*normal();
      const zz=cos(phi)*width+r*sin(angle)+mist*normal();
      const a=(.36+.65*rng())*(bridge?.74:1)*(1-step(.277,.364,abs(y)));
      pts.push(xx,yy,zz,a);
    }
    const dna=new Float32Array(pts);
    function strand(c,g,chosen,time){
      const open=step(.626,.871,g.p);
      if(!open)return;
      const a=.27*sin(time*.714),s=sin(a),k=cos(a);
      const span=.304*open;
      helix.reset();
      for(let i=0;i<dna.length;i+=4){
        const yy=dna[i+1],y=abs(yy),wide=step(0,.052,span-abs(y-round(y/.2)*.2)-.178*y);
        if(!wide)continue;
        const xx=k*dna[i]+s*dna[i+2],z=k*dna[i+2]-s*dna[i];
        const lit=.94+z*13.5;
        const level=y<.10?chosen[1]:chosen[yy<0?0:2];
        const alpha=dna[i+3]*lit*wide*(.163+.837*level);
        helix.grain(74+(xx*(1+z*1.55))*1000,381+yy*1000,alpha);
      }
      helix.stamp(c,g.dna,.5,.149,.762);
    }
    return {molecule,strand};
  }
  function diagram(ctx,art){
    const shells=[pearl(4933),pearl(12951),pearl(42493)];
    const fog=document.createElement('canvas');fog.width=fog.height=80;
    const fc=fog.getContext('2d'),gradient=fc.createRadialGradient(40,40,0,40,40,40);
    for(const [r,a] of [[0,.87],[.14,.46],[.44,.115],[1,0]])gradient.addColorStop(r,'rgba(239,246,255,'+a+')');
    fc.fillStyle=gradient;fc.fillRect(0,0,80,80);
    const glow=(x,y,r,a)=>{
      if(a<=.002)return;
      ctx.globalAlpha=clamp(a);ctx.drawImage(fog,x-r,y-r,r*2,r*2);
    };
    // The moving highlights encode a forward evaluation. Inactive connections
    // keep their faint structure but have no travelling packet.
    function filament(c,e,edge,amount,gain,t,k){
      const {seed,weight}=edge;
      const alive=step(0,.052,e.end)*gain*k;
      if(alive<.002)return;
      const strength=sqrt(clamp(abs(weight)*.67)), intensity=sqrt(clamp(amount));
      c.beginPath();connection(c,e,e.end,0);
      c.lineWidth=.00082+.0008*strength;
      c.strokeStyle='#dae6ef';
      c.globalAlpha=alive*(.154+.42*intensity);
      c.stroke();
      const w=1.15+.67*strength;
      for(let bundle=0;bundle<2;bundle++){
        c.beginPath();
        for(let j=0;j<9;j++){
          const offset=(j-4)*(.0175+.036*bundle)*(1.15+.24*sin(j*2.3+seed))*w;
          connection(c,e,e.end,offset);
        }
        c.lineWidth=bundle?.00075:.00081;
        c.globalAlpha=alive*(.061+intensity*.124)*(bundle?.43:1);c.stroke();
      }
      const front=e.end<.999?e.end:t;
      if(e.end<.998){
        // A single guide fibre bridges the growing tip and its receiver.
        c.beginPath();connection(c,e,1,0);c.lineWidth=.00096;
        c.globalAlpha=alive*.19*step(.03,.41,e.end);c.stroke();
      }
      if(front<=0||front>=1.19||(!amount&&e.end>=.999))return;
      const power=e.end<.999?.96:.22+.76*intensity;
      for(let j=0;j<6;j++){
        const u=front-j*.021;
        if(u<=0||u>=1)continue;
        const [x,y]=at(e,u);
        const fade=alive*power*(1-j/6);
        if(j===0)glow(x,y,.016,fade*.75);
        pencil(c,x,y,(.00115+.00135*power)*(1-.05*j),fade);
      }
    }
    function bead(c,node,i,l,value,energy,a,time,expand,inset){
      const [x,y,birth]=node;
      if(birth<.024)return;
      const rad=(radii[l-1]+(.024+inset)*expand)*(.45+.55*step(.08,.91,birth))*(1+.078*energy*(1-expand));
      const r=rad*1.80;
      const opacity=step(.082,.86,birth)*a;
      c.save();c.translate(x,y);
      c.rotate(.12*sin(time*.9+i*1.45)+.04*l);
      c.globalAlpha=opacity;
      c.drawImage(shells[(i+l)%3],-r,-r,2*r,2*r);
      const q=sqrt(clamp(value/(l===1?1.8:.62)));
      glow(0,0,rad*(.59+1.16*energy),opacity*(.28+q*.48+energy*.55)*(1-expand));
      pencil(c,0,0,rad*(.045+.12*q+.033*energy),opacity*(.2+.8*q)*(1-expand));
      if(expand) pencil(c,0,0,.048+inset,expand*.90,'#040506');
      c.restore();
    }
    function helix(c,g,levels,chosen,time,activity){
      const p=g.p,middle=g.dna;
      art.strand(c,g,chosen,time);
      for(let i=0;i<3;i++){
        const y=labels[i],k=step(.591+.017*abs(i-1),.721+.024*abs(i-1),p);
        if(!k)continue;
        const a=k*chosen[i];
        const power=abs(levels[i]),beat=activity*min(1,power*2.48);
        glow(middle,y,.033+beat*.032,a*(.72+.37*beat));
        pencil(c,middle,y,.008+beat*.002,a);
      }
    }
    function paint(g,frame,picked,clock,side,signalAt,active,explain){
      const {layers,values}=frame,{p,rows}=g;
      if(p<=.001)return;
      const c=ctx, chinese=document.documentElement.lang!=='en', w=c.canvas.width;
      c.save();c.setTransform(w,0,0,w,0,0);c.lineCap='round';c.lineJoin='round';
      const phase=((clock-signalAt+14.4)%3.6)*1.13;
      const waves=[phase,phase-1.03,phase-2.02],heat=waves.map(v=>exp(-40*(v-1)**2));
      const path=edges.map(edge=>route(g,edge));
      const tracing=step(.85,.979,p)*explain;
      const terms=frame.terms[active]||[];
      const inset=.011*(1-step(410,620,side)),numbers=side>=380?tracing:0;
      const gates=layers[2].map(value=>value>0?1:1-tracing*.73);
      for(let a=0;a<edges.length;a++){
        const edge=edges[a],{l,i,j,weight,seed}=edge;
        const drive=abs(layers[l][i]*weight);
        const trace=l===2&&active===j&&drive?tracing:0;
        const focus=l===2?picked[j]*gates[i]:l===1?gates[j]:1;
        const visible=l===0&&i===1?g.ligandAlpha:1;
        filament(c,path[a],edge,drive,focus,waves[l]*(1+.033*cos(seed)),visible);
        if(trace>.01){
          c.beginPath();connection(c,path[a],1,0);c.lineWidth=.0017;
          c.globalAlpha=trace*.77;c.strokeStyle='#f4f8fb';c.stroke();
        }
      }
      const ligandSize=.054*(.67+.33*g.ligandAlpha);
      if(g.ligandAlpha>.001){
        glow(...g.ligand,.083,g.ligandAlpha*(.10+.10*layers[0][1]));
        art.molecule(c,...g.ligand,ligandSize*1.165,clock,g.ligandAlpha);
      }
      for(let l=1;l<=2;l++)rows[l].forEach((node,i)=>{
        const value=layers[l][i];
        const intensity=heat[l-1]*step(.0,.14,value);
        const focus=l===2?.43+.57*gates[i]:1;
        const emphasize=l===2&&terms[i]?tracing:0;
        if(emphasize)glow(node[0],node[1],.069,.7*emphasize);
        bead(c,node,i,l,value,intensity+.67*emphasize,(.76+.24*step(.0,.22,value))*focus,clock,emphasize?numbers:0,inset);
      });
      helix(c,g,values,picked,clock,heat[2]);
      c.restore();
      // Text is set in real device pixels, on a stable baseline. It never
      // moves with the point cloud, even when a response changes sign.
      const k=w/side, font=max(12,min(21,.0236*side)), num=max(15.6,min(34,.0395*side));
      const text=(label,u,v,size,weight,opacity,align='center',color='#f4f5f1')=>{
        if(opacity<=.002)return;
        c.font=weight+' '+(size*k)+'px Geist, Arial, "Microsoft YaHei", sans-serif';
        c.globalAlpha=clamp(opacity);c.fillStyle=color;c.textBaseline='middle';c.textAlign=align;
        const bound=align==='center'?.232:.151;
        c.fillText(label,round(u*w),round(v*w),w*bound);
      };
      if(numbers>.05){
        for(let i=0;i<terms.length;i++)if(terms[i]){
          const n=terms[i],label=(n<0?'−':'+')+exact(n);
          const [x,y]=rows[2][i];
          const size=max(11.3,min(18,(label.length>5?.0202:.0235)*side));
          c.globalAlpha=numbers;c.textAlign='center';c.textBaseline='middle';
          c.font='465 '+(size*k)+'px Geist, Arial, sans-serif';c.fillStyle='#f8fbfc';
          c.fillText(label,round(x*w),round(y*w),(.094+inset*1.9)*w);
        }
      }
      const caption=step(.576,.786,p);
      text(chinese?'细胞状态':'Cell state',.122,.457,font,420,caption);
      text(chinese?'细胞因子':'Cytokine',.122,.788,font,420,caption);
      for(let i=0;i<3;i++){
        const a=step(.736+.051*abs(i-1),.912+.044*abs(i-1),p);
        const v=labels[i], ink=.58+.42*picked[i];
        text((chinese?'基因 ':'Gene ')+(i+1),.848,v-max(.021,9/side),font,425,a*ink,'left','#b7bdc2');
        text(signed(values[i]),.846,v+max(.020,8.7/side),num,395,a*ink,'left');
      }
      c.globalAlpha=1;
    }
    return paint;
  }
  window.BinWuNetwork=Object.freeze({forward,geometry,endpoint,diagram,signed,silver,exact});
})();
