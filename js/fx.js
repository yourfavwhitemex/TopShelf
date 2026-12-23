// pixelfx (github.com/patch-gg/pixelfx, MIT), simulated on a 418 x 235 frame and laid over the shop.
import {createFrame,clearFrame,createFx,composite} from "../vendor/pixelfx/src/core/index.js";
import * as confetti from "../vendor/pixelfx/src/fx/ui/confetti.js";
import * as exclaim from "../vendor/pixelfx/src/fx/ui/exclamation.js";
import * as coins from "../vendor/pixelfx/src/fx/spawn/coin-drop.js";
import * as poof from "../vendor/pixelfx/src/fx/spawn/poof.js";
import * as sunburst from "../vendor/pixelfx/src/fx/holy/sunburst.js";
const M={confetti,exclaim,coins,poof,sunburst},W=418,H=235,frame=createFrame(W,H),cv=document.createElement("canvas");cv.width=W;cv.height=H;
const c=cv.getContext("2d"),im=c.createImageData(W,H),live=[];
export const PAL={MINT:["#0c2216","#14402a","#1f6b3e","#2f9a55","#56c46f","#93e39a","#d3f8cf","#ffffff"],GOLD:["#2a1405","#5c3008","#9a5a0e","#d48e18","#f5b92c","#ffde5e","#fff4bc","#ffffff"],RED:["#2a0710","#5e0f16","#a3191c","#e0401c","#ff7b22","#ffb93b","#ffe68a","#ffffff"]};
export const fx={
  pop(n,x,y,o={}){live.push({f:createFx(M[n],{seed:Math.random()*1e6|0,...o,x:Math.round(x/4),y:Math.round(y/4)}),life:o.life??1e9,age:0,delay:o.delay??0});},
  clear(){live.length=0;},
  step(dt){for(const e of live){if(e.delay>0){e.delay-=dt;continue;}e.f.update(dt);e.age+=dt;if(e.age>e.life)e.f.stop();}for(let i=live.length;i--;)if(live[i].f.done())live.splice(i,1);},
  render(){const on=live.filter(e=>e.delay<=0);if(!on.length)return null;clearFrame(frame);for(const e of on)e.f.draw(frame);composite(frame,im.data,null);c.putImageData(im,0,0);return cv;}
};
