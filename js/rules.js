// TOP SHELF: everything about the shop that is a number or a name.
export const STRAINS=[
  ["lime","Lime Static","#a9d25f","green",90],["night","Night Shift","#9d72d0","purple",110],["peach","Peach Fuzz","#eeb594","gold",100],
  ["pink","Pink Slip","#f56fa8","gold",120],["blue","Blue Hour","#5b9df0","purple",140],["melon","Melon Meter","#ee7f86","green",130],
  ["tangerine","Tangerine Turn","#ff8a24","gold",145],["mint","Midnight Mint","#4fcfa6","green",155],["grape","Grape Tape","#b45be0","purple",160],
  ["vanilla","Vanilla Vinyl","#f2d48a","gold",170],["cherry","Cherry Chrome","#e0444e","purple",180],["electric","Electric Lemon","#e6ee3c","green",190]
].map(([id,name,color,jar,min],i)=>({id,i,name,color,jar,secs:Math.round(min*.3)}));
export const strain=id=>STRAINS.find(s=>s.id===id);
export const PACKS=[{id:"roll",name:"Solo Pre-Roll",icon:"i_preroll"},{id:"sour",name:"Sour Rings",icon:"i_gummy"},{id:"fizz",name:"Citrus Fizz",icon:"i_can"}];
export const pack=id=>PACKS.find(p=>p.id===id);

// stock: grams per jar at clock-in, in tenths. grace: seconds before the next customer
export const SHIFTS=[
  {name:"Friday Rush",time:90,goal:6,strains:3,every:9.5,patience:36,stock:200,page:"6 ORDERS TONIGHT. DONT BLOW IT. -BOSS",news:"Three house strains. Learn the counter."},
  {name:"Payday",time:90,goal:8,strains:5,every:8,patience:34,stock:120,page:"PUT IN A CAMERA. I SEE THE SCALE NOW. -BOSS",news:"New: Pink Slip and Blue Hour. Jars start lighter now, so grow your own."},
  {name:"Boardwalk Crowd",time:100,goal:10,strains:7,every:7,patience:32,stock:90,page:"BEACH IS PACKED. MOVE FAST. -BOSS",news:"New: Melon Meter and Tangerine Turn. The shelf stops lighting up for you."},
  {name:"Night Market",time:100,goal:11,strains:9,every:6.4,patience:31,stock:80,page:"JARS LOOK LIGHT. YOU GROWING OR WHAT -BOSS",news:"New: Midnight Mint and Grape Tape. Two-jar tickets."},
  {name:"Sold-Out Saturday",time:105,goal:12,strains:11,every:5.8,patience:30,stock:70,page:"LINE AROUND THE BLOCK. NO BREAKS. -BOSS",news:"New: Vanilla Vinyl and Cherry Chrome. Bigger tickets."},
  {name:"Last Call",time:110,goal:13,strains:12,every:5.3,patience:29,stock:60,page:"LAST ONE. MAKE IT COUNT KID. -BOSS",news:"New: Electric Lemon. The full menu."},
  {name:"After Hours",time:Infinity,goal:0,strains:12,every:7,patience:30,stock:80,endless:true,page:"WHO SAID YOU COULD STAY OPEN??? -BOSS",news:"No closing time. Three walkouts and the lights go off."}
];
export const HEAVY=10;             // how far past the green a pour can go, tenths of a gram
export const YIELD=80;
export const STAGES=[0,.1,.25,.6,1];
export const UPGRADES=[
  {id:"scale",name:"Better scale",cost:40,about:"The green zone is twice as wide."},
  {id:"shoes",name:"Quick steps",cost:60,about:"Move 28% faster."},
  {id:"counter",name:"Cold water",cost:75,about:"Customers wait 5 seconds longer."},
  {id:"lights",name:"Grow lights",cost:95,about:"Plants grow 40% faster."},
  {id:"pots",name:"Bigger pots",cost:115,about:"Each harvest is 12 g, up from 8 g."},
  {id:"boombox",name:"Boombox",cost:140,about:"Good vibes. +$1 on every order."},
  {id:"gum",name:"Gum on the lens",cost:180,about:"The camera looks your way less often."}
];
export const REGULARS=[
  {name:"Sunny",sprite:"customer_blonde",sheet:"sunny",floor:[1392,470],patience:4,likes:"Never in a hurry",voice:.8,
    hi:["Hey, no rush.","Surf's flat. Hook me up.","Smells good in here."],mad:["Tide's turning, dude."],bye:["Gnarly. Thanks.","You're a legend."],gone:["Catch you never."]},
  {name:"Jules",sprite:"customer_purple_backpack",sheet:"jules",floor:[1503,592],patience:0,likes:"Tips extra for exact weight",voice:1.35,
    hi:["On the dot, please.","I'll be checking.","Weigh it right."],mad:["Hello? Counter?"],bye:["Perfect. Seriously.","See you Friday."],gone:["Unreal. Bye."]},
  {name:"Milo",sprite:"customer_green_beanie",sheet:"milo",floor:[1586,768],patience:-3,likes:"Tips extra for heavy pours",voice:.62,
    hi:["Be generous, yeah?","Long day. Fill it up.","You know me."],mad:["I got a bus to catch."],bye:["My guy!","That's what I'm talking about."],gone:["Forget it."]}
];
export const flower=(id,w)=>({kind:"flower",id,w});
export const goods=id=>({kind:"pack",id});
export const itemName=i=>i.kind==="pack"?pack(i.id).name:strain(i.id).name;
export const g1=n=>(n/10).toFixed(1);

export function makeTicket(level,n,rnd=Math.random){
  if(level===0&&n<3)return [[flower("peach",35),goods("sour")],[goods("roll")],[flower("lime",10)]][n].map(x=>({...x}));
  const S=SHIFTS[level], open=STRAINS.slice(0,S.strains), any=l=>l[Math.floor(rnd()*l.length)];
  const tier=S.endless?Math.min(5,2+Math.floor(n/8)):level;
  const quick=n%4===1;
  const w=()=>tier<2?(rnd()<.5?10:35):any([10,20,35]);
  const main=n%3===0&&level>0?open[Math.max(0,open.length-1-Math.floor(rnd()*2))]:any(open);
  const out=quick?[goods(any(PACKS).id)]:[flower(main.id,w())];
  if(!quick&&(n%3!==0||tier>=2))out.push(goods(any(PACKS).id));
  if(tier>=3&&!quick&&n%3===0)out.push(flower(any(open.filter(s=>s.id!==main.id)).id,w()));
  if(tier>=4&&n%2===0){const left=PACKS.filter(p=>!out.some(i=>i.id===p.id));if(left.length)out.push(goods(any(left).id));}
  return out;
}
