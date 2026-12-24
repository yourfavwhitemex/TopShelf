// TOP SHELF: the shift. Tap ahead and the budtender works through the list; the scale is yours to pour.
import {SHIFTS,STRAINS,PACKS,REGULARS,UPGRADES,HEAVY,YIELD,strain,pack,makeTicket,itemName,g1} from "./rules.js";
import {createWorld,A,coreReady,SPOT,JARXY,PLOTS,plotSpot,route,walkIn,custPos,custLen,clipLen,stageOf,SWING} from "./world.js";
import {createBench} from "./bench.js";
import {audio} from "./audio.js";
import {fx,PAL} from "./fx.js";
import {ui} from "./ui.js";
import {buzz,vault} from "./native.js";
const KEY="top-shelf-v1",OLD="eighth-street-96-v1"   /* saves from before the rename */,rnd=Math.random,pickOf=l=>l[rnd()*l.length|0];
const EMPTY=()=>({open:0,bank:0,bests:{},upgrades:{},learned:false,seen:{},plots:Array(6).fill(null),stash:{},after:0,campaign:false});
await vault.back(KEY);
function load(){try{const f=JSON.parse(localStorage.getItem(KEY)||localStorage.getItem(OLD)||"null")||{};const p={...EMPTY(),...f};if(!Array.isArray(p.plots)||p.plots.length!==6)p.plots=Array(6).fill(null);if(p.bests[5]?.medal)p.campaign=true;return p;}catch{return EMPTY();}}
const has=k=>!!G.save.upgrades[k];
export const G={
  save:load(),screen:"home",room:"shop",level:0,t:0,real:0,elapsed:0,next:0,n:0,orders:[null,null,null],leaving:[],sel:0,tasks:[],cur:null,wait:null,task:null,
  player:{x:934,y:612,face:"down",path:[],act:null},stock:{},heat:0,camT:4,camS:"away",stats:null,fade:0,doors:[],reg:-1,bagT:-1,pick:[],cars:[],nextCar:6,lamp:{reg:0,scale:0},tutorial:false,plot:0,seed:"lime",hits:0,lives:3,
  persist(){G.save.at=Date.now();const v=JSON.stringify(G.save);try{localStorage.setItem(KEY,v);}catch{}vault.put(KEY,v);},
  reset(){G.save=EMPTY();G.persist();},
  shift(){return SHIFTS[G.level];},tol(){return has("scale")?2:1;},
  ready(){return G.save.plots.filter(p=>p&&p.grown>=strain(p.strain).secs).length;},
  dry(){return G.save.plots.filter(p=>p&&p.moist<=0&&p.grown<strain(p.strain).secs).length;},
  onHold(){return G.room==="grow"&&G.screen==="play";}
};
let world,bench;
const say=(x,y,text,o)=>ui.word(x,y,text,o);

/* ---------- walking and doing ---------- */
const P=G.player;
const walk=s=>{P.path=route(G.room,[P.x,P.y],[s[0],s[1]]);return()=>{if(P.path.length)return false;P.face=s[2];return true;};};
const act=(clip,secs)=>{P.act={clip,t:0,dur:secs||clipLen(clip),loop:!!secs};return()=>!P.act;};
const rest=s=>{let k=s;return dt=>(k-=dt)<=0;};
function stepPlayer(dt){
  if(P.act){P.act.t+=dt;if(P.act.t>=P.act.dur)P.act=null;}
  let d=dt*(has("shoes")?800:625);
  while(d>0&&P.path.length){const[x,y]=P.path[0],dx=x-P.x,dy=y-P.y,l=Math.hypot(dx,dy);
    if(l<=d){P.x=x;P.y=y;P.path.shift();d-=l;}else{P.face=Math.abs(dx)>=Math.abs(dy)*.8?(dx<0?"left":"right"):(dy<0?"up":"down");P.x+=dx/l*d;P.y+=dy/l*d;d=0;}}
  if(P.path.length){P.foot=(P.foot||0)+dt;if(P.foot>.21){P.foot=0;audio.sfx("step",{vol:.13,rate:.9+rnd()*.3});}}
}
function runTasks(dt){
  if(G.wait){if(!G.wait(dt))return;G.wait=null;}
  if(!G.cur){if(!G.tasks.length)return;G.task=G.tasks[0];G.cur=JOB[G.task.type](G.task);ui.dirty();}
  const r=G.cur.next();
  if(r.done){G.cur=null;if(G.tasks[0]===G.task)G.tasks.shift();G.task=null;ui.dirty();}else G.wait=r.value;
}
const alive=o=>o&&o.alive&&!o.gone;
const JOB={
  *flower(j){
    const s=strain(j.item.id);yield walk(SPOT[s.jar]);if(!alive(j.o))return;
    audio.sfx("release",{vol:.7,rate:1.1});yield act("scoop",.32);yield walk(SPOT.scale);if(!alive(j.o))return;
    G.sel=j.o.id;openBench(j);yield()=>!bench.on;
  },
  *pack(j){
    yield walk(SPOT[j.item.id]);if(!alive(j.o))return;
    G.pick.push({id:j.item.id,t:0});audio.sfx("paper",{vol:.7,rate:1.2});yield rest(.24);if(!alive(j.o))return;
    j.item.state=2;audio.sfx("stamp",{vol:.55});landed(j.o);
  },
  *serve(j){
    const o=j.o;yield walk(SPOT.serve);if(!alive(o))return;
    yield()=>o.phase!=="in"||!alive(o);if(!alive(o))return;
    o.serving=true;G.reg=0;G.bagT=0;audio.sfx("key1",{vol:.8});audio.sfx("key2",{vol:.8,delay:.09});audio.sfx("bag",{vol:.8,delay:.16});
    act("handoff");yield rest(.22);serveNow(o);yield rest(.2);
  },
  *door(){yield walk(SPOT.door);yield*fadeTo("grow");},
  *exit(){yield walk(SPOT.growOut);if(G.screen==="grow"){ui.home();return;}yield*fadeTo("shop");},
  *plant(j){yield walk(plotSpot(j.i));if(G.save.plots[j.i])return;yield act("plant");G.save.plots[j.i]={strain:j.s,grown:0,moist:0};audio.sfx("place",{vol:.6});G.persist();ui.dirty();},
  *water(j){yield walk(plotSpot(j.i));const p=G.save.plots[j.i];if(!p||p.grown>=strain(p.strain).secs)return;act("water");yield rest(.27);world.fx("splash",PLOTS[j.i][0],PLOTS[j.i][1]-46);audio.splash();p.moist=strain(p.strain).secs*.55;G.persist();ui.dirty();yield()=>!P.act;},
  *harvest(j){
    yield walk(plotSpot(j.i));const p=G.save.plots[j.i];if(!p||p.grown<strain(p.strain).secs)return;act("harvest");yield rest(.25);
    const y=has("pots")?120:YIELD,[x,py]=PLOTS[j.i];world.fx("spark",x,py-90);audio.sfx("grow",{vol:.6});
    if(G.screen==="play"&&p.strain in G.stock)G.stock[p.strain]+=y;G.save.stash[p.strain]=Math.min(STASH,(G.save.stash[p.strain]||0)+y);
    G.save.plots[j.i]=null;say(x,py-170,"+"+g1(y)+"g",{color:strain(p.strain).color});if(G.stats)G.stats.harvest++;G.persist();ui.dirty();yield()=>!P.act;
  }
};
function*fadeTo(room){
  audio.sfx("lid",{vol:.6,rate:.7});yield dt=>(G.fade=Math.min(1,G.fade+dt*6))>=1;
  ui.hush();G.room=room;const s=room==="grow"?SPOT.growIn:SPOT.door;P.x=s[0];P.y=s[1];P.path=[];P.face=room==="grow"?"up":"down";world.snap();
  if(room==="grow")pickSeed();ui.mode();audio.mix(0,false,true);yield dt=>(G.fade=Math.max(0,G.fade-dt*6))<=0;
}
const STASH=240;   // most house-grown a jar can hold, tenths of a gram
function clearTasks(f){const keep=[];for(const j of G.tasks){if(j===G.task||!f(j)){keep.push(j);continue;}if(j.item&&j.item.state===1)j.item.state=0;if(j.o&&j.type==="serve")j.o.called=false;}G.tasks=keep;ui.dirty();}
function add(j){if(G.tasks.length>=6){audio.sfx("noentry",{vol:.4});ui.toast("One thing at a time. Six in the queue is plenty.");return false;}G.tasks.push(j);audio.sfx("click",{vol:.5,rate:1+G.tasks.length*.06});ui.dirty();return true;}

/* ---------- orders ---------- */
const orders=()=>G.orders.filter(Boolean);
const byId=id=>orders().find(o=>o.id===id);
function landed(o){if(o.items.every(i=>i.state===2)&&!o.full){o.full=true;audio.sfx("point",{vol:.45});ui.dirty();}else ui.dirty();}
const free=id=>(G.stock[id]||0)-orders().reduce((n,o)=>n+o.items.reduce((m,i)=>m+(i.kind==="flower"&&i.id===id&&i.state<2?i.w:0),0),0);   // what is left after open tickets
// a jar ran short under somebody's ticket: they settle for something else, and they are not thrilled
function shortfall(id){
  for(const o of orders())for(const i of o.items)if(i.kind==="flower"&&i.id===id&&i.state<2&&G.stock[id]<i.w-G.tol()){
    clearTasks(j=>j.item===i);if(i.state===1&&G.task?.item===i)continue;
    const p=PACKS.find(p=>!o.items.some(k=>k.id===p.id));if(p)Object.assign(i,{kind:"pack",id:p.id,state:0});else o.items=o.items.filter(k=>k!==i);
    o.short=(o.short||0)+1;o.patience=Math.max(4,o.patience-3);o.flash=.8;ui.bubble(o,p?"Out? Fine. "+pack(p.id).name+".":"Out? Seriously?",true);if(o.items.length)landed(o);
  }
}
function restock(items){
  return items.map(i=>{if(i.kind!=="flower"||free(i.id)>=i.w)return i;
    const alt=STRAINS.slice(0,G.shift().strains).filter(s=>free(s.id)>=i.w+5&&!items.some(k=>k.id===s.id)).sort((a,b)=>free(b.id)-free(a.id))[0];if(alt)return{...i,id:alt.id};
    const p=PACKS.find(p=>!items.some(k=>k.id===p.id));return p?{kind:"pack",id:p.id}:null;}).filter(Boolean);
}
function spawn(){
  const free=[0,1,2].filter(s=>!G.orders[s]&&!G.leaving.some(c=>c.slot===s&&c.phase!=="out"));if(!free.length)return false;
  const slot=G.n<3&&free.includes(G.n)?G.n:pickOf(free),who=REGULARS[slot],S=G.shift();
  const max=Math.max(17,S.patience+who.patience+(has("counter")?5:0)-(S.endless?Math.min(14,G.n*.26):0));
  let items=restock(makeTicket(G.level,G.n));if(!items.length)items=[{kind:"pack",id:"roll"}];
  const o={id:++G.n,slot,who,items:items.map(i=>({...i,state:0})),max,patience:max,alive:true,phase:"in",t:0,x:1493,y:385,exact:0,bonus:0,pose:"walk_in",hop:0};
  G.orders[slot]=o;G.doors.push(G.t);audio.doorbell();if(!byId(G.sel))G.sel=o.id;ui.dirty();return true;
}
function stepCustomers(dt,frozen){
  for(const o of [...orders(),...G.leaving]){
    o.t+=dt;o.hop=0;o.flash=Math.max(0,(o.flash||0)-dt*2);
    if(o.phase==="in"){const k=(o.t-SWING)/walkIn(o.who);if(k>=1){o.phase="wait";o.t=0;o.pose="wait";ui.bubble(o,pickOf(o.who.hi));audio.talk(o.who.voice);}else[o.x,o.y]=custPos(o.who,Math.max(0,k));}
    else if(o.phase==="wait"){[o.x,o.y]=o.who.floor;
      if(o.mad){o.madT=(o.madT||0)+dt;const c=o.madT%2.2;o.pose=c<.95?"impatient":"wait";o.t=c<.95?c:o.t;}}
    else if(o.phase==="react"){if(o.pose==="served")o.hop=Math.abs(Math.sin(o.t*13))*9*Math.max(0,1-o.t*1.4);if(o.t>custLen(o.who,o.pose)+(o.pose==="served"?.25:0)){o.phase="out";o.t=0;o.pose="walk_out";G.doors.push(G.t+walkIn(o.who)-.2);}}
    else if(o.phase==="out"){const k=1-o.t/walkIn(o.who);if(k<=0)o.dead=true;else[o.x,o.y]=custPos(o.who,k);}
    if(o.alive&&!frozen&&!o.serving){
      if(o.phase==="wait"||o.t>1)o.patience-=dt*(o.called?.35:1);const k=o.patience/o.max;
      if(k<.28&&!o.mad){o.mad=true;o.flash=.8;fx.pop("exclaim",o.who.floor[0],o.who.floor[1]-90);ui.bubble(o,pickOf(o.who.mad),true);audio.tone(300,{type:"sawtooth",vol:.05,dur:.18});}
      if(o.patience<=0)walkOut(o);
    }
  }
  G.leaving=G.leaving.filter(o=>!o.dead);
}
function leave(o,pose){o.alive=false;o.gone=true;o.phase="react";o.pose=pose;o.t=0;[o.x,o.y]=o.who.floor;G.orders[o.slot]=null;G.leaving.push(o);clearTasks(j=>j.o===o);if(G.sel===o.id)G.sel=mostUrgent()?.id||0;}
const mostUrgent=()=>orders().sort((a,b)=>a.patience-b.patience)[0];
function walkOut(o){
  if(bench.on&&bench.state.j.o===o){bench.close();ui.bench(false);ui.toast(o.who.name+" left. Buds went back in the jar.");}
  buzz.go("bad");leave(o,"impatient");G.stats.lost++;G.stats.streak=0;audio.sfx("fail",{vol:.6});world.V.shake=.5;ui.bubble(o,pickOf(o.who.gone),true);ui.band(o.who.name+" walked out","bad");
  if(G.shift().endless&&G.stats.lost>=3)finish();
}
function serveNow(o){
  const s=G.stats,k=Math.max(0,o.patience/o.max);s.served++;s.streak++;s.best=Math.max(s.best,s.streak);
  const speed=Math.round(5*k),run=s.streak%3===0?4:0,jules=o.who.name==="Jules"&&o.exact?3*o.exact:0,milo=o.who.name==="Milo"?Math.ceil(o.bonus*.5):0;
  const size=2+o.items.length+o.items.filter(i=>i.kind==="flower").length,tip=Math.max(1,size+speed+o.exact+o.bonus+run+jules+milo+(has("boombox")?1:0)-2*(o.short||0));s.tips+=tip;
  buzz.go("good");leave(o,"served");G.lamp.reg=1;world.V.punch=1;
  audio.sfx("receipt",{vol:.7});audio.sfx("bigpoint",{vol:.45,delay:.05});audio.sfx("chips",{vol:.8,delay:.12});
  say(1300,400,"+$"+tip,{color:"#a7e5a2",big:1});if(jules||milo)setTimeout(()=>say(1300,330,jules?"Dead on!":"Generous!",{color:"#ffd84f"}),160);fx.pop("coins",1310,560);
  if(run){ui.band(s.streak+" in a row","warn","+$4 bonus");audio.sfx("power",{vol:.4,delay:.3});}
  ui.bubble(o,pickOf(o.who.bye));audio.talk(o.who.voice);ui.tips();ui.coins(1300,480);
  if(G.tutorial){G.tutorial=false;G.save.learned=true;G.persist();ui.band("Clock's running","good",G.shift().goal+" orders before closing");}
}

/* ---------- the scale ---------- */
function openBench(j){
  G.lamp.scale=.4;bench.open({j,item:j.item,tol:G.tol(),max:Math.floor(G.stock[j.item.id]||0)});ui.bench(true);audio.sfx("lid",{vol:.6,rate:1.2});P.face="left";
}
function closeBench(putBack){if(!bench.on)return;const j=bench.state.j;if(putBack&&j.item.state===1)j.item.state=0;bench.close();ui.bench(false);ui.dirty();}
export function seal(){
  const b=bench.state;if(!b||b.locked||b.air>0||!b.weight){if(b&&!b.locked&&!b.weight)ui.nope("Hold the jar to pour first.");return;}
  const z=bench.zone(),{j}=b,o=j.o,w=b.weight;
  if(z==="low")return ui.nope("A little more. The ticket says "+g1(j.item.w)+" g.");
  if(z==="over")return ui.nope("Way too heavy. Take some out.");
  bench.seal();buzz.go(z==="exact"?"good":"seal");G.stock[j.item.id]-=w;j.item.state=2;G.lamp.scale=1;audio.sfx("lid",{vol:.9});audio.sfx("stamp",{vol:.7,delay:.08});
  if(z==="exact"){o.exact++;G.stats.exact++;audio.sfx("clang",{vol:.4,rate:1.15});fx.pop("sunburst",690,600,{life:.4});ui.stamp("Exact!","gold");world.V.punch=1;}
  else if(z==="heavy")heavy(o,w-j.item.w-b.tol);
  else ui.stamp("Sealed","mint");
  const left=G.stock[j.item.id],s=strain(j.item.id);if(left<10)ui.band(s.name+" sold out","warn","Grow more out back");
  else if(left<35&&!G.low[s.id]){G.low[s.id]=1;ui.toast(s.name+" is down to "+g1(left)+" g."+(G.save.seen.low?"":" Grow more between shifts, or slip out the staff door."),G.save.seen.low?2.6:6);G.save.seen.low=1;}
  landed(o);shortfall(s.id);
}
function heavy(o,over){
  G.stats.heavy++;const seen=G.camS==="watch"&&!G.tutorial;G.heat=Math.min(100,G.heat+12+over*3);
  if(seen){buzz.go("bad");const f=Math.min(10,G.stats.tips);G.stats.tips-=f;G.stats.caught++;G.stats.streak=0;G.heat=100;audio.sfx("losecoins",{vol:.7});world.V.shake=1;ui.flash();ui.stamp("Caught!","red");ui.band("Caught skimming","bad",f?"The boss docks you $"+f:"The boss is not amused");ui.tips();return;}
  const b=over+1;o.bonus+=b;ui.stamp("Heavy +$"+(b+(o.who.name==="Milo"?Math.ceil(b*.5):0)),"orange");audio.sfx("power",{vol:.4,rate:1.2});
}
// the camera swings toward the scale and back. Amber means it is turning, red means it can see the pan.
function stepCam(dt){
  if((G.camT-=dt)>0)return;const h=G.heat/100,gum=has("gum")?1.5:1;
  if(G.camS==="away"){G.camS="turn";G.camT=1.3;if(bench.on)audio.tone(740,{vol:.035,dur:.07}),audio.tone(740,{vol:.035,dur:.07,at:.14});}
  else if(G.camS==="turn"){G.camS="watch";G.camT=2.6+h*2.6;}
  else{G.camS="away";G.camT=(7-h*4.2+rnd()*2.5)*gum;}
  ui.cam();
}

/* ---------- what a tap means ---------- */
const need=(kind,id)=>{const ok=o=>o.items.some(i=>i.kind===kind&&i.id===id&&!i.state),s=byId(G.sel);return s&&ok(s)?s:orders().filter(ok).sort((a,b)=>a.patience-b.patience)[0];};
export const tap={
  goods(kind,id){
    if(G.screen!=="play"||G.room!=="shop"||bench.on)return;
    if(kind==="flower"&&(G.stock[id]||0)<10){audio.sfx("noentry",{vol:.5});return ui.toast(strain(id).name+" is sold out. Grow some out back.");}
    const o=need(kind,id);if(!o){audio.sfx("error",{vol:.35});ui.toast("Nobody ordered "+(kind==="pack"?pack(id):strain(id)).name+".");return ui.shake(id);}
    const item=o.items.find(i=>i.kind===kind&&i.id===id&&!i.state);
    if(kind==="flower"&&G.stock[id]<item.w-G.tol()){audio.sfx("noentry",{vol:.5});return ui.toast("Only "+g1(G.stock[id])+" g of "+strain(id).name+" left.");}
    if(add({type:kind,o,item})){buzz.go("tap");item.state=1;G.sel=o.id;ui.dirty();}
  },
  ticket(id){
    const o=byId(id);if(!o||G.screen!=="play"||G.room!=="shop")return;
    if(o.items.every(i=>i.state===2)){if(!o.called&&add({type:"serve",o}))o.called=true;}
    else{G.sel=id;audio.sfx("select",{vol:.4});}
    ui.dirty();
  },
  door(){if(G.screen!=="play"||bench.on||G.room!=="shop"||G.tasks.some(j=>j.type==="door"))return;if(G.tutorial)return ui.toast("Serve your first customer, then have a look out back.");add({type:"door"});},
  back(){if(G.room!=="grow"||G.tasks.some(j=>j.type==="exit"))return;clearTasks(()=>true);G.tasks.push({type:"exit"});audio.sfx("click",{vol:.5});ui.dirty();},
  plot(i){
    if(G.room!=="grow")return;const p=G.save.plots[i];G.plot=i;if(G.tasks.some(j=>j.i===i))return;
    if(!p)add({type:"plant",i,s:G.seed});else if(p.grown>=strain(p.strain).secs)add({type:"harvest",i});
    else if(p.moist<strain(p.strain).secs*.3)add({type:"water",i});else ui.toast(strain(p.strain).name+" is watered and growing.");
  },
  all(kind){
    let n=0;for(let i=0;i<6;i++){const p=G.save.plots[i],done=p&&p.grown>=strain(p.strain).secs;if(G.tasks.some(j=>j.i===i))continue;
      if(kind==="plant"&&!p)n+=add({type:"plant",i,s:G.seed})?1:0;else if(kind==="harvest"&&done)n+=add({type:"harvest",i})?1:0;else if(kind==="water"&&p&&!done&&p.moist<strain(p.strain).secs*.45)n+=add({type:"water",i})?1:0;}
    if(!n){audio.sfx("noentry",{vol:.4});ui.toast({plant:"No empty pots.",water:"Nothing is thirsty.",harvest:"Nothing is ready yet."}[kind]);}
  },
  seed(id){G.seed=id;audio.sfx("select",{vol:.4});ui.dirty();},
  undo(k){const j=G.tasks[k];if(!j||j===G.task)return;clearTasks(q=>q===j);audio.sfx("chip1",{vol:.5});},
  world(px,py){
    const[x,y]=world.toWorld(px,py);if(G.screen==="play"&&bench.on)return;
    if(G.room==="grow"){const i=PLOTS.findIndex(([a,b])=>Math.abs(x-a)<95&&y>b-170&&y<b+45);if(i>=0)return tap.plot(i);if(x>1210&&y>660)tap.back();return;}
    if(G.screen!=="play")return;
    const c=orders().find(o=>Math.abs(x-o.x)<62&&y>o.y-225&&y<o.y+15);if(c)return tap.ticket(c.id);
    if(x>1070&&x<1228&&y>210&&y<440)return tap.door();
    if(x>1215&&x<1375&&y>280&&y<600){const o=byId(G.sel);if(o&&o.items.every(i=>i.state===2))return tap.ticket(o.id);const f=orders().find(o=>o.items.every(i=>i.state===2));return f&&tap.ticket(f.id);}
    if(y>300&&y<420&&x>210&&x<425)return tap.goods("pack","fizz");if(y>300&&y<420&&x>428&&x<640)return tap.goods("pack","sour");
    if(x>490&&x<590&&y>610&&y<720)return tap.goods("pack","roll");
  },
  hold(v){bench.hold(v);},less(){if(bench.on&&!bench.state.locked)bench.pick();},seal,
  cancel(){if(bench.on&&!bench.state.locked){audio.sfx("release",{vol:.6});closeBench(true);}}
};
function pickSeed(){const l=STRAINS.slice(0,G.screen==="play"?G.shift().strains:SHIFTS[Math.min(5,G.save.open)].strains);const v=s=>G.screen==="play"?G.stock[s.id]||0:G.save.stash[s.id]||0;G.seed=l.slice().sort((a,b)=>v(a)-v(b))[0].id;}

/* ---------- shifts ---------- */
function resetWorld(){ui.hush();G.orders=[null,null,null];G.leaving=[];G.tasks=[];G.cur=G.wait=G.task=null;P.path=[];P.act=null;P.x=934;P.y=600;P.face="down";G.room="shop";G.fade=0;G.doors=[];G.reg=G.bagT=-1;G.pick=[];G.cars=[];fx.clear();if(bench.on)bench.close();ui.bench(false);}
export function start(level){
  resetWorld();G.level=level;const S=SHIFTS[level];G.screen="play";G.elapsed=0;G.n=0;G.sel=0;G.next=.4;G.heat=0;G.camS="away";G.camT=8;G.tutorial=level===0&&!G.save.learned;
  G.stats={served:0,lost:0,tips:0,exact:0,heavy:0,caught:0,streak:0,best:0,harvest:0};
  G.stock=Object.fromEntries(STRAINS.slice(0,S.strains).map(s=>[s.id,S.stock]));const got=Object.entries(G.save.stash).filter(([k,v])=>v>0&&k in G.stock);for(const[k,v]of got)G.stock[k]+=v;G.low={};G.last=false;G.tick=0;G.persist();
  ui.shift();ui.band(S.name,"good",got.length>2?"House-grown in "+got.length+" jars":got.length?"House-grown: "+got.map(([k,v])=>strain(k).name+" +"+g1(v)+" g").join(", "):S.endless?"Three walkouts and it's over":"Serve "+S.goal);
  audio.sfx("startgame",{vol:.6});audio.play("shop");audio.mix(0,false);world.snap();
}
function finish(){
  if(G.screen!=="play")return;G.screen="over";const S=G.shift(),s=G.stats,ok=S.endless||s.served>=S.goal,rank={Bronze:1,Silver:2,Gold:3};
  const medal=S.endless||!ok?null:s.lost===0&&s.exact>=2&&!s.caught?"Gold":s.served>=S.goal+2||s.lost===0?"Silver":"Bronze";let record=false;
  if(S.endless){record=s.served>(G.save.after||0);if(record)G.save.after=s.served;}
  else if(ok){const b=G.save.bests[G.level];if(!b||rank[medal]>rank[b.medal]||medal===b.medal&&s.tips>b.tips)G.save.bests[G.level]={medal,tips:s.tips,served:s.served};
    if(G.level<5)G.save.open=Math.max(G.save.open,G.level+1);else G.save.campaign=true;}
  for(const k in G.save.stash)if(k in G.stock){const n=Math.min(G.save.stash[k],G.stock[k]);if(n>0)G.save.stash[k]=n;else delete G.save.stash[k];}   // the shop's own jar empties first; what is left of yours keeps
  G.save.bank+=s.tips;G.persist();buzz.go(ok?"good":"bad");G.tasks=[];G.cur=G.wait=G.task=null;P.path=[];if(bench.on)bench.close();ui.bench(false);G.room="shop";G.fade=0;
  audio.stop(.6);if(ok&&!S.endless){audio.sfx("clear",{vol:.8});for(const[x,d]of[[500,0],[1200,.3],[850,.6]])fx.pop("confetti",x,880,{delay:d});}else audio.sfx("fail",{vol:.7});
  ui.band(S.endless?"Lights out":ok?"Shift cleared":"Closing time",ok?"good":"bad",s.served+(S.endless?" served":" of "+S.goal+" orders"));
  setTimeout(()=>ui.wipe(()=>ui.results({S,s,ok,medal,record}),true),1900);
}
export function openGrow(){resetWorld();G.screen="grow";G.room="grow";P.x=1337;P.y=650;P.path=route("grow",[1337,650],plotSpot(1));P.face="up";pickSeed();ui.mode();audio.play("calm");world.snap();}
export function pause(v){if(v&&G.screen==="play"){G.screen="paused";bench.hold(0);ui.pause(true);audio.mix(0,false,true);}else if(!v&&G.screen==="paused"){G.screen="play";ui.pause(false);}}
export function toHome(){resetWorld();G.screen="home";audio.play("calm");}
export function buy(id){const u=UPGRADES.find(u=>u.id===id);if(!u||has(id)||G.save.bank<u.cost)return false;G.save.bank-=u.cost;G.save.upgrades[id]=true;G.persist();audio.sfx("chips",{vol:.9});audio.sfx("stamp",{vol:.9,delay:.15});return true;}

/* ---------- the loop ---------- */
function growTick(dt){
  const boost=has("lights")?1.4:1;for(const[i,p]of G.save.plots.entries()){if(!p)continue;const T=strain(p.strain).secs;if(p.grown>=T||p.moist<=0)continue;const s0=stageOf(p),d=Math.min(dt,p.moist);p.moist-=d;p.grown=Math.min(T,p.grown+d*boost);
    const s1=stageOf(p);if(s1!==s0){if(G.room==="grow"){world.fx("glint",PLOTS[i][0],PLOTS[i][1]-80);audio.sfx(s1===4?"point":"chip3",{vol:.35});}else if(s1===4&&G.screen==="play")ui.toast(strain(p.strain).name+" is ready out back.");else if(s1===4)ui.ready();ui.dirty();}
    else if(p.moist<=0)ui.dirty();}
}
export function step(dt){
  G.real+=dt;
  if(G.screen==="paused")return;
  G.t+=dt;const play=G.screen==="play",S=G.shift();
  if(play||G.screen==="over"||G.screen==="grow"){stepPlayer(dt);if(G.screen!=="over")runTasks(dt);}
  if(bench.on){bench.step(dt);if(bench.state.lockT>.43)closeBench();}
  if(play){
    const moving=G.cur&&(G.task?.type==="door"||G.task?.type==="exit")&&G.fade>0,frozen=G.onHold()||moving;
    if(!frozen&&!G.tutorial){
      G.elapsed+=dt;G.heat=Math.max(0,G.heat-2*dt);stepCam(dt);
      const left=S.time-G.elapsed,gap=S.endless?Math.max(3.8,S.every-G.n*.07):S.every;
      if(G.elapsed>=G.next&&left>7){G.next=G.elapsed+(spawn()?gap*(.85+rnd()*.3):.5);if(orders().length<2)G.next=Math.min(G.next,G.elapsed+gap*.62);}
      if(left<=10&&!G.last){G.last=true;ui.band("Last ten seconds","warn");audio.sfx("power",{vol:.5});}
      if(left<=10&&left>0&&Math.ceil(left)!==G.tick){G.tick=Math.ceil(left);audio.tone(880,{vol:.03,dur:.05});}
      audio.mix(S.endless?Math.min(1,G.n/20):Math.min(1,G.elapsed/S.time),left<20||S.endless&&G.n>26,bench.on);
      if(left<=0&&(left<-6||!G.tasks.some(j=>j.type==="serve"&&alive(j.o))))finish();   // a bagged order on its way still counts
    }else if(G.tutorial&&!G.n)spawn();
    growTick(frozen||G.tutorial?0:dt);
  }else if(G.screen==="grow"||G.screen==="home")growTick(dt);
  if(!G.onHold())stepCustomers(dt,G.tutorial||!play||G.elapsed>S.time);
  G.lamp.reg=Math.max(0,G.lamp.reg-dt*1.8);G.lamp.scale=Math.max(bench.on?.35:0,G.lamp.scale-dt*1.4);
  if(G.reg>=0&&(G.reg+=dt)>.82)G.reg=-1;if(G.bagT>=0&&(G.bagT+=dt)>.9)G.bagT=-1;
  for(const p of G.pick)p.t+=dt;G.pick=G.pick.filter(p=>p.t<.4);
  if((G.nextCar-=dt)<0){G.nextCar=5+rnd()*9;G.cars.push({x:-160,v:420+rnd()*240,k:rnd()*2|0,tint:pickOf([[1,.62,.55],[.6,.78,1],[1,.95,.8],[.62,.92,.76],[.85,.7,1]])});}
  for(const c of G.cars)c.x+=c.v*dt;G.cars=G.cars.filter(c=>c.x<1900);
}
// plants keep drinking and growing while the game is closed, as long as the soil is wet
export function catchUp(){const s=Math.min(864e2,(Date.now()-(G.save.at||Date.now()))/1000);if(s>2)growTick(s);G.persist();}
const tod=()=>{if(G.screen==="home")return .5+.48*Math.sin(G.real*.07-1.1);const S=G.shift();if(S.endless)return .85+.12*Math.sin(G.elapsed*.05);return G.tutorial?.05:Math.min(1,G.elapsed/S.time);};
export function draw(dt){
  let door=0;for(const d of G.doors){const a=G.t-d;if(a>=0&&a<.95)door=Math.max(door,Math.min(1,a/.22,(.95-a)/.22));}G.doors=G.doors.filter(d=>G.t-d<1.2);
  const home=G.screen==="home",T=tod(),cs=home?REGULARS.map((w,i)=>({who:w,pose:"wait",t:G.real+i*.4,x:w.floor[0],y:w.floor[1]})):[...orders(),...G.leaving].filter(o=>o.phase!=="in"||o.t>SWING*.6);
  let focus=P.x;if(home)focus=836+Math.sin(G.real*.11)*520;else if(G.room==="grow")focus=Math.min(1250,Math.max(620,P.x));else if(P.x>1000)focus=P.x+190;else if(bench.on)focus=690;
  const n=T>.62;
  world.draw({room:G.room,t:G.real,focus,player:P,customers:cs,plots:G.save.plots,cars:G.cars,doorF:Math.round(door*4),reg:G.reg,bagT:G.bagT,pick:G.pick,pan:bench.on?bench.state.weight:0,panI:bench.on?strain(bench.state.item.id).i:0,fade:G.fade,
    light:{room:G.room,t:G.real,tod:T,door,register:G.lamp.reg,scale:G.lamp.scale,cam:G.screen==="play"&&G.camS==="watch"?1:0,camPose:G.camS==="away"||G.screen!=="play"?0:G.camS==="turn"?1:2,cars:n?G.cars.map(c=>c.x):[],boost:has("lights")}},dt);
  if(bench.on)bench.draw();
}
export async function boot(cv,benchCv){await coreReady;world=createWorld(cv);bench=createBench(benchCv,A);G.world=world;G.bench=bench;return world;}
