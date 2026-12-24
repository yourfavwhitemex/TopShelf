// The thin layer between the game and the phone it runs on. In the iOS app Capacitor puts its plugins on window.Capacitor;
// on the web these fall back to what the browser has, or do nothing.
const C=window.Capacitor,P=C?.Plugins||{};
export const APP=!!C?.isNativePlatform?.()||/[?&]app\b/.test(location.search),VERSION="1.0.0";
let on=true;try{on=localStorage.getItem("topshelf-buzz")!=="false";}catch{}
export const buzz={
  can:APP||!!navigator.vibrate&&matchMedia("(pointer:coarse)").matches,
  get on(){return on;},set(v){on=v;try{localStorage.setItem("topshelf-buzz",v);}catch{}},
  // tap, seal, good, bad
  go(k){
    if(!on||!this.can)return;
    try{const H=P.Haptics;if(H){(k==="good"||k==="bad"?H.notification({type:k==="good"?"SUCCESS":"ERROR"}):H.impact({style:k==="seal"?"MEDIUM":"LIGHT"}))?.catch?.(()=>{});return;}
      navigator.vibrate?.({tap:8,seal:18,good:[14,40,22],bad:[40,40,60]}[k]);}catch{}
  }
};
// iOS may clear a web view's storage when the phone is short on space, so the app keeps a second copy of the save.
export const vault={
  put(k,v){try{P.Preferences?.set({key:k,value:v})?.catch?.(()=>{});}catch{}},
  async back(k){try{if(!P.Preferences||localStorage.getItem(k))return;const r=await P.Preferences.get({key:k});if(r?.value)localStorage.setItem(k,r.value);}catch{}}
};
