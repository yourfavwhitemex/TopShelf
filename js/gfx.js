// Sprite renderer. WebGL2 with one shader: every pixel of every sprite is lit by its place in the shop.
// The lighting follows LutLight2D (github.com/NullTale/LutLight2D, MIT): a pixel slides along a ramp from a cool shadow
// to its own colour, and lamp pools are banded and dithered on the light map's own pixel grid.
export const W=1672,H=941,LW=418,LH=235,GW=209,GH=118;
const VS=`#version 300 es
layout(location=0) in vec2 p;layout(location=1) in vec2 t;layout(location=2) in vec4 c;layout(location=3) in vec2 m;
uniform vec4 V;out vec2 u,w;out vec4 k;out vec2 n;
void main(){u=t;w=p;k=c;n=m;gl_Position=vec4((p.x-V.x)*V.z-1.,1.-(p.y-V.y)*V.w,0.,1.);}`;
const FS=`#version 300 es
precision mediump float;precision highp int;
in vec2 u;in highp vec2 w;in vec4 k;in vec2 n;out vec4 o;
uniform sampler2D T,L,P;
const float M[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
void main(){
  vec4 s=texture(T,u);if(s.a<.004)discard;
  vec3 c=s.rgb/s.a;c=mix(c*k.rgb,k.rgb,n.x);
  if(n.y>0.){
    vec2 q=w/vec2(${W}.,${H}.);
    vec3 a=texture(L,q).rgb*1.5,b=texture(P,q).rgb*1.5;
    float I=max(b.r,max(b.g,b.b));
    ivec2 g=ivec2(mod(floor(q*vec2(${LW}.,${LH}.)),4.));
    float d=(M[g.x+g.y*4]+.5)/16.;
    float band=floor(I*5.+.5+(d-.5)*.6)/5.;
    vec3 l=a+(I>.003?b/I:vec3(0.))*band;
    float J=max(l.r,max(l.g,l.b));vec3 h=J>.003?l/J:vec3(1.);float z=min(J,1.5);
    vec3 dark=c*vec3(.27,.2,.46)+vec3(.007,.005,.013);
    vec3 r=mix(dark,c*mix(vec3(1.),h,.72),min(z,1.))+c*h*max(z-1.,0.)*.9;
    c=mix(c,r,n.y);
  }
  float al=s.a*k.a;o=vec4(c*al,al);
}`;
export function createGfx(cv,force2d){
  const o={antialias:false,alpha:false,powerPreference:"high-performance"};
  let gl=null; if(!force2d)try{gl=cv.getContext("webgl2",o);}catch{}
  return gl?glBackend(cv,gl):canvasBackend(cv);
}
const WHITE=[1,1,1];
function glBackend(cv,gl){
  const N=10,MAXQ=512,data=new Float32Array(MAXQ*4*N);let q=0,cur=null,add=false,prog,U,vb;
  const texs=new WeakMap();
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;};
  let light,pool;
  const mk=f=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t;};
  let gen=0;
  function init(){
    gen++;prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);U=gl.getUniformLocation(prog,"V");["T","L","P"].forEach((n,i)=>gl.uniform1i(gl.getUniformLocation(prog,n),i));
    vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    const ix=new Uint16Array(MAXQ*6);for(let i=0;i<MAXQ;i++)ix.set([0,1,2,0,2,3].map(v=>v+i*4),i*6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
    [[0,2,0],[1,2,2],[2,4,4],[3,2,8]].forEach(([l,n,f])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,N*4,f*4);});
    gl.enable(gl.BLEND);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.activeTexture(gl.TEXTURE1);light=mk(gl.LINEAR);gl.activeTexture(gl.TEXTURE2);pool=mk(gl.NEAREST);gl.activeTexture(gl.TEXTURE0);
  }
  init();
  let lost=false;
  cv.addEventListener("webglcontextlost",e=>{e.preventDefault();lost=true;});
  cv.addEventListener("webglcontextrestored",()=>{init();lost=false;});
  function flush(){
    if(!q)return;
    gl.bindTexture(gl.TEXTURE_2D,cur);gl.blendFunc(gl.ONE,add?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,q*4*N));gl.drawElements(gl.TRIANGLES,q*6,gl.UNSIGNED_SHORT,0);q=0;
  }
  function tex(im,live){
    let e=texs.get(im);
    if(!e||e.gen!==gen){flush();e={t:mk(live?gl.NEAREST:gl.LINEAR),gen,fresh:true};texs.set(im,e);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);}
    else if(live){flush();gl.bindTexture(gl.TEXTURE_2D,e.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);}
    return e.t;
  }
  const api={kind:"webgl",get lost(){return lost;},
    begin(vx,vy,vw,vh,L){
      if(lost)return;
      gl.viewport(0,0,cv.width,cv.height);gl.uniform4f(U,vx,vy,2/vw,2/vh);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,light);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,L.amb);
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,pool);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,L.pool);
      gl.activeTexture(gl.TEXTURE0);cur=null;q=0;
    },
    // quad: optional 4 corners [x,y]x4 (tl,tr,br,bl); lit 0..1; mix 0..1 replaces the colour with tint
    img(im,sx,sy,sw,sh,x,y,w,h,{alpha=1,flip=false,tint=WHITE,mix=0,lit=1,glow=false,quad=null,live=false}={}){
      if(lost||!im||!im.width)return;
      const t=tex(im,live);if(t!==cur||glow!==add||q>=MAXQ){flush();cur=t;add=glow;}
      const iw=im.width,ih=im.height;let u0=sx/iw,u1=(sx+sw)/iw;const v0=sy/ih,v1=(sy+sh)/ih;if(flip)[u0,u1]=[u1,u0];
      const Q=quad||[x,y,x+w,y,x+w,y+h,x,y+h],uv=[u0,v0,u1,v0,u1,v1,u0,v1];let i=q*4*N;
      for(let c=0;c<4;c++){data[i++]=Q[c*2];data[i++]=Q[c*2+1];data[i++]=uv[c*2];data[i++]=uv[c*2+1];data[i++]=tint[0];data[i++]=tint[1];data[i++]=tint[2];data[i++]=alpha;data[i++]=mix;data[i++]=lit;}
      q++;
    },
    end(){if(!lost)flush();}
  };
  return api;
}
// plain canvas version for browsers without WebGL2: same calls, softer lighting
function canvasBackend(cv){
  const c=cv.getContext("2d");let V,L,done;const tmp=document.createElement("canvas"),tc=tmp.getContext("2d");
  const applyLight=()=>{if(done)return;done=true;c.globalCompositeOperation="multiply";c.globalAlpha=1;c.drawImage(L.mix,0,0,W,H);c.globalCompositeOperation="source-over";};
  return {kind:"canvas",
    begin(vx,vy,vw,vh,l){V=[vx,vy,vw,vh];L=l;done=false;c.setTransform(cv.width/vw,0,0,cv.height/vh,-vx*cv.width/vw,-vy*cv.height/vh);},
    img(im,sx,sy,sw,sh,x,y,w,h,{alpha=1,flip=false,tint=WHITE,mix=0,lit=1,glow=false,quad=null}={}){
      if(!im||!im.width)return;if(!lit)applyLight();
      c.globalAlpha=alpha;c.globalCompositeOperation=glow?"lighter":"source-over";c.save();
      if(mix>.5){tmp.width=sw;tmp.height=sh;tc.drawImage(im,sx,sy,sw,sh,0,0,sw,sh);tc.globalCompositeOperation="source-in";tc.fillStyle=`rgb(${tint.map(v=>v*255|0)})`;tc.fillRect(0,0,sw,sh);im=tmp;sx=sy=0;}
      if(quad){c.transform((quad[2]-quad[0])/sw,(quad[3]-quad[1])/sw,(quad[6]-quad[0])/sh,(quad[7]-quad[1])/sh,quad[0],quad[1]);c.drawImage(im,sx,sy,sw,sh,0,0,sw,sh);}
      else if(flip){c.translate(x+w,y);c.scale(-1,1);c.drawImage(im,sx,sy,sw,sh,0,0,w,h);}
      else c.drawImage(im,sx,sy,sw,sh,x,y,w,h);
      c.restore();c.globalAlpha=1;c.globalCompositeOperation="source-over";
    },
    end(){applyLight();}
  };
}

/* ---------- light maps ---------- */
const mk=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return[c,c.getContext("2d")];};
const [amb,A]=mk(LW,LH),[poolC,B]=mk(LW,LH),[glowC,G]=mk(GW,GH),[mixC,X]=mk(LW,LH);
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const lerp=(a,b,k)=>Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*k):a+(b-a)*k;
const key=(K,x)=>{for(let i=1;i<K.length;i++)if(x<=K[i][0])return lerp(K[i-1][1],K[i][1],(x-K[i-1][0])/(K[i][0]-K[i-1][0]));return K[K.length-1][1];};
const IN_I=[[0,1.02],[.35,.78],[.6,.46],[1,.27]],IN_C=[[0,[1,.91,.78]],[.35,[1,.76,.7]],[.6,[.8,.6,.92]],[1,[.52,.55,1]]];
const OUT_C=[[0,[1,.95,.88]],[.45,[1,.72,.76]],[.7,[.86,.76,1]],[1,[1,1,1]]],SUN=[[0,.66],[.3,.46],[.55,0],[1,0]];
const LAMPS=[[215,560,270],[650,640,290],[430,430,230],[960,560,300],[1290,430,260],[1520,590,270]];
const rgb=(c,i,k=1.5)=>`rgb(${c.map(v=>Math.max(0,Math.min(255,v*i*255/k|0)))})`;
function spot(c,s,x,y,r,col,i,k){if(i<.01)return;const g=c.createRadialGradient(x*s,y*s,0,x*s,y*s,r*s);g.addColorStop(0,rgb(col,i,k));g.addColorStop(.55,rgb(col,i*.45,k));g.addColorStop(1,"#000");c.fillStyle=g;c.beginPath();c.arc(x*s,y*s,r*s,0,7);c.fill();}
function bloom(x,y,rx,ry,c,i){const s=GW/W;G.save();G.translate(x*s,y*s);G.scale(1,ry/rx);const g=G.createRadialGradient(0,0,0,0,0,rx*s);g.addColorStop(0,rgb(c,i,1));g.addColorStop(1,"#000");G.fillStyle=g;G.beginPath();G.arc(0,0,rx*s,0,7);G.fill();G.restore();}
const reset=(c,w,h,f)=>{c.globalCompositeOperation="source-over";c.fillStyle=f;c.fillRect(0,0,w,h);};
export const sunAt=tod=>key(SUN,tod);
export const nightAt=tod=>smooth(.5,.8,tod);
// st: {room,tod,t,door,register,scale,cam,cars:[x...]}
export function lightMaps(st){
  const s=LW/W,{t,tod}=st;
  if(st.room==="grow"){
    reset(A,LW,LH,rgb([.95,.74,.96],.62));reset(B,LW,LH,"#000");reset(G,GW,GH,"#000");B.globalCompositeOperation=G.globalCompositeOperation="lighter";
    const hum=.96+.04*Math.sin(t*9.3)*Math.sin(t*2.1),b=st.boost?1.25:1;
    for(const[x,y,r]of[[565,330,430],[940,330,430],[565,640,380],[940,640,380]])spot(B,s,x,y,r,[1,.56,.92],.35*hum*b,1.5);
    spot(B,s,1380,120,300,[1,.82,.5],.5,1.5);spot(B,s,1395,360,240,[1,.85,.6],.3,1.5);
    bloom(565,122,190,40,[1,.3,.75],.42*hum*b);bloom(940,122,190,40,[1,.3,.75],.42*hum*b);bloom(1382,84,60,50,[1,.75,.35],.4);
  }else{
    const i=key(IN_I,tod),c=key(IN_C,tod),oc=key(OUT_C,tod);
    reset(A,LW,LH,rgb(c,i));A.fillStyle=rgb(oc,1.02);A.fillRect(0,0,LW,50);
    A.beginPath();A.moveTo(0,50*1);[[0,560],[112,200],[738,200],[738,214],[1216,214],[1216,200],[1560,200],[1672,470],[1672,0],[0,0]].forEach(([x,y])=>A.lineTo(x*s,y*s));A.fill();
    A.fillRect(740*s,234*s,472*s,116*s);A.fillRect(1424*s,250*s,82*s,122*s);
    reset(B,LW,LH,"#000");B.globalCompositeOperation="lighter";
    const sun=sunAt(tod)*(1+.05*Math.sin(t*.7));
    if(sun>.01){const g=B.createLinearGradient(0,380*s,0,740*s);g.addColorStop(0,rgb([1,.62,.36],sun));g.addColorStop(1,"#000");B.fillStyle=g;
      for(let n=0;n<4;n++){const x=750+n*118;B.beginPath();[[x,382],[x+98,382],[x-120,740],[x-218,740]].forEach(([a,b])=>B.lineTo(a*s,b*s));B.fill();}}
    let on=smooth(.3,.36,tod);if(tod>.3&&tod<.42)on*=Math.sin(t*37)+Math.sin(t*23.3)>-.4?1:.25;
    for(const[x,y,r]of LAMPS)spot(B,s,x,y,r,[1,.8,.55],.56*on,1.5);
    const dark=1-i,neon=(.26+.8*dark)*(.93+.07*Math.sin(t*13)*Math.sin(t*3.1))*(st.neon??1);
    spot(B,s,434,310,320,[1,.4,.72],neon,1.5);spot(B,s,1270,330,130,[.5,1,.62],.16+.45*dark,1.5);
    spot(B,s,1290,390,200,[1,.9,.55],.75*st.register,1.5);spot(B,s,690,610,180,[1,.95,.7],.8*st.scale,1.5);spot(B,s,1466,390,190,oc,.5*st.door,1.5);
    for(const x of st.cars){B.save();B.beginPath();B.rect(740*s,360*s,476*s,300*s);B.clip();spot(B,s,x-90,440,170,[1,.95,.75],.6,1.5);B.restore();spot(B,s,x,150,210,[1,.93,.7],.85,1.5);}
    if(st.cam)spot(B,s,690,640,240,[1,.16,.2],st.cam*(.5+.12*Math.sin(t*9)),1.5);
    reset(G,GW,GH,"#000");G.globalCompositeOperation="lighter";
    bloom(434,272,240,56,[1,.3,.65],.13+.45*dark*neon);bloom(1270,316,60,40,[.4,1,.55],.05+.22*dark);
    const n=nightAt(tod);bloom(1543,52,120,70,[.6,.7,1],.3*n);bloom(1543,60,170,70,[1,.55,.2],.3*(1-n));
    for(const x of st.cars){bloom(x+22,122,70,34,[1,.95,.7],.75);bloom(x+130,122,60,18,[1,.95,.7],.3);bloom(x-150,122,36,20,[1,.1,.1],.5);}
  }
  if(st.need2d){reset(X,LW,LH,"#000");X.globalCompositeOperation="lighter";X.globalAlpha=1;for(let k=0;k<2;k++){X.globalAlpha=k?.5:1;X.drawImage(amb,0,0);X.drawImage(poolC,0,0);}X.globalAlpha=1;X.fillStyle="#18141c";X.fillRect(0,0,LW,LH);}
  return {amb,pool:poolC,glow:glowC,mix:mixC};
}
