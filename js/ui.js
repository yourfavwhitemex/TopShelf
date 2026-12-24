// Everything that is not the shop itself: tickets, the tray, menus, the pager, coaching, wipes.
import {SHIFTS,STRAINS,PACKS,UPGRADES,REGULARS,strain,pack,itemName,g1} from "./rules.js";
import {G,tap,start,openGrow,pause,toHome,buy,catchUp} from "./game.js";
import {buzz,APP,VERSION} from "./native.js";
import {stageOf,PLOTS} from "./world.js";
import {audio} from "./audio.js";
const $=s=>document.querySelector(s),el=(h)=>{const t=document.createElement("template");t.innerHTML=h.trim();return t.content.firstChild;};
const calm=matchMedia("(prefers-reduced-motion: reduce)");
let dirtyFlag=true,labels=[],toastT=0,bandT=0,tipShown=0,menuName="";
const jar=(id,c="")=>`<i class="jar ${c}" style="--n:${strain(id).i}"></i>`;
const icon=i=>i.kind==="pack"?`<i class="pk" style="background-image:url(art/s/${pack(i.id).icon}.webp)"></i>`:jar(i.id);
const face=(who,m)=>`<i class="face" style="--r:${REGULARS.indexOf(who)};--m:${m}"></i>`;
const UI=["shifts","book","up","sound","music","play","back","scale","shoes","counter","lights","pots","boombox","gum","bag","lock","clock","Gold","Silver","Bronze","star","home","gear"];
const ic=(n,c="",x="")=>`<i class="ui ${c}" style="--x:${UI.indexOf(n)}${x}"></i>`;
const SKY=[["#ffb24d","#f0567a"],["#ff8a5c","#b83a86"],["#6fd0e0","#ff9a5c"],["#e0568a","#4a2f86"],["#8a45b0","#2b2460"],["#3a2f7a","#140c30"],["#0f4a4a","#0a1420"]];
const btn=(t,a,c="",x="")=>`<button class="btn ${c}" data-a="${a}" ${x}>${t}</button>`;
export const ui={
  dirty(){dirtyFlag=true;},
  shift(){tipShown=0;this.mode();this.close();$("#band").innerHTML="";},
  mode(){
    const s=G.screen,g=G.room==="grow";document.body.dataset.screen=s;document.body.dataset.room=G.room;
    $("#tray").hidden=!(s==="play"||s==="grow"||s==="over"||s==="paused");$("#hud").hidden=$("#tickets").hidden=!(s==="play"||s==="paused"||s==="over");
    $("#goods").hidden=g||G.bench?.on;$("#growui").hidden=!g;dirtyFlag=true;fit();ui.cam();
  },
  bench(on){$("#benchbox").hidden=!on;$("#goods").hidden=on||G.room==="grow";if(on){const j=G.bench.state.j;$("#bname").innerHTML=jar(j.item.id)+strain(j.item.id).name;$("#bgoal").textContent=g1(j.item.w);G.bench.size();if(!G.tutorial&&!G.save.seen.heavy){G.save.seen.heavy=1;G.persist();ui.toast("Pour into the orange for a fatter tip. Just not while the camera is red.",7);}}ui.cam();dirtyFlag=true;},
  cam(){const c=$("#cam");document.body.dataset.cam=G.screen==="play"?G.camS:"";c.className="cam "+G.camS;c.lastElementChild.textContent={away:"Not looking",turn:"Turning…",watch:"Watching!"}[G.camS];},
  toast(t,s=3){const e=$("#toast");e.textContent=t;e.classList.add("on");toastT=s;},
  nope(t){audio.sfx("error",{vol:.4});this.toast(t,2.4);const e=$("#readout");e.classList.remove("no");void e.offsetWidth;e.classList.add("no");},
  shake(id){const e=$(`[data-id="${id}"]`);if(e){e.classList.remove("no");void e.offsetWidth;e.classList.add("no");}},
  band(t,k="good",sub=""){const b=$("#band");b.innerHTML="";const e=el(`<div class="bandin ${k==="good"?"":k}"><b></b><span></span></div>`);e.firstChild.textContent=t;e.lastChild.textContent=sub;b.append(e);bandT=2;},
  stamp(t,k){const e=el(`<div class="bstamp ${k}"></div>`);e.textContent=t;$("#benchbox").append(e);setTimeout(()=>e.remove(),700);},
  flash(){if(calm.matches)return;const f=$("#flash");f.classList.remove("on");void f.offsetWidth;f.classList.add("on");},
  word(x,y,t,o={}){if(G.screen!=="play"&&G.screen!=="grow")return;const e=el(`<div class="word"></div>`);e.textContent=t;e.style.color=o.color||"#ffe066";if(o.big)e.style.fontSize="56px";$("#labels").append(e);labels.push({e,x,y,t:0,life:1});},
  bubble(o,t,mad){labels=labels.filter(l=>{if(l.o===o){l.e.remove();return false;}return true;});const e=el(`<div class="bub ${mad?"mad":""}"></div>`);e.textContent=t;$("#labels").append(e);labels.push({e,o,t:0,life:mad?2.2:o.alive?2:1.5});},
  hush(){for(const l of labels)l.e.remove();labels=[];$("#labels").innerHTML="";},
  coins(x,y){if(calm.matches)return;const[a,b]=G.world.toView(x,y),r=$("#tips").getBoundingClientRect(),v=$("#view").getBoundingClientRect(),tx=r.left-v.left+14,ty=r.top-v.top+14;
    for(let i=0;i<6;i++){const e=el(`<i class="coin"></i>`);$("#labels").append(e);const m=[(a+tx)/2+(Math.random()-.5)*120,Math.min(b,ty)+Math.random()*60];e.animate([{transform:`translate(${a}px,${b}px)`},{transform:`translate(${m[0]}px,${m[1]}px)`,offset:.5},{transform:`translate(${tx}px,${ty}px)`}],{duration:520+i*55,delay:260+i*40,easing:"ease-in",fill:"both"}).onfinish=()=>{e.remove();audio.sfx("chip"+(1+i%3),{vol:.3,rate:1.2+i*.05});bump("#tips");};}},
  tips(){bump("#tips");},
  wipe(fn,must){wipe(fn,must);},
  ready(){if(menuName==="home")menus.home();},
  home(){wipe(()=>{toHome();ui.mode();menus.home();});},
  close(){$("#menu").innerHTML="";$("#menu").className="";menuName="";},
  pause(on){if(on)menus.pause();else ui.close();ui.mode();},
  results(r){menus.results(r);},
  frame(dt){frame(dt);placeLabels(dt);}
};
const bump=s=>{const e=$(s);e.classList.remove("bump");void e.offsetWidth;e.classList.add("bump");};

/* ---------- words over the shop ---------- */
// Every bubble gets clear space: it moves off tickets, tip words and other bubbles, and waits out of sight if there is none.
let tkBoxes=[],tkT=0;
function placeLabels(dt){
  labels=labels.filter(l=>{l.t+=dt;if(l.t<=l.life&&!(l.o&&l.o.dead))return true;l.e.remove();return false;});
  if(!labels.length)return;
  const V=$("#view"),w=V.clientWidth,h=V.clientHeight,gap=9,tail=14,to=(x,y)=>G.world.toView(x,y);
  if((tkT-=dt)<=0){tkT=.2;const T=$("#tickets");tkBoxes=G.room==="grow"||G.screen==="home"?[]:[...document.querySelectorAll(".tk:not(.empty)")].map(e=>{const x=T.offsetLeft+e.offsetLeft,y=T.offsetTop+e.offsetTop;return{l:x,r:x+e.offsetWidth,t:-999,b:y+e.offsetHeight+8};});}
  const H=$("#hud"),top=H.offsetTop+H.offsetHeight+8,taken=[...tkBoxes],size=l=>{if(!l.w){l.w=l.e.offsetWidth;l.h=l.e.offsetHeight;}};
  for(const l of labels)if(!l.o){size(l);let[a,y]=to(l.x,l.y);a=Math.max(l.w/2+4,Math.min(w-l.w/2-4,a));y-=l.t*34;
    for(let n=0;n<5;n++){const k=taken.find(k=>a-l.w/2<k.r&&k.l<a+l.w/2&&y-l.h/2<k.b&&k.t<y+l.h/2);if(!k)break;y=k.b+l.h/2+2;}   // tips drop below a ticket, never behind it
    l.e.style.transform=`translate(${a}px,${y}px) translate(-50%,-50%)`;taken.push({l:a-l.w/2,r:a+l.w/2,t:y-l.h/2,b:y+l.h/2});}
  const rank=l=>l.o.phase==="wait"?0:1;
  for(const l of labels.filter(l=>l.o).sort((a,b)=>rank(a)-rank(b)||b.t-a.t)){
    size(l);const[a,b]=to(l.o.x-6,l.o.y-232),hw=l.w/2+6,x=Math.max(hw,Math.min(w-hw,a)),box=y=>({l:x-l.w/2-3,r:x+l.w/2+3,t:y-l.h-3,b:y+tail});
    const free=y=>{const q=box(y);return q.t>=top&&q.b<=h&&!taken.some(k=>q.l<k.r+gap&&k.l<q.r+gap&&q.t<k.b+gap&&k.t<q.b+gap);};
    let y=null;if(a>-8&&a<w+8)for(let d=0;d<=96&&y===null;d+=4){if(free(b-d))y=b-d;else if(d<=64&&free(b+d))y=b+d;}
    if(y===null){l.e.style.opacity=0;l.y0=null;continue;}
    if(l.y0!=null){const n=l.y0+(y-l.y0)*Math.min(1,dt*16);if(free(n))y=n;}l.y0=y;   // glide, unless that would cross something
    taken.push(box(y));l.e.style.opacity=1;l.e.style.setProperty("--tail",Math.max(12-l.w/2,Math.min(l.w/2-12,a-x))+"px");
    l.e.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;
  }
}

/* ---------- per frame ---------- */
let sig="",clock="";
function frame(dt){
  if(toastT>0&&(toastT-=dt)<=0)$("#toast").classList.remove("on");if(bandT>0&&(bandT-=dt)<=0)$("#band").innerHTML="";
  if(G.screen!=="play"&&G.screen!=="grow"){if(G.screen==="over"&&tipShown!==G.stats.tips){tipShown=G.stats.tips;$("#tips b").textContent="$"+tipShown;}coach();return;}
  if(dirtyFlag){dirtyFlag=false;tkT=0;if(G.screen==="play")tickets();if(G.room==="grow")growUI();else goods();queue();}
  if(G.screen==="play"){
    const S=G.shift(),left=Math.max(0,Math.ceil(S.time-G.elapsed)),c=G.onHold()?"HOLD":G.tutorial?"OPEN":S.endless?"♥".repeat(Math.max(0,3-G.stats.lost)):Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
    if(c!==clock){clock=c;$("#clock").textContent=c;}$("#clock").classList.toggle("hot",!S.endless&&!G.tutorial&&left<=10);
    if(tipShown!==G.stats.tips){tipShown+=Math.sign(G.stats.tips-tipShown)*Math.max(1,Math.ceil(Math.abs(G.stats.tips-tipShown)*.12));}$("#tips b").textContent="$"+tipShown;
    const p=S.endless?G.stats.served+" served":`${G.stats.served}/${S.goal}`;if($("#goal b").textContent!==p){$("#goal b").textContent=p;const g=$("#goal");g.style.setProperty("--n",S.endless?1:S.goal);g.firstElementChild.style.width=S.endless?"100%":`calc((100% - 10px)*${Math.min(1,G.stats.served/S.goal)})`;if(G.stats.served)bump("#goal");}
    for(const o of G.orders){if(!o)continue;const b=$("#pt"+o.id);if(!b)continue;const k=Math.max(0,o.patience/o.max);b.style.transform=`scaleX(${k})`;b.className=k<.28?"low":k<.55?"mid":"";const f=$("#fc"+o.id);if(f)f.style.setProperty("--m",o.mad?1:0);}
    if(G.bench.on){const b=G.bench.state,z=G.bench.zone();$("#readout").dataset.z=z;$("#bw").textContent=g1(b.weight);$("#seal").classList.toggle("go",!b.pour&&(z==="ok"||z==="exact"||z==="heavy"));$("#seal").dataset.z=z;}
  }
  if(G.room==="grow")for(let i=0;i<6;i++){const e=$("#pot"+i),p=G.save.plots[i];if(e&&p){const T=strain(p.strain).secs;e.style.setProperty("--g",Math.min(1,p.grown/T));e.style.setProperty("--w",Math.min(1,p.moist/(T*.55)));}
    const[x,y]=G.world.toView(PLOTS[i][0],PLOTS[i][1]);const q=$("#pin"+i);if(q)q.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`;}
  coach();
}
const claimed=G=>G;
function tickets(){
  const h=[0,1,2].map(s=>{const o=G.orders[s];if(!o)return`<div class="tk empty"></div>`;const full=o.items.every(i=>i.state===2);
    return`<button class="tk t${s} ${G.sel===o.id?"sel":""} ${full?"full":""} ${o.called?"called":""}" id="tk${o.id}" data-tk="${o.id}" aria-label="${o.who.name}'s ticket${full?", ready to serve":""}">
      <span class="hd">${`<i class="face" id="fc${o.id}" style="--r:${s};--m:${o.mad?1:0}"></i>`}<span class="nm">${o.who.name}</span></span><span class="pt"><i id="pt${o.id}"></i></span>
      ${full?`<span class="serve">${o.called?"On the way":"Bag it!"}</span>`:o.items.map(i=>`<span class="it s${i.state}">${icon(i)}${i.kind==="flower"?`<b>${g1(i.w)}</b>`:""}<span>${itemName(i)}</span></span>`).join("")}</button>`;}).join("");
  if(h===sig)return;const old=new Set([...document.querySelectorAll(".tk[id]")].map(e=>e.id));sig=h;$("#tickets").innerHTML=h;
  document.querySelectorAll(".tk[id]").forEach(e=>{if(!old.has(e.id))e.classList.add("new");});
}
let gsig="";
function goods(){
  const S=G.shift(),help=G.level<2,wants=(k,id)=>G.orders.some(o=>o&&o.items.some(i=>i.kind===k&&i.id===id&&!i.state)),sel=G.orders.find(o=>o&&o.id===G.sel),mine=(k,id)=>sel&&sel.items.some(i=>i.kind===k&&i.id===id&&!i.state);
  const list=STRAINS.slice(0,S.strains),keys="QWERASDFZXCV";
  const h=`<div class="jars n${list.length}">${list.map((s,i)=>{const g=G.stock[s.id]||0,out=g<10,cls=out?"out":help&&mine("flower",s.id)?"want mine":help&&wants("flower",s.id)?"want":"";return`<button class="good ${cls}" data-id="${s.id}" data-g="flower" style="--c:${s.color}" aria-label="${s.name}, ${g1(g)} grams left">${jar(s.id)}<span>${s.name}</span><em class="${g<35?"low":""}">${out?"Sold out":g1(g)+"g"}</em><kbd>${keys[i]}</kbd></button>`;}).join("")}</div>
  <div class="packs">${PACKS.map((p,i)=>`<button class="good pack ${help&&mine("pack",p.id)?"want mine":help&&wants("pack",p.id)?"want":""}" data-id="${p.id}" data-g="pack">${icon({kind:"pack",id:p.id})}<span>${p.name}</span><kbd>${4+i}</kbd></button>`).join("")}</div>`;
  if(h!==gsig){gsig=h;$("#goodsin").innerHTML=h;}
  const r=G.ready(),d=G.dry();$("#togrow").innerHTML=`<i class="ic" style="background-image:url(art/s/g_icon-staff-door.webp)"></i>Grow room${r?`<u>${r} ready</u>`:d?`<u class="dry">${d} dry</u>`:""}`;
}
function queue(){
  const f=j=>j.type==="serve"?face(j.o.who,2):j.item?icon(j.item):j.type==="door"||j.type==="exit"?`<i class="ic" style="background-image:url(art/s/g_icon-staff-door.webp)"></i>`:`<i class="ic" style="background-image:url(art/s/g_icon-${{plant:"seeds",water:"watering-can",harvest:"shears"}[j.type]}.webp)"></i>`;
  const h=G.tasks.length?G.tasks.map((j,k)=>`<button class="q ${j===G.task?"now":""}" data-undo="${k}" aria-label="${j===G.task?"Doing now":"Cancel"}">${f(j)}</button>`).join(""):`<span class="hint">${G.room==="grow"?(G.screen==="play"?"Orders on hold. Plants only grow while the shop clock runs.":"Tap a pot. Harvests fill the jars at your next clock-in."):"Tap ahead anytime."}</span>`;
  for(const e of document.querySelectorAll(".queue"))if(e._h!==h){const n=e._n||0;e._h=h;e._n=G.tasks.length;e.innerHTML=h;if(e._n>n)e.lastElementChild.classList.add("in");}
}
let usig="",psig="";
function growUI(){
  const n=G.screen==="play"?G.shift().strains:SHIFTS[Math.min(5,G.save.open)].strains,v=s=>G.screen==="play"?G.stock[s.id]||0:G.save.stash[s.id]||0;
  const h=`<div class="jars seeds n${n}">${STRAINS.slice(0,n).map(s=>`<button class="good ${G.seed===s.id?"on":""}" data-seed="${s.id}" style="--c:${s.color}">${jar(s.id)}<span>${s.name}</span><em>${s.secs}s${v(s)>=5?` · ${Math.round(v(s)/10)}g`:""}</em></button>`).join("")}</div>
    <div class="olive">${["plant","water","harvest"].map(k=>`<button data-all="${k}" class="btn ${{plant:"gold",water:"sky",harvest:"go"}[k]}" aria-label="${k} all"><i class="ic" style="background-image:url(art/s/g_icon-${{plant:"seeds",water:"watering-can",harvest:"shears"}[k]}.webp)"></i>${{plant:"Plant",water:"Water",harvest:"Harvest"}[k]}</button>`).join("")}${btn(ic("back")+"Back","back","rose")}</div>`;
  if(h!==usig){usig=h;$("#growin").innerHTML=h;}
  const pins=G.save.plots.map((p,i)=>{const T=p&&strain(p.strain).secs,busy=G.tasks.find(j=>j.i===i),st=!p?"seeds":p.grown>=T?"harvest-ready":p.moist<=0?"moisture":"";return`<div class="pin ${st||"grow"} ${busy?"busy":""}" id="pin${i}">${st?`<i class="ic" style="background-image:url(art/s/g_icon-${st}.webp)"></i>`:""}${p?`<span class="pot" id="pot${i}"><i></i><i></i></span>`:""}</div>`;}).join("");
  if(pins!==psig){psig=pins;$("#pins").innerHTML=pins;}
}

/* ---------- coaching: only the first order ever ---------- */
function coach(){
  const c=$("#coach"),f=$("#finger");let t="",at=null;
  if(G.tutorial&&G.screen==="play"){
    const o=G.orders[0],b=G.bench.state;
    if(o&&o.phase==="wait"||b){const[a,k]=o?o.items:[];
      if(b){const z=G.bench.zone();if(b.locked)t="";else if(!b.weight&&!b.pour)[t,at]=["Hold here to pour. Let go when the needle hits green.","#bench"];else if(b.pour)t=z==="low"?"Keep going…":"Let go!";else if(z==="low")[t,at]=["Little more. Hold again.","#bench"];else if(z==="ok"||z==="exact")[t,at]=[z==="exact"?"Dead on! Seal it.":"Good. Seal it.","#seal"];else[t,at]=["Too much. Take some out.","#less"];}
      else if(o){if(o.items.every(i=>i.state===2)){if(!o.called)[t,at]=["All packed. Tap Sunny's ticket to bag it.","#tk"+o.id];}
        else if(!a.state)[t,at]=["Sunny wants Peach Fuzz. Tap the jar.",'[data-id="peach"]'];else if(!k.state)[t,at]=["Tap ahead: grab the Sour Rings too.",'[data-id="sour"]'];}}
  }
  c.hidden=!t;if(t&&c.textContent!==t)c.textContent=t;const e=at&&$(at);f.hidden=!e;if(e){const r=e.getBoundingClientRect(),k=at==="#bench"?.62:.5;f.style.transform=`translate(${r.left+r.width*k}px,${r.top+r.height*(at==="#bench"?.45:.6)}px)`;}
}

/* ---------- menus ---------- */
const open=(name,h,c="")=>{menuName=name;const m=$("#menu");m.className="on "+c+" m-"+name;m.innerHTML=h;m.scrollTop=0;const f=m.querySelector(".go");if(f&&matchMedia("(hover:hover)").matches)f.focus({preventScroll:true});};
const card=(title,h,c="",i="",x="")=>`<section class="card ${c}">${title?`<header class="top">${i?ic(i):""}<h2>${title}</h2>${x}</header>`:""}${h}</section>`;
const bank=()=>`<p class="bank"><i class="pk" style="background-image:url(art/s/i_tipjar.webp)"></i>$${G.save.bank}</p>`;
const snd=(x="")=>`<div class="row snd">${btn(ic("sound")+(audio.sound?"Sound on":"Sound off"),"sound",audio.sound?"sm":"sm off")}${btn(ic("music")+(audio.music?"Music on":"Music off"),"music",audio.music?"sm":"sm off")}${x}</div>`;
const buzzBtn=()=>buzz.can?btn("Vibration "+(buzz.on?"on":"off"),"buzz",buzz.on?"sm":"sm off"):"";
const item=(i,t,s)=>`<div class="how">${i}<span>${t}<small>${s}</small></span></div>`,pic=(n)=>`<b class="tile"><i class="ic" style="background-image:url(art/s/${n}.webp)"></i></b>`;
const readyTag=()=>{const r=G.ready();return r?`<u>${r} ready</u>`:"";};
export const menus={
  home(){const lvl=Math.min(5,G.save.open),fresh=!G.save.learned;
    open("home",`<h1 class="logo" aria-label="Top Shelf"><b class="up">${jar("lime")}<span>Top</span>${jar("grape")}${jar("tangerine")}</b><i class="plank"><i class="bulbs"></i></i><span>Shelf</span></h1>
      <div class="homebtns">${btn(ic("clock")+(fresh?"Clock in":`Clock in<small>${SHIFTS[lvl].name}</small>`),"brief-"+lvl,"go big")}
      <div class="row">${btn(ic("shifts")+"Shifts","shifts","rose")}${btn(ic("pots")+"Grow room"+readyTag(),"grow","sea")}</div><div class="row">${btn(ic("up")+"Upgrades","upgrades","gold")}${btn(ic("book")+"Strain book","book","lilac")}</div>${snd(btn(ic("gear")+"More","more","sm"))}</div><p class="by">A MexGaming game</p>`);},
  shifts(){open("shifts",card("Shifts",`<div class="list">${SHIFTS.map((s,i)=>{const lock=s.endless?!G.save.campaign:i>G.save.open,b=G.save.bests[i];return`<button class="li" data-a="brief-${i}" ${lock?"disabled":""}><b class="tile sky" style="--a:${SKY[i][0]};--b:${SKY[i][1]}">${lock?ic("lock"):s.endless?ic("star"):i+1}</b><span>${s.name}<small>${lock?(s.endless?"Clear Last Call to unlock":"Clear the shift before it"):s.endless?(G.save.after?"Best: "+G.save.after+" served":"How long can you last?"):s.goal+" orders"+(b?" · best $"+b.tips:"")}</small></span>${b&&b.medal?ic(b.medal,"medal"):""}</button>`;}).join("")}</div><div class="row">${btn(ic("back")+"Back","home","rose")}</div>`,"","shifts"));},
  brief(i){const s=SHIFTS[i];open("brief",card("",`<div class="pager"><div class="lcd"><small>${["FRI 5:02P","FRI 6:15P","SAT 4:40P","SAT 7:30P","SAT 9:05P","SUN 1:10A","SUN 2:47A"][i]}</small><p id="pg"></p></div><i></i><i></i><i></i></div>
      <h2>${s.name}</h2><p class="goal">${s.endless?"":ic("bag")}<span>${s.endless?"No goal. Just survive.":`Serve <b>${s.goal}</b> before closing.`}</span></p><p>${s.news}</p><div class="row">${btn(ic("back")+"Back",G.save.learned?"shifts":"home","rose")}${btn(ic("clock")+"Clock in","start-"+i,"go")}</div>`,"narrow"));
    let k=0;const p=$("#pg"),type=()=>{if(!p.isConnected)return;p.textContent=s.page.slice(0,++k);if(k%3===0)audio.tone(1900,{vol:.018,dur:.03});if(k<s.page.length)setTimeout(type,26);};audio.tone(2100,{vol:.03,dur:.09});audio.tone(2100,{vol:.03,dur:.09,at:.14});setTimeout(type,320);},
  book(){const n=SHIFTS[Math.min(5,G.save.open)].strains;open("book",card("Strain book",`<div class="bookgrid">${STRAINS.map((s,i)=>`<div class="${i<n?"":"lock"}" style="--c:${s.color}">${jar(s.id)}<span>${i<n?s.name:"? ? ?"}<small>${i<n?`Grows in ${s.secs}s`:SHIFTS.find(q=>q.strains>i).name}</small></span></div>`).join("")}</div>
      <h3>The regulars</h3><div class="regs">${REGULARS.map(r=>`<div>${face(r,2)}<span>${r.name}<small>${r.likes}</small></span></div>`).join("")}</div><div class="row">${btn(ic("back")+"Back","home","rose")}</div>`,"","book"));},
  upgrades(){open("upgrades",card("Upgrades",`<div class="list">${UPGRADES.map(u=>{const o=G.save.upgrades[u.id];return`<button class="li ${o?"own":""}" data-a="buy-${u.id}" ${o||G.save.bank<u.cost?"disabled":""}><b class="tile">${ic(u.id)}</b><span>${u.name}<small>${u.about}</small></span><b class="pr">${o?"Got it":"$"+u.cost}</b></button>`;}).join("")}</div><div class="row">${btn(ic("back")+"Back","home","rose")}${btn(ic("shifts")+"Shifts","shifts","go")}</div>`,"","",bank()));},
  pause(){open("pause",card("On break",`<p>The clock is stopped. If you leave now, tonight's tips stay behind.</p>${snd(buzzBtn())}<div class="row">${btn(ic("home")+"Leave","home","rose")}${btn(ic("play")+"Resume","resume","go")}</div>`,"narrow","counter"));},
  more(){open("more",card("More",`${snd(buzzBtn())}<div class="list">${[["help","book","How to play","The counter, the scale, the camera"],["credits","star","Credits","Who made what"],["privacy","lock","Privacy","What this game knows about you"],["wipe","gear","Start over","Erase your progress on this device"]].map(([a,i,t,s])=>`<button class="li" data-a="${a}"><b class="tile">${ic(i)}</b><span>${t}<small>${s}</small></span></button>`).join("")}</div><p class="ver">Version ${VERSION}</p><div class="row">${btn(ic("back")+"Back","home","rose")}</div>`,"","gear"));},
  help(){open("help",card("How to play",`<div class="list">
      ${item(`<b class="tile">${jar("peach")}</b>`,"Fetch","Tap what the ticket asks for. Tap ahead: up to six jobs line up.")}
      ${item(`<b class="tile">${ic("scale")}</b>`,"Weigh","Hold to pour. Let go early, because falling buds still land. Green is right, the gold line is exact.")}
      ${item(`<b class="tile">${ic("bag")}</b>`,"Bag it","When a ticket turns green, tap it before the customer walks.")}
      ${item(`<b class="tile">${ic("Bronze")}</b>`,"Pour heavy","The orange zone earns a fatter tip. If the camera light is red, the boss docks you $10.")}
      ${item(`<b class="tile">${ic("pots")}</b>`,"Grow","Jars run out. Plant, water and harvest to refill them. Damp plants keep growing while you're away.")}
      ${item(`<b class="tile">${ic("Gold")}</b>`,"Go for Gold","No walkouts, two exact weighs, and never get caught.")}</div><div class="row">${btn(ic("back")+"Back","more","rose")}</div>`,"","book"));},
  credits(){open("credits",card("Credits",`<div class="txt"><p>A MexGaming game.</p><p>Music and 8-bit sounds: 8Bit SFX &amp; Music Pack by Hunter Audio Production.</p><p>Counter sounds: Kenney, CC0. Paper, stamp and register: Hangtag UI and Aura Clash UI by finktheartist, MIT.</p><p>Effects: pixelfx by patch-gg, MIT. Lighting after LutLight2D by NullTale, MIT. Wipes after Universal Transition Shader by cashew-olddew, CC0.</p><p>Lettering: Jersey 10 and Jersey 25, SIL Open Font License.</p><p>A work of fiction. The shop, the people and the products aren't real, and nothing here is for sale.</p></div><div class="row">${btn(ic("back")+"Back","more","rose")}</div>`,"","star"));},
  privacy(){open("privacy",card("Privacy",`<div class="txt"><p>Top Shelf doesn't collect anything about you. There are no accounts, no ads and no tracking.</p><p>Your progress and settings are saved on this device only. "Start over" erases your progress, and deleting the game erases everything.</p></div><div class="row">${btn(ic("back")+"Back","more","rose")}</div>`,"","lock"));},
  wipe(){open("wipe",card("Start over?",`<p>This erases every shift, medal, upgrade, plant and tip on this device. You can't undo it.</p><div class="row">${btn("Keep playing","more","go")}${btn("Erase it","erase","rose")}</div>`,"narrow","gear"));},
  age(){open("age",card("Adults only",`<p>Top Shelf is a cartoon arcade game set in a made-up cannabis shop. Nothing in it is real or for sale, and it isn't encouragement to use anything.</p><p>Are you 21 or older?</p><div class="row">${btn("No","minor","rose")}${btn("Yes, I am","adult","go")}</div>`,"narrow"));},
  minor(){open("minor",card("See you later",`<p>This one is for adults. Come back when you're 21.</p>`,"narrow"));},
  results({S,s,ok,medal,record}){const last=G.level===5&&ok,L=[["Orders",S.endless?s.served:s.served+"/"+S.goal],["Tips","$"+s.tips],["Walked out",s.lost],["Exact weighs",s.exact],["Heavy pours",s.heavy],["Best run",s.best]];if(s.caught)L.push(["Caught",s.caught]);
    open("results",card(S.endless?(record?"New record":"Lights out"):last?"Summer's over":ok?"Shift cleared":"Shift over",`${medal?`<div class="bigmedal ${medal}">${ic(medal)}<b>${medal}</b></div>`:""}<dl>${L.map(([a,b],i)=>`<div style="--d:${i}"><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
      <p>${S.endless?`You kept the lights on for ${s.served} customers.`:last?"You ran the counter all weekend. After Hours is open now: no closing time, three walkouts.":ok?(medal==="Gold"?"Clean, fast, dead on the gram. The boss almost smiled.":"Gold takes no walkouts, two exact weighs and a clean record."):`${S.goal-s.served} short. Tap ahead while she's walking, it saves the most time.`}</p>
      <div class="row">${btn("Home","home","rose")}${btn("Upgrades","upgrades","gold")}${btn("Grow"+(G.ready()?`<u>${G.ready()}</u>`:""),"grow","sea")}</div><div class="row">${btn("Play again","brief-"+G.level,ok?"":"go")}${ok&&!S.endless?btn(last?"After Hours":"Next shift","brief-"+(G.level+1),"go"):""}</div>`,"","",`<i class="bulbs"></i>`));
    L.forEach((_,i)=>audio.sfx("chip"+(1+i%3),{vol:.45,delay:.25+i*.09}));if(medal){audio.sfx("stamp",{vol:.9,delay:.95});if(medal==="Gold")audio.sfx("high",{vol:.6,delay:1.1});}}
};
function act(a){
  const[k,v]=a.split("-");
  if(k==="home"){if(G.screen==="home"){menus.home();audio.sfx("click",{vol:.5});}else ui.home();return;}
  if(k==="shifts"||k==="book"||k==="upgrades"||k==="brief"){audio.sfx("select",{vol:.45});if(G.screen==="over"){toHome();ui.mode();}return menus[k](+v);}
  if(["more","help","credits","privacy","wipe","minor"].includes(k)){audio.sfx("select",{vol:.45});return menus[k]();}
  if(k==="erase"){G.reset();audio.sfx("fail",{vol:.6});return menus.home();}
  if(k==="adult"){G.save.adult=true;G.persist();audio.sfx("select",{vol:.45});return menus.home();}
  if(k==="buzz"){buzz.set(!buzz.on);buzz.go("good");audio.sfx("click");document.querySelectorAll('[data-a="buzz"]').forEach(b=>{b.textContent="Vibration "+(buzz.on?"on":"off");b.classList.toggle("off",!buzz.on);});return;}
  if(k==="buy"){if(buy(v))menus.upgrades();return;}
  if(k==="start")return wipe(()=>start(+v));
  if(k==="grow")return wipe(()=>{ui.close();openGrow();});
  if(k==="togrow")return tap.door();if(k==="back")return tap.back();if(k==="pause")return pause(true);if(k==="resume")return pause(false);
  if(k==="less")return tap.less();if(k==="seal")return tap.seal();if(k==="cancel")return tap.cancel();
  if(k==="sound"||k==="music"){k==="sound"?audio.setSound(!audio.sound):audio.setMusic(!audio.music);audio.sfx("click");const o=audio[k];document.querySelectorAll(`[data-a="${k}"]`).forEach(b=>{b.lastChild.textContent=(k==="sound"?"Sound ":"Music ")+(o?"on":"off");b.classList.toggle("off",!o);});}
}

/* ---------- wipes: shapes from Universal Transition Shader (cashew-olddew, CC0), on canvas ---------- */
let wiping=false,wm=0;
function wipe(fn,must){
  if(wiping){if(must)setTimeout(()=>wipe(fn,true),80);return;}if(calm.matches){fn();return;}wiping=true;
  const cv=$("#wipe"),c=cv.getContext("2d"),W=cv.width=Math.ceil(innerWidth/3),H=cv.height=Math.ceil(innerHeight/3),mode=wm++%3,cell=Math.max(20,Math.min(W,H)/6);cv.hidden=false;audio.sfx("paper",{vol:.4,rate:.7});
  const cover=(p,rev)=>{c.clearRect(0,0,W,H);for(const[f,g]of[["#f2a1b4",.13],["#1f1122",0]]){c.fillStyle=f;for(let j=0;j*cell<H+cell;j++)for(let i=0;i*cell<W+cell;i++){let d=(i*cell/W)*.6+(j*cell/H)*.4;if(rev)d=1-d;const k=Math.min(1,Math.max(0,p*1.9-.9*d+(p>0&&p<1?g:0)));if(k<=0)continue;const x=i*cell,y=j*cell;
    if(mode===0){const r=cell*1.03*k;for(let q=-r;q<=r;q++){const w=r-Math.abs(q);c.fillRect(Math.round(x-w),Math.round(y+q),Math.round(w*2),1);}}else if(mode===1){const r=cell*.52*k;c.fillRect(Math.round(x-r),Math.round(y-r),Math.ceil(r*2),Math.ceil(r*2));}else{c.beginPath();c.moveTo(x,y);c.arc(x,y,cell*.76,-Math.PI/2,-Math.PI/2+k*Math.PI*2);c.fill();}}}};
  const t0=performance.now();let done=false;(function f(){const t=performance.now()-t0;if(t<300)cover(t/300,false);else{if(!done){done=true;cover(1);c.fillStyle="#1f1122";c.fillRect(0,0,W,H);try{fn();}catch(e){console.error(e);}}const k=(t-380)/320;if(k>=1){cv.hidden=true;wiping=false;return;}if(k>0)cover(1-k,true);}requestAnimationFrame(f);})();
}

function fly(i,n){ // from the shelf to the end of the queue
  if(calm.matches||!i)return;const a=i.getBoundingClientRect(),q=$("#goods .queue").getBoundingClientRect(),z=$("#app").getBoundingClientRect(),e=i.cloneNode(),x=Math.min(q.right-24,q.left+10+n*39),y=q.top+2;
  e.classList.add("fly");e.style.width=a.width+"px";e.style.height=a.height+"px";$("#app").append(e);const X=a.left-z.left,Y=a.top-z.top,tx=x-z.left,ty=y-z.top;
  e.animate([{transform:`translate(${X}px,${Y}px)`},{transform:`translate(${(X+tx)/2}px,${Math.min(Y,ty)-34}px) scale(1.25)`,offset:.45},{transform:`translate(${tx}px,${ty}px) scale(.7)`}],{duration:250,easing:"ease-in-out"}).onfinish=()=>e.remove();
}

/* ---------- input ---------- */
export function fit(){const v=$("#view");if(!G.world)return;const r=v.getBoundingClientRect();if(r.width)G.world.resize(r.width,r.height);if(G.bench?.on)G.bench.size();}
export function wire(){
  addEventListener("resize",fit);new ResizeObserver(fit).observe($("#view"));
  document.addEventListener("pointerdown",()=>audio.unlock(),true);document.addEventListener("keydown",()=>audio.unlock(),true);document.addEventListener("touchend",()=>audio.unlock(),true);
  // goods and tickets react on press, not release, so tapping ahead feels instant
  document.addEventListener("pointerdown",e=>{const b=e.target.closest("[data-g],[data-tk]");if(!b||e.button)return;b._t=performance.now();press(b);});
  document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled)return;
    if(b.dataset.g||b.dataset.tk){if(!b._t&&e.detail===0)press(b);return;}
    if(b.dataset.a)act(b.dataset.a);else if(b.dataset.undo)tap.undo(+b.dataset.undo);else if(b.dataset.seed)tap.seed(b.dataset.seed);else if(b.dataset.all)tap.all(b.dataset.all);});
  const press=b=>{if(!b.dataset.g)return tap.ticket(+b.dataset.tk);const n=G.tasks.length;b.classList.add("tap");setTimeout(()=>b.classList.remove("tap"),260);tap.goods(b.dataset.g,b.dataset.id);if(G.tasks.length>n)fly(b.querySelector("i"),n);};
  const bc=$("#bench"),up=()=>tap.hold(false);bc.addEventListener("pointerdown",e=>{e.preventDefault();try{bc.setPointerCapture(e.pointerId);}catch{}tap.hold(true);});for(const t of["pointerup","pointercancel","lostpointercapture"])bc.addEventListener(t,up);addEventListener("blur",up);
  document.addEventListener("contextmenu",e=>{if(e.target.closest("#app"))e.preventDefault();});
  // drag the shop to look around, tap it to act
  const v=$("#view");let d=null;v.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;d={x:e.clientX,y:e.clientY,id:e.pointerId,go:G.world.V.drag,mv:false};});
  addEventListener("pointermove",e=>{if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x;if(Math.abs(dx)>9)d.mv=true;if(d.mv){G.world.V.dragging=true;G.world.V.drag=d.go-dx/G.world.V.s;}});
  addEventListener("pointerup",e=>{if(!d||e.pointerId!==d.id)return;if(!d.mv){const r=v.getBoundingClientRect();tap.world(e.clientX-r.left,e.clientY-r.top);}G.world.V.dragging=false;d=null;});addEventListener("pointercancel",()=>{if(G.world)G.world.V.dragging=false;d=null;});
  addEventListener("keydown",e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase();
    if(k==="escape"||k==="p"){if(G.screen==="play"){if(G.bench.on&&k==="escape")tap.cancel();else pause(true);}else if(G.screen==="paused")pause(false);else if(G.screen==="grow")tap.back();else if(G.screen==="home"&&!["home","age","minor"].includes(menuName))menus.home();return;}
    if(G.screen!=="play"&&G.screen!=="grow")return;
    if(G.bench.on){if(k===" "){e.preventDefault();if(!e.repeat)tap.hold(true);}else if(k==="enter"){e.preventDefault();tap.seal();}else if(k==="backspace"||k==="-"){e.preventDefault();tap.less();}return;}
    if(e.repeat)return;
    if(G.room==="grow"){if(/^[1-6]$/.test(k))tap.plot(+k-1);else if(k==="g"||k==="backspace")tap.back();return;}
    if("123".includes(k)){const o=G.orders[+k-1];if(o)tap.ticket(o.id);}else if("456".includes(k))tap.goods("pack",PACKS[+k-4].id);else if(k==="g")tap.door();
    else{const i="qwerasdfzxcv".indexOf(k);if(i>=0&&k.length===1&&i<G.shift().strains)tap.goods("flower",STRAINS[i].id);}
  });
  addEventListener("keyup",e=>{if(e.key===" ")tap.hold(false);});
  document.addEventListener("visibilitychange",()=>{if(document.hidden){tap.hold(false);pause(true);G.persist();audio.suspend();}else{audio.resume();if(G.screen==="home"||G.screen==="grow")catchUp();}});addEventListener("pagehide",()=>G.persist());
}
