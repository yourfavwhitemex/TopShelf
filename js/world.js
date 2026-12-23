// The shop and the grow room: art, clips, the camera, and everything that gets drawn.
import {createGfx,lightMaps,nightAt,sunAt,W,H,GW,GH} from "./gfx.js";
import {STRAINS,STAGES,strain} from "./rules.js";
import {fx} from "./fx.js";
const load=(n,src)=>{const i=new Image();i.src="art/"+src+".webp";A[n]=i;return i;};
export const A={};
const CORE={shop:"shop",night:"night",scale:"scale",buds:"buds",jarsOpen:"jars-open",cam:"camera",cars:"cars",sunny:"s/customers-sunny",jules:"s/customers-jules",milo:"s/customers-milo",
  down:"s/budtender_walk_down",up:"s/budtender_walk_up",left:"s/budtender_walk_left",right:"s/budtender_walk_right",scoop:"s/budtender_scoop",handoff:"s/budtender_handoff",
  door:"s/entrance_open",staff:"s/g_staff-door",neon:"s/neon_flicker",register:"s/register_ring",bag:"s/bag_fold",fizz:"s/citrus_fizz_pickup",sour:"s/sour_rings_pickup"};
const LATER={grow:"grow-room",plant:"s/budtender_plant",water:"s/budtender_water",harvest:"s/budtender_harvest",splash:"s/g_fx-watering-splash",glint:"s/g_fx-growth-glint",spark:"s/g_fx-harvest-spark"};
for(const k in CORE)load(k,CORE[k]);
for(const k in LATER)load(k,LATER[k]);
for(const s of STRAINS)load("p_"+s.id,"s/plant_"+s.id);
export const coreReady=Promise.all(Object.keys(CORE).map(k=>A[k].decode().catch(()=>{})));
const BUD={down:[105,105,105,105],up:[105,105,105,105],left:[105,105,105,105],right:[105,105,105,105],scoop:[100,100,140,100],handoff:[105,105,145,120],plant:[150,115,155,130],water:[135,150,220,130],harvest:[130,110,140,150]};
export const clipLen=n=>BUD[n].reduce((a,b)=>a+b)/1000;
const CUST={wait:[[[0,480],[192,480],[0,480]],[800,300,450]],impatient:[[[192,480],[384,480],[576,480],[384,480],[192,480]],[100,115,520,130,85]],served:[[[0,720],[192,720],[384,720],[576,720]],[115,105,160,360]],
  walk_in:[[[0,0],[192,0],[384,0],[576,0]],[110,85,110,85]],walk_out:[[[0,240],[192,240],[384,240],[576,240]],[110,85,110,85]]};
export const custLen=(who,pose)=>cust(who,pose)[1].reduce((a,b)=>a+b)/1000;
const cust=(who,pose)=>CUST[pose];
function frameAt(ms,t,loop=true){t*=1000;const sum=ms.reduce((a,b)=>a+b);if(loop)t%=sum;for(let i=0;i<ms.length;i++){if(t<ms[i])return i;t-=ms[i];}return ms.length-1;}

export const PLOTS=[[393,420],[622,420],[853,420],[375,689],[622,689],[874,689]];
export const SPOT={green:[384,556,"left"],purple:[380,650,"left"],gold:[356,760,"left"],scale:[812,632,"left"],roll:[541,632,"down"],fizz:[312,498,"up"],sour:[530,498,"up"],serve:[1166,566,"right"],door:[1147,456,"up"],
  growIn:[1337,650,"up"],growOut:[1337,706,"down"]};
export const JARXY={green:[240,470],purple:[193,580],gold:[150,690]};
export const plotSpot=i=>[PLOTS[i][0]+(i<3?0:0),i<3?566:846,"up"];
const DOORWAY=[1493,385],INSIDE=[1493,414];
export const SWING=.26;
export const walkIn=w=>(29+Math.hypot(w.floor[0]-INSIDE[0],w.floor[1]-INSIDE[1]))/330;
export function custPos(w,k){const[x,y]=w.floor,a=29,b=Math.hypot(x-INSIDE[0],y-INSIDE[1]),d=k*(a+b);if(d<=a)return[DOORWAY[0],DOORWAY[1]+d];const r=(d-a)/b;return[INSIDE[0]+(x-INSIDE[0])*r,INSIDE[1]+(y-INSIDE[1])*r];}
// walk around the scale island (or the grow benches)
export function route(room,a,b){
  if(room==="grow"){const out=[];if(Math.abs(a[1]-b[1])>90){const x=1100;out.push([x,a[1]],[x,b[1]]);}out.push(b);return out;}
  const B=[428,640,898,870],cut=(p,q)=>{const x0=B[0]+3,y0=B[1]+3,x1=B[2]-3,y1=B[3]-3;let t0=0,t1=1;const dx=q[0]-p[0],dy=q[1]-p[1];for(const[d,n,m]of[[dx,x0-p[0],x1-p[0]],[dy,y0-p[1],y1-p[1]]]){if(!d){if(n>0||m<0)return false;continue;}let u=n/d,v=m/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>=t1)return false;}return true;};
  if(!cut(a,b))return[b];
  const C=[[428,636],[898,636],[898,872],[428,872]];let best=null,bd=1e9;const D=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  for(const p of C){if(!cut(a,p)&&!cut(p,b)){const d=D(a,p)+D(p,b);if(d<bd){bd=d;best=[p,b];}}for(const q of C)if(q!==p&&!cut(a,p)&&!cut(p,q)&&!cut(q,b)){const d=D(a,p)+D(p,q)+D(q,b);if(d<bd){bd=d;best=[p,q,b];}}}
  return best||[b];
}
export const stageOf=p=>{const f=p.grown/strain(p.strain).secs;let s=0;STAGES.forEach((v,i)=>{if(f>=v)s=i;});return f<1&&s===4?3:s;};

/* ---------- view ---------- */
export function createWorld(cv){
  const force=new URLSearchParams(location.search).has("flat");
  let g;try{g=createGfx(cv,force);}catch(e){console.warn("WebGL unavailable, using canvas",e);const n=cv.cloneNode();cv.replaceWith(n);cv=n;g=createGfx(cv,true);}
  const V={x:0,y:0,w:W,h:H,s:1,cw:1,ch:1,drag:0,zoom:1,punch:0,shake:0};
  let L=null,lt=0;const sprites=[],motes=Array.from({length:34},()=>({x:560+Math.random()*640,y:380+Math.random()*340,p:Math.random()*7,s:.5+Math.random()}));
  const dot=document.createElement("canvas");dot.width=dot.height=8;{const c=dot.getContext("2d");c.fillStyle="#fff";c.fillRect(2,2,4,4);}
  const solid=document.createElement("canvas");solid.width=solid.height=2;solid.getContext("2d").fillRect(0,0,2,2);
  const cone=document.createElement("canvas");cone.width=64;cone.height=64;{const c=cone.getContext("2d"),i=c.createImageData(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const k=(x+y*2)%4<2,a=(1-y/64)*.75+.12;i.data.set([255,60,70,(k?a:a*.55)*120],(y*64+x)*4);}c.putImageData(i,0,0);}
  const api={V,get cv(){return cv;},kind:g.kind,
    resize(w,h){const d=Math.min(2,devicePixelRatio||1);V.cw=w;V.ch=h;const cw=Math.round(w*d),ch=Math.round(h*d);if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch;}V.s=Math.max(h/H,w/W);if(w/h>W/H*1.25)V.s=Math.max(w/W,h/(H*.86));},
    snap(x){V.fx=x;V.cam=null;},
    fx(name,x,y){sprites.push({name,x,y,t:0});},
    toWorld(px,py){return[V.x+px/V.s/V.zoom,V.y+py/V.s/V.zoom];},toView(x,y){return[(x-V.x)*V.s*V.zoom,(y-V.y)*V.s*V.zoom];},
    draw(st,dt){
      // camera
      const z=V.zoom=1+.05*V.punch;V.punch=Math.max(0,V.punch-dt*3);V.shake=Math.max(0,V.shake-dt*3.2);
      const vw=V.cw/V.s/z,vh=V.ch/V.s/z,want=Math.max(0,Math.min(W-vw,st.focus-vw/2+V.drag));
      if(V.cam==null)V.cam=want;V.cam+=(want-V.cam)*Math.min(1,dt*(V.drag?14:4.2));if(!V.dragging)V.drag*=Math.max(0,1-dt*3);
      V.x=V.cam+(V.shake?(Math.random()-.5)*V.shake*14:0);V.y=Math.max(0,(H-vh)*(vh<H-40?.62:.5))+(V.shake?(Math.random()-.5)*V.shake*10:0);if(V.cw/V.ch<1.2)V.y=Math.max(0,H-vh);
      V.cam=Math.max(0,Math.min(W-vw,V.cam));V.x=Math.max(0,Math.min(W-vw,V.x));V.y=Math.max(0,Math.min(H-vh,V.y));   // never look past the painting
      lt+=dt;if(!L||lt>.032){lt=0;L=lightMaps({...st.light,need2d:g.kind==="canvas"});}
      g.begin(V.x,V.y,vw,vh,L);
      if(st.room==="grow")grow(st);else shop(st);
      for(const s of sprites){s.t+=dt;const f=s.name==="spark2"||s.name==="tip"?0:Math.min(3,s.t/.1|0);g.img(A[s.name],f*128,0,128,128,s.x-64,s.y-64,128,128,{lit:0});}
      for(let i=sprites.length;i--;)if(sprites[i].t>.42)sprites.splice(i,1);
      g.img(L.glow,0,0,GW,GH,0,0,W,H,{lit:0,glow:true,live:true});
      fx.step(dt);const f=fx.render();if(f)g.img(f,0,0,418,235,0,0,W,H,{lit:0,live:true});
      if(st.fade>0)g.img(solid,0,0,2,2,V.x-20,V.y-20,vw+40,vh+40,{lit:0,alpha:st.fade,tint:[.05,.03,.07],mix:1});
      g.end();
    }
  };
  const shadow=(im,sx,sy,sw,sh,x,y,ax,ay,sun,flip)=>{
    g.img(dot,2,2,4,4,x-34,y-9,68,14,{tint:[.12,.05,.12],mix:1,alpha:.3,lit:0});
    if(sun>.05){const l=x-ax,r=l+sw,dx=-.42*ay,dy=.46*ay;   // low sun through the storefront throws a long shadow into the room
      g.img(im,sx,sy,sw,ay,0,0,0,0,{quad:[l+dx,y+dy,r+dx,y+dy,r,y,l,y],tint:[.14,.05,.13],mix:1,alpha:.36*Math.min(1,sun*1.8),lit:0,flip});}
  };
  function person(a,sun){
    const im=A[a.im];if(!im?.width)return;shadow(im,a.sx,a.sy,a.w,a.h,a.x,a.y,a.ax,a.ay,sun,a.flip);
    g.img(im,a.sx,a.sy,a.w,a.h,Math.round(a.x-a.ax),Math.round(a.y-a.ay-(a.hop||0)),a.w,a.h,{flip:a.flip,tint:a.tint,mix:a.mix||0});
  }
  function player(p,t){
    let n=p.face,f=1,flip=false;
    if(p.act){n=p.act.clip;f=frameAt(BUD[n],p.act.t,p.act.loop);if((n==="scoop"||n==="handoff")&&p.face==="left")flip=true;}
    else if(p.path.length)f=frameAt(BUD[n],t);
    return {im:n,sx:f*256,sy:0,w:256,h:256,ax:128,ay:230,x:p.x,y:p.y,flip};
  }
  function shop(st){
    const{t,light}=st,nk=nightAt(light.tod),sun=sunAt(light.tod);
    g.img(A.shop,0,0,W,H,0,0,W,H);
    if(nk>.01)g.img(A.night,0,0,W,462,0,0,W,462,{alpha:nk});
    for(const c of st.cars)g.img(A.cars,c.k*198,0,198,84,c.x-99,62,198,84,{tint:c.tint,mix:0});
    if(st.cars.length){g.img(A.shop,268,60,48,140,268,60,48,140,{alpha:1-nk});if(nk>.01)g.img(A.night,268,60,48,140,268,60,48,140,{alpha:nk});}
    g.img(A.staff,0,0,138,201,1080,222,138,201);
    if(st.doorF>0)g.img(A.door,st.doorF*112,0,112,152,1410,233,112,152,{tint:nk>.4?[.62,.62,.9]:[1,1,1]});
    g.img(A.neon,frameAt([1500,65,80,55,550],t)*289,0,289,54,290,248,289,54);
    g.img(A.cam,light.camPose*90,0,90,72,602,214,90,72);
    g.img(A.register,(st.reg>=0?frameAt([70,60,70,90,230,75,65,160],st.reg,false):0)*117,0,117,140,1232,291,117,140);
    if(st.bagT>=0)g.img(A.bag,frameAt([90,70,70,85,140],st.bagT,false)*79,0,79,81,1281,460,79,81);
    for(const p of st.pick){const s={fizz:[96,115,194,304],sour:[110,120,412,301]}[p.id];if(s)g.img(A[p.id],Math.min(4,p.t/.055|0)*s[0],0,s[0],s[1],s[2],s[3],s[0],s[1]);}
    const list=st.customers.map(c=>{const[f,ms]=cust(c.who,c.pose),k=f[frameAt(ms,c.t,c.pose!=="served"&&c.pose!=="impatient")];return{im:c.who.sheet,sx:k[0],sy:k[1],w:192,h:240,ax:96,ay:220,x:c.x,y:c.y,hop:c.hop,tint:c.flash?[1,.35,.3]:undefined,mix:c.flash||0};});
    if(st.player)list.push(player(st.player,t));
    list.sort((a,b)=>a.y-b.y);for(const a of list)person(a,sun*(a.x>1230?.6:1));
    const sf=Math.min(10,Math.round(st.pan/6));g.img(A.scale,sf*208,0,96,158,564,549,96,158);g.img(A.scale,96,0,112,158,660,549,112,158);
    if(st.pan)for(let i=0;i<Math.min(16,Math.ceil(st.pan/3));i++)g.img(A.buds,(i%4)*30,st.panI*30,30,30,668+(i*37%62),637-(i/6|0)*6-(i%3)*2,16,16);
    if(st.light.cam>0)g.img(cone,0,0,64,64,0,0,0,0,{quad:[668,262,682,262,860,700,560,700],lit:0,glow:true,alpha:st.light.cam*.8});
    if(sun>.1)for(const m of motes){const y=380+((m.y-380+t*7*m.s)%340),x=m.x+Math.sin(t*.5+m.p)*22-(y-380)*.55;g.img(dot,2,2,4,4,x,y,4,4,{lit:0,glow:true,tint:[1,.8,.5],mix:1,alpha:sun*(.35+.35*Math.sin(t*1.3+m.p))});}
  }
  function grow(st){
    const{t}=st;g.img(A.grow,0,0,A.grow.width,H,0,0,W,H);
    const pl=i=>{const p=st.plots[i];if(!p)return;const[x,y]=PLOTS[i],im=A["p_"+p.strain],sw=1+Math.sin(t*1.7+i)*.006;g.img(im,stageOf(p)*192,0,192,192,0,0,0,0,{quad:[x-96*sw+Math.sin(t*1.2+i)*3,y-180,x+96*sw+Math.sin(t*1.2+i)*3,y-180,x+96,y+12,x-96,y+12]});};
    [0,1,2,3,4,5].filter(i=>PLOTS[i][1]<st.player.y).forEach(pl);person(player(st.player,t),0);[0,1,2,3,4,5].filter(i=>PLOTS[i][1]>=st.player.y).forEach(pl);
  }
  return api;
}
