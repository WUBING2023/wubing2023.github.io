/* Character fields are sampled from the rotating specimens. Never read
   the composited WebGL framebuffer back to the CPU. Each cell in this
   small light field integrates a patch of membrane or organelle. */
(() => {
  'use strict';
  const {sin,cos,min,max,round,abs,sqrt,PI,floor}=Math;
  const clamp=x=>min(1,max(0,x));
  const smooth=x=>x*x*(3-2*x);
  const alphabet='01ACTGU';
  const dna=[2,3,4,5],rna=[2,3,6];
  // In the Roman face the dot is centred at (124.5,566.5) in a 1000-unit
  // em. Use the actual stem's shoulders and flared foot as a type grid.
  // The name stays in the document and never changes its line metrics.
  function emitter(seed,letter){
    const surface=seed.querySelector('canvas'),c=surface.getContext('2d');
    let em,diameter,rows,space,layers,scale;
    function layout(size,dpr){
      if(em===size&&scale===max(2,dpr))return;
      em=size;diameter=min(54,max(16,min(21,.219*em),em*.173));
      seed.style.setProperty('--diameter',diameter+'px');
      seed.style.setProperty('--stem',em*.58+'px');
      const w=max(54,Math.ceil(em*.26)),h=Math.ceil(em*.605)+26;
      scale=max(2,dpr);
      surface.width=round(w*scale);surface.height=round(h*scale);
      surface.style.width=w+'px';surface.style.height=h+'px';
      layers=em>225?3:em>139?2:1;
      rows=max(4,round(.424*em/min(12,max(7,.047*em))));
      space=.424*em/rows;
    }
    function paint(kind,t,alpha,light,age){
      if(alpha<.002){
        if(seed.hasAttribute('data-writing')){
          seed.removeAttribute('data-writing');letter.style.opacity='';surface.hidden=true;
        }
        return;
      }
      const symbols=['','01','ACTG'][kind],key=symbols||'silver';
      if(seed.dataset.writing!==key)seed.dataset.writing=key;
      if(surface.hidden)surface.hidden=false;
      // Canvas state may be reset when the browser restores the backing
      // store. Anchor every pass to the dot, even at the same CSS size.
      c.setTransform(1,0,0,1,0,0);
      c.clearRect(0,0,surface.width,surface.height);
      c.setTransform(scale,0,0,scale,surface.width*.5,26*scale);
      c.textAlign='center';c.textBaseline='middle';
      c.fillStyle=light?'#17191a':'#f5f6f0';
      const opacity=String(round((1-alpha*.92)*1000)/1000);
      if(letter.style.opacity!==opacity)letter.style.opacity=opacity;
      const label=kind===1?max(10,diameter*.53):max(8,diameter*.39);
      c.globalAlpha=alpha;
      if(symbols){
        c.font='620 '+label+'px Geist, sans-serif';
        for(let i=0;i<symbols.length;i++){
          const x=((i%2)-.5)*label*.74,y=kind===1?0:((i>>1)-.5)*label*.85;
          c.fillText(symbols[i],x,y);
        }
      }else{
        for(let i=0;i<52;i++){
          const a=i*2.399963+t*.85,r=.328*diameter*sqrt((i+.5)/52);
          c.globalAlpha=alpha*(.7+.3*cos(4*t+i));
          c.beginPath();c.arc(cos(a)*r,sin(a)*r,.025*diameter,0,2*PI);c.fill();
        }
      }
      c.font='580 '+space*1.04+'px Geist, sans-serif';
      for(let j=0;j<rows;j++){
        const cols=layers+(j===rows-1?(em<82?1:2):j===0?1:0);
        for(let i=0;i<cols;i++){
          const x=(i-(cols-1)/2)*space*.71-(j===0?.24*space:0);
          const y=em*.141+space*(j+.5)-(j===0?x*.39:0);
          const z=i+3*j;
          const front=1-(j+.5)/rows-age*2.4;
          const shine=Math.exp(-front*front*32);
          c.globalAlpha=alpha*min(1,.76+.22*cos(6*t+.73*j+i)+.42*shine);
          if(symbols)c.fillText(symbols[(z+floor(t*2+z*.19))%symbols.length],x,y);
          else for(let h=0;h<12;h++){
            c.fillRect(x+space*.32*sin(z+h*7.3),y+space*.48*cos(h*2.2+z+t),1.15,1.15);
          }
        }
      }
    }
    return {layout,paint};
  }
  const fontCache=new Map();
  // Hinted glyphs at the backing resolution, reused at integer positions.
  function typeface(size){
    if(fontCache.has(size))return fontCache.get(size);
    const tile=Math.ceil(size*1.2);
    const faces=Array.from(alphabet,letter=>{
      const el=document.createElement('canvas');
      el.width=el.height=tile;
      const c=el.getContext('2d');
      c.font=(size<16?590:520)+' '+size+'px Geist, sans-serif';
      c.fillStyle='rgb(244,248,255)';
      const m=c.measureText(letter);
      c.fillText(letter,(tile+m.actualBoundingBoxLeft-m.actualBoundingBoxRight)*.5,
        (tile+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5);
      return el;
    });
    if(fontCache.size>12)fontCache.delete(fontCache.keys().next().value);
    fontCache.set(size,faces);
    return faces;
  }
  function field(cols,rows){
    const n=cols*rows,light=new Float32Array(n),prev=new Float32Array(n);
    const seed=new Float32Array(n),offset=new Float32Array(n);
    let key=91827;
    for(let i=0;i<n;i++){
      key=(Math.imul(1664525,key)+1013904223)>>>0;
      seed[i]=key/4294967296;
      offset[i]=((Math.imul(key,41939)>>>0)/4294967296);
    }
    return {cols,rows,light,prev,seed,offset,last:-1};
  }
  // Splat each projected sample continuously across the neighbouring type.
  function add(map,u,v,q){
    const {cols,rows,light}=map;
    const x=cols*u-.5,y=rows*v-.5;
    if(x<0||x>=cols-1||y<0||y>=rows-1)return;
    const a=x|0,b=y|0,k=a+b*cols,fx=x-a,fy=y-b;
    light[k]+=q*(1-fx)*(1-fy);light[k+1]+=q*fx*(1-fy);
    light[k+cols]+=q*(1-fx)*fy;light[k+cols+1]+=q*fx*fy;
  }
  // WebGL draws all active characters in one call. A sprite occupies one
  // projected sample, with the face selected from an in-memory font atlas.
  // Use the existing context; the artwork stays on one composited surface.
  function compositor(gl,compile,resume){
    const prog=gl.createProgram();
    gl.attachShader(prog,compile(gl.VERTEX_SHADER,`
      attribute vec4 mark;
      uniform float extent;
      varying vec2 ink;
      void main(){
        gl_Position=vec4(2.*mark.x-1.,1.-2.*mark.y,0.,1.);
        gl_PointSize=extent; ink=mark.zw;
      }`));
    gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,`
      precision mediump float;
      uniform sampler2D glyphs;
      varying vec2 ink;
      void main(){
        vec2 pos=vec2((gl_PointCoord.x+ink.x)/7.,gl_PointCoord.y);
        float a=texture2D(glyphs,pos).a*ink.y;
        gl_FragColor=vec4(vec3(.959,.975,1.)*a,a);
      }`));
    // The point-cloud program has four attributes; leave them bound.
    const attr=4;
    gl.bindAttribLocation(prog,attr,'mark');gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
    const extent=gl.getUniformLocation(prog,'extent');
    const letters=gl.createTexture(),buffer=gl.createBuffer();
    const atlas=document.createElement('canvas');
    let size=0;
    const stream=new Float32Array(132*93*4);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,stream.byteLength,gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(attr,4,gl.FLOAT,false,16,0);
    function paint(faces,count){
      gl.useProgram(prog);
      gl.bindTexture(gl.TEXTURE_2D,letters);
      if(size!==faces[0].width){
        size=faces[0].width;
        atlas.width=size*7;atlas.height=size;
        const ctx=atlas.getContext('2d');
        faces.forEach((face,i)=>ctx.drawImage(face,size*i,0));
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
        gl.uniform1f(extent,size);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,stream.subarray(0,count));
      gl.enableVertexAttribArray(attr);gl.drawArrays(gl.POINTS,0,count/4);
      gl.disableVertexAttribArray(attr);gl.useProgram(resume);
    }
    return {stream,paint};
  }
  function make(shapes){
    let plane;
    const pos=shapes.points,nor=shapes.structure;
    const pulse={from:0,to:0,strength:0,radius:-.12};
    const project=(grid,t,look)=>{
      const th=t*PI/6, yaw=.385*sin(th)+.36*look[0],pitch=.23*sin(th*2+.13)+.31*look[1];
      const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch),lift=4.8*sin(th);
      const n=min(shapes.count,max(25500,grid.cols*grid.rows*4.94))|0;
      const k=grid.cols*grid.rows/n;
      // Keep the two membranes distinct in a coarse type grid.
      const coreX=-32*cy+8*sy,coreY=12*cp+(32*sy+8*cy)*sp;
      grid.light.fill(0);
      for(let i=0,j=0,l=0;i<n;i++,j+=6,l+=4){
        const x0=pos[j],y0=pos[j+1],z0=pos[j+2],layer=nor[l+3];
        const scale=1+.013*sin(.011*x0+.018*y0+th*2);
        const x=cy*x0*scale+sy*z0,z=cy*z0-sy*x0*scale;
        const y=cp*y0*scale+sp*z,d=cp*z-sp*y0*scale;
        const perspective=(1+d*.00029)/628;
        const nx=cy*nor[l]+sy*nor[l+2];
        const nz=cp*(cy*nor[l+2]-sy*nor[l])-sp*nor[l+1];
        const ny=cp*nor[l+1]+sp*(cy*nor[l+2]-sy*nor[l]);
        const rim=(1-abs(nz))**2;
        const facing=clamp(.55+.0023*d);
        const lit=clamp(.57-.00137*x-.00151*y+.00055*d);
        let b;
        if(layer<.5){
          const glint=max(0,-.56*nx-.61*ny+.56*nz);
          b=.022+.103*lit+(.53+1.04*lit)*rim+.48*glint*glint*glint;
        }else if(layer<1.5)b=.137+1.45*rim+.153*lit;
        else if(layer<2.5)b=(.14+1.38*rim+.107*lit)*(.37+1.05*facing)*(layer===2?.65:1.55);
        else b=layer<3.5?.43+.53*facing:.94;
        if(layer<2.2||layer>=2.5){
          const u=(x-coreX)/109,v=(y-coreY-(x-coreX)*.158)/92;
          const core=u*u+v*v;
          if(core<.98)b*=.38+.62*smooth(clamp((core-.5)/.48));
        }
        add(grid,x*perspective+.5,y*perspective+.5+lift/628,
            k*b*pos[j+5]*pos[j+4]*(.69+.42*facing));
      }
    };
    function cell(c,t,look,port,diameter,gpu,width){
      const {from,to,strength,radius}=pulse;
      if(strength<=.0001)return;
      const marks=gpu?.stream;
      let count=0;
      const cols=round(min(131,max(42,diameter/(diameter<505?6.38:7.72))));
      const rows=round(cols*.692);
      if(!plane||plane.cols!==cols)plane=field(cols,rows);
      const {light,seed,prev,offset,last}=plane;
      project(plane,t,look);
      const w=width/cols,h=width/rows;
      const faces=typeface(round(h*.95)),half=faces[0].width*.5;
      const damper=last<0||t-last>.12?1:1-Math.exp(-32*(t-last));
      plane.last=t;
      const wave=from!==to && radius<1.24;
      const px=port[0],py=port[1];
      if(!gpu)c.save();
      for(let i=0,j=0;j<rows;j++){
        const v=(j+.5)/rows, sway=sin(j*.15-t*.79);
        for(let col=0;col<cols;col++,i++){
          const val=prev[i]+(light[i]-prev[i])*damper;
          prev[i]=val;
          if(val<.017)continue;
          const u=(col+.5)/cols,a=seed[i],b=offset[i];
          let kind=to,alpha=strength,spark=0;
          if(wave){
            const dist=sqrt((u-px)**2+(v-py)**2)+.027*(b-.5)+.009*sin(28*v-13*u);
            const trail=radius-dist;
            const amount=smooth(clamp(.5+trail*5.8));
            if(!from)alpha*=amount;
            if(!to)alpha*=1-amount;
            if(alpha<.004)continue;
            kind=from&&to?(amount>a?to:from):from||to;
            spark=max(0,1-abs(trail)*11);
          }
          if(!kind)continue;
          // Independent clocks dim a glyph at the instant it changes. Only a
          // small fraction blink together. A wave of brighter type drifts
          // through the material while the contour keeps rotating.
          const tick=t*(.63+1.07*b)+a*18,integer=floor(tick);
          const flash=abs(tick-integer-.5);
          const index=kind===1?(integer&1):2+((integer+(a*8|0))&3);
          const beam=.5+.5*sin(col*.114+v*7-t*2.37+sway);
          const lum=min(1,val*(1.045+.59*val)/(.96+val*(.85+.395*val)));
          const glint=(.66+.29*b+.21*beam+.29*beam**10)*(1-.47*clamp(9*(flash-.39)));
          const power=alpha*clamp(lum*glint+.84*spark*min(1,lum*3));
          const x=(col+.5+.23*sway+.06*(b-.5))*w;
          const y=(j+.5+.255*sin(.14*col+.72*sway+t*.68)+.051*(a-.5))*h;
          if(gpu){
            marks[count++]=(half+round(x-half))/width;marks[count++]=(half+round(y-half))/width;
            marks[count++]=index;marks[count++]=power;
          }else{
            c.globalAlpha=power;c.drawImage(faces[index],round(x-half),round(y-half));
          }
        }
      }
      if(gpu)gpu.paint(faces,count);else c.restore();
    }
    // One carrier has a closed, elastic surface. The other is an open
    // strand. Project both at backing resolution so the type stays sharp.
    const beads=Array.from({length:167},(_,i)=>{
      const y=1-2*(i+.5)/167,r=sqrt(1-y*y),a=i*2.39996323;
      return [r*cos(a),y,r*sin(a)];
    });
    // On the next pass the same three changes are carried by different
    // structures. The Y has a fixed stem and two independently hinged arms.
    let folds;
    function domain(seed){
      const el=document.createElement('canvas');el.width=86;el.height=146;
      const ctx=el.getContext('2d');
      function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
      for(let j=0;j<3850;j++){
        const side=rnd()*2*PI,v=2*rnd()-1;
        const rad=.92+.08*sin(4*side+v*5)+.034*cos(7*v-side)+.11*(rnd()-.5);
        const f=sqrt(1-v*v)*rad,d=sin(side)*f,light=.29-.24*cos(side)-.12*v+.25*d;
        const stray=j%13===0?11:2;
        const x=43+29*f*cos(side)+3*cos(6*v)+stray*(rnd()-.5);
        const y=73+58*v+3*sin(side*6)+stray*(rnd()-.5);
        const size=.83+rnd()*2.1;
        ctx.fillStyle='#f0f7ff';ctx.globalAlpha=clamp(.11+light*.79);
        ctx.fillRect(x,y,size,size);
      }
      return el;
    }
    function antibody(c,x,y,r,t,opacity,press){
      if(!folds)folds=[domain(121),domain(707),domain(59)];
      const yaw=.66*cos(t*.92),tilt=sin(t*1.22)*.29;
      c.save();c.translate(x,y);c.scale(r,r);c.rotate(tilt+.48*press);
      function lobe(x,y,ang,k,z){
        const d=1+.11*z;
        c.save();c.translate(x,y);c.rotate(ang);c.scale(.43*d,.695*d);
        c.globalAlpha=opacity*(.85+.15*z);c.drawImage(folds[k%3],-.5,-.5,1,1);c.restore();
      }
      c.lineCap='round';c.strokeStyle='#e9f4ff';
      for(const sign of [-1,1]){
        const z=sign*sin(yaw),a=sign*(.786+.11*sin(t*1.57+sign)-.23*press);
        c.save();c.scale(cos(yaw),1);
        for(let j=0;j<3;j++){
          c.globalAlpha=opacity*(.76-j*.18);c.lineWidth=.018-j*.004;
          c.beginPath();c.moveTo(sign*.125,.27);c.bezierCurveTo(sign*.13,.017,-.04*sign,-.15,sign*(.28+j*.036),-.33);c.stroke();
        }
        for(let j=0;j<2;j++)lobe(sign*(.146-.015*j),.337+j*.471,sign*(.07-j*.09),1+j,z*.36);
        c.translate(.075*sign,-.086);c.rotate(a);
        for(let i=0;i<2;i++)for(let k=0;k<2;k++){
          lobe((k-.5)*.29,-.392-.485*i+(k===1?.014:0),.058*sign*(i?-.4:1),i+k,z);
        }
        c.restore();
      }
      c.restore();
    }
    function alternate(c,t,span,ox,oy,alpha,kind,bank,type){
      const angle=(kind===1?-.52:-.31)+bank+.2*sin(1.2*t);
      const ct=cos(angle),st=sin(angle);
      const rotate=(x,y)=>[ct*x-st*y,st*x+ct*y];
      function trace(points,w,a){
        c.lineWidth=span*w;c.globalAlpha=alpha*a;c.beginPath();
        for(let i=0;i<points.length;i++){
          const p=points[i],x=ox+p[0]*span,y=oy+p[1]*span;
          if(i)c.lineTo(x,y);else c.moveTo(x,y);
        }
        c.stroke();
      }
      function bead(p,r,a){
        c.globalAlpha=alpha*clamp(a);
        c.beginPath();c.arc(ox+p[0]*span,oy+p[1]*span,r*span,0,2*PI);c.fill();
      }
      if(kind===1){
        // Two strands twisting round one shared, slowly flexing axis.
        function site(u,side){
          const a=3.84*PI*u-2.12*t,x=(u-.5)*.935,z=side*cos(a);
          const y=side*sin(a)*.163+.044*sin(5.4*u+t*1.6);
          return [...rotate(x,y),z];
        }
        for(let i=0;i<=26;i++){
          const a=site(i/26,-1),b=site(i/26,1);
          trace([a,b],.0052,.31+.31*abs(a[2]));
        }
        for(const side of [-1,1]){
          const strand=[];
          for(let i=0;i<=108;i++){
            const p=site(i/108,side);strand.push(p);
            bead(p,.0064+.0026*p[2],.59+.3*p[2]);
          }
          trace(strand,.007,.52);
          for(let i=0;i<15;i++){
            const u=(i+(side===1?.35:.65))/15,p=site(u,side),a=3.84*PI*u-2.12*t;
            const q=rotate(0,.058*sin(a)*side);
            type(p[0]+q[0],p[1]+q[1],floor(11+u*26+t*1.8+side*.5)&1,
              (.66+.334*p[2])*(p[2]<0?.08+.92*clamp(abs(sin(a))*2.4):1),p[2]<.23);
          }
        }
      }else{
        // Fold an ACU strand into a hairpin, retaining one continuous
        // backbone around the loop and across both sides of the stem.
        const R=.17+.016*sin(2.5*t),X=.291,breakAt=.705;
        function stem(u,s,extra=0){
          const x=-.49+u*.66,y=.063*sin(4.2*u-t*2)*sin(PI*u);
          const spread=.114+.036*cos(PI*u)*cos(PI*u)+extra;
          return rotate(x,y+s*spread);
        }
        const loop=u=>{
          const a=(u-.5)*(PI+breakAt*2);
          return rotate(X+R*cos(a),R*sin(a));
        };
        for(let i=1;i<9;i++){
          const u=(i+.2)/9.6;
          trace([stem(u,-1),stem(u,1)],.0054,.53);
        }
        const backbone=[];
        for(let i=0;i<=72;i++)backbone.push(stem(i/72,-1));
        for(let i=0;i<=54;i++)backbone.push(loop(i/54));
        for(let i=72;i>=0;i--)backbone.push(stem(i/72,1));
        trace(backbone,.011,.87);
        backbone.forEach((p,i)=>bead(p,.006+.004*cos(i*3.17),.63+.34*sin(i*.41-4*t)));
        for(let i=0;i<9;i++)for(const side of [-1,1]){
          const u=(i+.2)/9.6,p=stem(u,side,.081),a=stem(u,side);
          bead(a,.014,.98);
          type(p[0],p[1],i===0?3:(i%2===0)===(side===1)?2:6,.92,true);
        }
        for(let i=0;i<9;i++){
          const u=(i+1.13)/10.26,a=(u-.5)*(PI+breakAt*2),p=loop(u),q=rotate(.077*cos(a),.077*sin(a));
          type(p[0]+q[0],p[1]+q[1],rna[i%3],.98,true);
          bead(p,.014,.89);
        }
      }
    }
    function molecule(c,cx,cy,diameter,t,alpha,kind,compact,press=0,bank=0,second=false,asDNA=false){
      if(alpha<=.002||diameter<1)return;
      const scale=c.getTransform().a,span=diameter*scale;
      const ox=cx*scale,oy=cy*scale;
      const em=max(4,round(span*(kind===1?(compact?.107:.092):(compact?.128:.113))));
      const faces=typeface(em),small=typeface(max(4,round(.72*em)));
      function type(x,y,id,light,far){
        const tile=(far?small:faces)[id];
        c.globalAlpha=alpha*clamp(light);
        c.drawImage(tile,round(ox+span*x-tile.width/2),round(oy+span*y-tile.height/2));
      }
      c.save();c.setTransform(1,0,0,1,0,0);
      c.strokeStyle=c.fillStyle='#f4f7fb';
      if(second){
        alternate(c,t,span,ox,oy,alpha,kind,bank,type);
      }else if(kind===1){
        // The envelope flattens at contact. Its writing turns with it,
        // bright on this hemisphere and much fainter on the far side.
        const rx=.402+.011*sin(3.1*t)-.088*press,ry=.405-.014*sin(3.1*t)+.041*press;
        const a=t*.74,cs=cos(a),sn=sin(a);
        const beta=.36+.2*sin(.91*t),cb=cos(beta),sb=sin(beta);
        const ring=c.createRadialGradient(ox,oy,0,ox,oy,.48*span);
        ring.addColorStop(0,'rgba(169,202,231,.015)');
        ring.addColorStop(.74,'rgba(192,215,237,.055)');
        ring.addColorStop(.86,'rgba(239,244,255,.20)');
        ring.addColorStop(1,'rgba(225,239,255,0)');
        c.fillStyle=ring;c.globalAlpha=alpha;
        c.fillRect(ox-.5*span,oy-.5*span,span,span);
        c.fillStyle='#f4f7fb';
        for(let j=0;j<5;j++){
          c.beginPath();
          for(let i=0;i<=125;i++){
            const a=i*2*PI/125;
            const w=.009*sin(4*a+2.7*t+.7*j)+.005*cos(7*a-2*t+j)+j*.006;
            const x=ox+span*(rx+w)*cos(a),y=oy+span*(ry+w)*sin(a);
            i?c.lineTo(x,y):c.moveTo(x,y);
          }
          c.globalAlpha=alpha*(j===2?.74:.23);c.lineWidth=max(.85,span*.004);c.stroke();
        }
        for(let i=0;i<beads.length;i++){
          const q=beads[i],x=cs*q[0]-sn*q[2],d=sn*q[0]+cs*q[2];
          const y=q[1]*cb-d*sb,z=d*cb+q[1]*sb;
          const tick=i*3.768+t*(.77+(i%7)*.141),k=floor(tick);
          const pulse=1-.63*clamp((abs(tick-k-.5)-.31)*5.5);
          const edge=smooth(clamp((z+.18)*1.76));
          type(x*rx*(.93+.1*z),y*ry*(.93+.1*z),k&1,
            (.11+edge*(.66+.27*z))*pulse,z<.2);
        }
        for(let i=0;i<126;i++){
          const a=i*2.39996+t*(.38+.024*(i%6));
          const w=.019+.047*sin(i+2*t)*cos(.77*i+1.15*t),d=span*(.006+.004*(i%3));
          c.globalAlpha=alpha*(.4+.28*cos(i*1.93+3*t));
          c.fillRect(ox+span*(rx+w)*cos(a)-.5*d,oy+span*(ry+w)*sin(a)-.5*d,d,d);
        }
      }else{
        // A single phosphodiester backbone. Alternating bases sit on
        // short stems, while a lifted bend travels from one end to the other.
        const bases=asDNA?dna:rna;
        const tilt=-.36+.22*sin(1.49*t)+bank,ct=cos(tilt),st=sin(tilt);
        const bend=1+.11*cos(2.42*t);
        function site(u,off=0){
          const a=u*PI*2.26-.42+sin(1.43*t)*.74,b=a+.81*cos(t*.92);
          const z=cos(b);
          // Keep adjacent stems on opposite sides of the wave. Measuring
          // along one shared transverse axis avoids bunching in the bends.
          const X=(u-.5)*.927;
          const Y=(.15*sin(a)*bend+.018*sin(1.72*b))*(1+.084*z)+off;
          return [ct*X-st*Y,st*X+ct*Y,z];
        }
        for(let j=-2;j<3;j++){
          c.beginPath();
          for(let i=0;i<=95;i++){
            const u=i/95,p=site(u,.008*j*cos(17*u-2*t));
            const x=ox+span*p[0],y=oy+span*p[1];
            i?c.lineTo(x,y):c.moveTo(x,y);
          }
          c.globalAlpha=alpha*(j===0?.94:.39);c.lineWidth=max(1,span*.006);c.stroke();
        }
        for(let i=0;i<18;i++){
          const u=(i+.5)/18,side=i&1?-1:1;
          const q=site(u,side*(.242+.032*sin(.76*i+t)));
          type(q[0],q[1],bases[(i+1)%bases.length],.105+.062*cos(t*2.23-i*1.14),true);
        }
        for(let i=0;i<12;i++){
          const u=i/11,side=i&1?-1:1,base=site(u);
          const p=site(u,side*(.128+.009*sin(2*t+i*2.8)));
          const light=.77+.21*base[2],x=ox+span*base[0],y=oy+span*base[1];
          c.globalAlpha=alpha*light*.82;c.lineWidth=max(.85,.0044*span);c.beginPath();
          c.moveTo(x,y);c.lineTo(.47*x+.53*(ox+span*p[0]),.47*y+.53*(oy+span*p[1]));c.stroke();
          c.beginPath();c.arc(x,y,span*(.012+.004*base[2]),0,2*PI);c.fill();
          const v=i*1.41-t*3.43;
          type(p[0],p[1],bases[i%bases.length],light+.13*cos(v),base[2]<-.65);
        }
        for(let i=0;i<136;i++){
          const q=site(i/135,.027*sin(i*1.31+t*3)*cos(i*.277-t));
          const d=span*(.006+.003*cos(3*i+t));
          c.globalAlpha=alpha*(.55+.33*sin(i+4*t));
          c.fillRect(ox+span*q[0]-d*.5,oy+span*q[1]-d*.5,d,d);
        }
      }
      c.restore();
    }
    return {cell,molecule,pulse,antibody};
  }
  window.BinWuNotation={make,compositor,emitter};
})();
