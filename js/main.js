import {G,boot,step,draw,catchUp} from "./game.js";
import {APP} from "./native.js";
import {ui,menus,wire,fit} from "./ui.js";
import {audio} from "./audio.js";
const $=s=>document.querySelector(s);
await Promise.all([boot($("#world"),$("#bench")),document.fonts.load('20px "Jersey 10"'),document.fonts.load('40px "Jersey 25"')]);
wire();ui.mode();fit();G.world.snap();catchUp();APP&&!G.save.adult?menus.age():menus.home();audio.play("calm");$("#boot").remove();window.G=G;
let last=performance.now(),save=0;
(function loop(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  if(!window.HOLD){step(dt);draw(dt);ui.frame(dt);if((save+=dt)>4){save=0;if(G.screen==="play"||G.screen==="grow")G.persist();}}
  requestAnimationFrame(loop);
})(last);
