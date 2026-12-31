// Progress and settings, kept in this browser only. Everything works without storage.
const KEY='bari.v1',base=()=>({v:1,learned:false,settings:{volume:.9,shake:true,graphics:'auto'},last:'abrasu',level:'normal',ladder:null,cleared:{},record:{wins:0,losses:0,streak:0,best:0}})
let d=base();try{const s=JSON.parse(localStorage.getItem(KEY));if(s?.v===1){const b=base();d={...b,...s,settings:{...b.settings,...s.settings},record:{...b.record,...s.record}}}}catch{}
export const save=d
export const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}}
export const wipe=()=>{const s=save.settings;Object.assign(save,base(),{settings:s});keep()}
