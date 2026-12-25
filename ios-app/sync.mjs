// Copies the game out of the TopShelf repo into www/, leaving the website-only files behind.
// Usage: npm run sync            (expects the repo next to this folder, or set TOPSHELF=/path/to/TopShelf)
import {cpSync,rmSync,mkdirSync,existsSync} from "node:fs";
const src=process.env.TOPSHELF||["..","../TopShelf","../topshelf"].find(p=>existsSync(p+"/js/game.js"));
if(!src)throw Error("Can't find the TopShelf repo. Put it next to this folder, or set TOPSHELF=/path/to/it.");
rmSync("www",{recursive:true,force:true});mkdirSync("www");
for(const f of["index.html","game.css","js","art","snd","fonts","vendor","icons"])cpSync(src+"/"+f,"www/"+f,{recursive:true});
console.log("Copied the game from",src);
