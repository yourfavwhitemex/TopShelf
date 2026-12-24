// The scale, up close. One bud is a tenth of a gram: hold to pour, buds fall and pile up, the dial follows what has landed.
import {audio} from "./audio.js";
import {HEAVY,strain} from "./rules.js";
const R=5,K=["#1f1122","#2f7f69","#46b08d","#7fd6b0","#c9c2cf","#efeaf1","#8e8799","#ffebce","#d83a4c"];
export function createBench(cv,art){
  const c=cv.getContext("2d");let W=260,H=130,b=null,wall=null;
  const tray=()=>({x0:W*.47,x1:W-10,y:H-15});
  const api={
    get on(){return !!b;},get state(){return b;},
    size(){const r=cv.getBoundingClientRect();if(!r.width)return;const w0=W,h0=H;W=Math.round(r.width/1.5);H=Math.round(r.height/1.5);if(b&&(W!==w0||H!==h0))for(const n of b.buds){n.x*=W/w0;n.y+=H-h0;n.z=0;}cv.width=W;cv.height=H;wall=null;},
    open(o){b={...o,buds:[],air:0,weight:0,pour:0,rate:0,tilt:0,t:0,emit:0,shake:0,flash:0,needle:0};api.size();},
    close(){b=null;},
    get target(){return b?b.item.w:0;},
    zone(){if(!b)return"";const d=b.weight-b.item.w;if(d===0)return"exact";if(Math.abs(d)<=b.tol)return"ok";if(d>0&&d<=b.tol+HEAVY)return"heavy";return d<0?"low":"over";},
    hold(v){if(b&&!b.locked){if(v&&!b.pour)b.rate=7.5;b.pour=v?1:0;}},
    drop(){ // one bud leaves the jar
      if(!b||b.weight+b.air>=Math.min(b.item.w+b.tol+HEAVY+12,b.max))return false;
      const m=mouth();b.air++;b.buds.push({x:m.x+(Math.random()-.5)*7,y:m.y,vx:18+Math.random()*26,vy:150+Math.random()*30,v:Math.random()*4|0,r:Math.random()*6.3,vr:(Math.random()-.5)*8,land:false,z:0});return true;
    },
    pick(){ // take one back out
      if(!b||!b.weight)return;let i=-1,y=1e9;b.buds.forEach((n,k)=>{if(n.land&&!n.out&&n.y<y){y=n.y;i=k;}});if(i<0)return;
      const n=b.buds[i];n.out=true;n.vx=-70;n.vy=-190;b.weight--;audio.sfx("chip2",{vol:.5,rate:1.3});b.needleKick=-1;
    },
    set(w){while(b.weight<w){b.weight++;const T=tray();b.buds.push({x:T.x0+15+Math.random()*(T.x1-T.x0-30),y:T.y-20-Math.random()*40,vx:0,vy:0,v:Math.random()*4|0,r:0,vr:0,land:true,z:0});}},
    seal(){if(b){b.locked=true;b.pour=0;b.lid=0;}},
    step(dt){
      if(!b)return;b.t+=dt;b.shake=Math.max(0,b.shake-dt*4);b.flash=Math.max(0,b.flash-dt*3);
      b.tilt+=((b.pour&&!b.locked?1:0)-b.tilt)*Math.min(1,dt*(b.pour?16:11));
      if(b.locked){b.lid=Math.min(1,b.lid+dt*5);b.lockT=(b.lockT||0)+dt;}
      if(b.pour&&!b.locked&&b.tilt>.5){b.rate=Math.min(16.5,b.rate+dt*6);b.emit+=dt*b.rate;while(b.emit>=1){b.emit--;if(!api.drop()){b.emit=0;break;}}}
      const T=tray(),h=Math.min(dt,.033)/2;
      for(let s=0;s<2;s++){
        for(const n of b.buds){if(n.z>.5&&!n.out)continue;n.vy+=1100*h;n.x+=n.vx*h;n.y+=n.vy*h;n.r+=n.vr*h;}
        for(const n of b.buds){if(n.out)continue;
          if(n.x<T.x0+R+3){n.x=T.x0+R+3;n.vx*=-.2;}if(n.x>T.x1-R-3){n.x=T.x1-R-3;n.vx*=-.2;}
          if(n.y>T.y-R){n.y=T.y-R;land(n);n.vy*=-.18;n.vx*=.6;n.vr*=.5;}}
        for(let i=0;i<b.buds.length;i++)for(let j=i+1;j<b.buds.length;j++){
          const p=b.buds[i],q=b.buds[j];if(p.out||q.out)continue;const dx=q.x-p.x,dy=q.y-p.y,d=dx*dx+dy*dy;if(d>=4*R*R||d<.001)continue;
          const l=Math.sqrt(d),o=(2*R-l)*.5,nx=dx/l,ny=dy/l;p.x-=nx*o;p.y-=ny*o;q.x+=nx*o;q.y+=ny*o;
          const v=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny;if(v<0){const k=v*.55;p.vx+=nx*k;p.vy+=ny*k;q.vx-=nx*k;q.vy-=ny*k;if(v<-60)p.z=q.z=0;}
          if(p.land)land(q);if(q.land)land(p);p.vx*=.97;q.vx*=.97;}
        for(const n of b.buds)if(n.land&&!n.out){n.z=Math.abs(n.vx)+Math.abs(n.vy)<16?n.z+h:Math.max(0,n.z-h*2);}
      }
      b.buds=b.buds.filter(n=>!n.out||n.y<H+20);
      b.needle+=(b.weight-b.needle)*Math.min(1,dt*18);
      const z=api.zone();if(z!==b.lastZone){if(z==="exact"){audio.tone(1568,{vol:.05,dur:.18});b.flash=1;}else if(z==="ok"&&b.lastZone==="low")audio.tone(1046,{vol:.045,dur:.1});else if(z==="heavy")audio.tone(330,{type:"sawtooth",vol:.04,dur:.16});else if(z==="over"&&b.weight)audio.tone(160,{type:"sawtooth",vol:.05,dur:.2});b.lastZone=z;}
    },
    draw(){
      if(!b)return;c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
      c.drawImage(wall||(wall=paintWall()),0,0);
      if(b.shake)c.translate(Math.round((Math.random()-.5)*b.shake*5),Math.round((Math.random()-.5)*b.shake*4));
      const T=tray();c.fillStyle="#1f112244";c.fillRect(W*.06|0,H-7,W*.92|0,5);dial();
      // scale arm and tray
      rect(T.x0+18,T.y+3,T.x1-T.x0-36,8,K[1]);rect(W*(W>400?.29:.2),H-14,T.x1-W*(W>400?.29:.2)-24,9,K[2]);c.fillStyle=K[3];c.fillRect(W*(W>400?.29:.2)+1,H-13,T.x1-W*(W>400?.29:.2)-26,2);
      c.fillStyle="#a79fb3";c.fillRect(T.x0+3,T.y-13,T.x1-T.x0-6,15);c.fillStyle="#8e8799";c.fillRect(T.x0+3,T.y-13,T.x1-T.x0-6,4);c.fillStyle="#c4bdd0";for(let x=T.x0+12;x<T.x1-14;x+=22)c.fillRect(x,T.y-6,9,1);
      for(const n of b.buds)if(!n.out)bud(n);
      c.fillStyle=K[0];c.fillRect(T.x0-1,T.y-15,5,18);c.fillRect(T.x1-4,T.y-15,5,18);c.fillRect(T.x0-1,T.y,T.x1-T.x0+2,5);
      c.fillStyle=K[5];c.fillRect(T.x0,T.y-14,3,15);c.fillRect(T.x1-3,T.y-14,3,15);c.fillStyle=K[4];c.fillRect(T.x0,T.y+1,T.x1-T.x0,3);c.fillStyle="#fff";c.fillRect(T.x0,T.y+1,T.x1-T.x0,1);c.fillRect(T.x0+10,T.y+2,18,1);c.fillStyle="#fff";c.fillRect(T.x0,T.y-14,1,14);c.fillRect(T.x1-3,T.y-14,1,14);
      if(b.pour&&!b.locked){const q=mouth();c.fillStyle=strain(b.item.id).color;for(let i=0;i<9;i++){const p=(b.t*1.7+i*.137)%1;c.globalAlpha=(1-p)*.8;c.fillRect(q.x+6+Math.sin(i*5.1)*16*p+p*18|0,q.y+p*(T.y-q.y)|0,i%3?1:2,i%3?1:2);}c.globalAlpha=1;}
      if(api.zone()==="exact")for(let i=0;i<7;i++){const p=(b.t*1.3+i*.31)%1,x=T.x0+10+(i*47%(T.x1-T.x0-20)),y=T.y-14-p*30,s=p<.5?p*8:(1-p)*8;c.fillStyle=i%2?"#fff":"#ffe066";c.fillRect(Math.round(x-s),Math.round(y),Math.round(s*2)+1,1);c.fillRect(Math.round(x),Math.round(y-s),1,Math.round(s*2)+1);}
      for(const n of b.buds)if(n.out)bud(n);
      jar();
      if(b.locked){const T=tray(),y=T.y-64+Math.min(1,b.lid)*0;c.globalAlpha=b.lid;c.fillStyle="#fff";c.fillRect(T.x0,T.y-50,T.x1-T.x0,48);c.globalAlpha=1;}
    }
  };
  function land(n){if(n.land)return;n.land=true;b.air--;b.weight++;audio.sfx("chip"+(1+Math.random()*3|0),{vol:.42,rate:.85+b.weight/b.item.w*.55});}
  function paintWall(){ // glazed wall, a warm pool of light behind the scale, butcher-block counter: painted once per size
    const v=document.createElement("canvas");v.width=W;v.height=H;const g=v.getContext("2d"),R=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x|0,y|0,w|0,h|0);},cx=W*.5,cy=H*.5;
    R(0,0,W,H,"#2f1d3c");for(let y=-4,j=0;y<H;y+=16,j++)for(let x=-(j%2)*13;x<W;x+=26){const d=Math.hypot((x+13-cx)/W*1.5,(y+8-cy)/H*1.05),l=d<.34?0:d<.52?1:d<.72?2:3,p=[["#a8568c","#c873a8","#85406f"],["#7f4580","#9c5b9c","#683668"],["#573366","#6e447e","#472853"],["#452a55","#573869","#382145"]][l];R(x+1,y+1,24,14,p[0]);R(x+1,y+1,24,1,p[1]);R(x+1,y+1,1,14,p[1]);R(x+2,y+14,23,1,p[2]);R(x+24,y+2,1,13,p[2]);}
    for(let y=0;y<H-17;y++)for(let x=y%2;x<W;x+=2){const d=Math.hypot((x-cx)/W*1.5,(y-cy)/H*1.05);if(d>.86)R(x,y,1,1,"#241430");}
    R(0,H-18,W,18,K[0]);R(0,H-17,W,17,"#c47a44");R(0,H-17,W,2,"#ffd9a0");R(0,H-15,W,3,"#e09a5c");for(let x=-6,i=0;x<W;x+=34+i%3*7,i++){R(x,H-12,1,12,"#8a4a30");R(x+6,H-9,18,1,"#a8623a");R(x+12,H-5,15,1,"#a8623a");R(x+3,H-7,9,1,"#d98f55");}
    return v;
  }
  const mouth=()=>({x:W*.62,y:H*.38});
  function rect(x,y,w,h,f){c.fillStyle=K[0];c.fillRect(x-1|0,y-1|0,w+2,h+2);c.fillStyle=f;c.fillRect(x|0,y|0,w,h);}
  function bud(n){const s=strain(b.item.id).i;c.save();c.translate(Math.round(n.x),Math.round(n.y));c.rotate(Math.round(n.r/.785)*.785);c.drawImage(art.buds,n.v*30,s*30,30,30,-7,-7,14,14);c.restore();}
  function jar(){
    const s=strain(b.item.id).i,k=b.tilt,m=mouth(),w=Math.min(58,H*.46),h=w*1.03;c.save();c.imageSmoothingEnabled=true;
    c.translate(m.x-(1-k)*4,m.y-6-(1-k)*4+(b.pour?Math.sin(b.t*40)*.8:0));c.rotate(.25+k*1.75);c.drawImage(art.jarsOpen,s*116+8,35,100,85,-w/2,0,w,w*.85);c.restore();c.imageSmoothingEnabled=false;
  }
  function dial(){
    const r=Math.min(W*.205,H*.5),x=W*(W>400?.31:.225),y=H*.67,max=b.item.w+b.tol+HEAVY+6,a=v=>(-1.18+2.36*Math.min(1,Math.max(0,v/max)))-Math.PI/2;
    
    c.save();c.beginPath();c.rect(0,0,W,Math.round(y+r*.2)+1);c.clip();disc(x,y,r+7,K[0]);disc(x,y,r+6,K[2]);disc(x-1,y-2,r+3,K[3]);disc(x,y,r+2,K[0]);disc(x,y,r+1,K[7]);disc(x,y,r*.55,"#fff8e8");
    const arc=(v0,v1,f,r0=r*.62,r1=r*.96)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r1,a(v0),a(v1));c.arc(x,y,r0,a(v1),a(v0),true);c.fill();};
    const t=b.item.w;arc(0,max,"#e3c9a6");arc(t-b.tol-.45,t+b.tol+.45,"#4fa75c");arc(t+b.tol+.45,t+b.tol+HEAVY+.45,"#f08a2c");arc(t+b.tol+HEAVY+.45,max,"#b3303f");arc(t-.35,t+.35,"#ffe066",r*.56,r*1.0);
    c.fillStyle="#5a3a4e";for(let v=0;v<=max;v+=5){const q=a(v),l=v%10?.86:.76;for(let i=l;i<.98;i+=.06)c.fillRect(Math.round(x+Math.cos(q)*r*i),Math.round(y+Math.sin(q)*r*i),1,1);}
    const z=api.zone(),pul=.5+.5*Math.sin(b.t*9);if(z==="ok"||z==="exact"||z==="heavy"){c.globalAlpha=.35+pul*.4;z==="heavy"?arc(t+b.tol+.45,t+b.tol+HEAVY+.45,"#ffd27a"):arc(t-b.tol-.45,t+b.tol+.45,"#c8ffb0");c.globalAlpha=1;}
    c.globalAlpha=.22;const n0=a(b.needle);c.fillStyle=K[0];for(let i=0;i<r*.9;i+=.7)c.fillRect(Math.round(x+2+Math.cos(n0)*i),Math.round(y+3+Math.sin(n0)*i),2,2);c.globalAlpha=1;
    const q=a(b.needle);c.fillStyle=K[8];for(let i=0;i<r*.9;i+=.7)c.fillRect(Math.round(x+Math.cos(q)*i),Math.round(y+Math.sin(q)*i),i<r*.35?3:2,i<r*.35?3:2);
    disc(x,y,5,K[0]);disc(x,y,3,K[8]);c.fillStyle="#ffb0b8";c.fillRect(Math.round(x)-1,Math.round(y)-2,2,1);
    c.restore();
    // the housing hides the lower half of the face, like the scale in the shop
    const by=Math.round(y+r*.2),bw=Math.round(r+6);for(let i=0;by+i<H-14;i++){const q=Math.round(bw-i*.7);c.fillStyle=K[0];c.fillRect(x-q-1|0,by+i,q*2+3,1);c.fillStyle=i<2?K[3]:K[2];c.fillRect(x-q+1|0,by+i,q*2-1,1);if(i>1){c.fillStyle=K[3];c.fillRect(x-q+1|0,by+i,3,1);c.fillStyle="#2f8a6e";c.fillRect(x+q-7|0,by+i,7,1);}}
    c.fillStyle=K[1];for(let i=0;i<4;i++)c.fillRect(x-r*.34|0,by+8+i*4,r*.68|0,2);
    if(b.flash){c.globalAlpha=b.flash*.6;disc(x,y,r+1,"#ffe066");c.globalAlpha=1;}
  }
  function disc(x,y,r,f){c.fillStyle=f;x=Math.round(x);y=Math.round(y);for(let j=-Math.floor(r);j<=r;j++){const w=Math.floor(Math.sqrt(r*r-j*j));c.fillRect(x-w,y+j,w*2+1,1);}}
  return api;
}
