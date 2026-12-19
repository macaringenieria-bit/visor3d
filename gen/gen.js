// Genera los modelos .glb (geometria generica, sin datos) con three.js r128 dentro de Chrome sin pantalla.
// Uso: node gen.js  -> lee ../niveles.json y escribe ../modelos/<NIVELES>/{n,d,s,0..19}.glb
let pw;try{pw=require('playwright-core')}catch(e){pw=require('playwright')}
const fs=require('fs'),path=require('path');
const cfg=JSON.parse(fs.readFileSync(path.join(__dirname,'..','niveles.json'),'utf8'));
const levels=[...new Set(Object.values(cfg.niveles))];
(async()=>{
 const b=await pw.chromium.launch({executablePath:cfg.chrome||'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();
 await p.setContent('<html><body></body></html>');
 for(const f of ['build/three.min.js','examples/js/exporters/GLTFExporter.js'])await p.addScriptTag({path:path.join(__dirname,'node_modules/three',f)});
 await p.addScriptTag({path:path.join(__dirname,'model.js')});
 const SUBS=await p.evaluate(()=>SUBS);
 const variants=[['n',{}],['d',{explode:true}],['s',{xray:false}]];SUBS.forEach((s,i)=>variants.push([String(i),{sel:s}]));
 for(const lev of levels){
  if(!/^[AMBN]{20}$/.test(lev))throw new Error('niveles invalidos: '+lev);
  const out=path.join(__dirname,'..','modelos',lev);fs.mkdirSync(out,{recursive:true});
  for(const [name,o] of variants){
   const b64=await p.evaluate(async([lev,o,ry,tl])=>{const root=buildPump(Object.assign({levels:lev,rotY:ry,tilt:tl,seg:14},o));
    const buf=await new Promise(r=>new THREE.GLTFExporter().parse(root,r,{binary:true}));
    let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)},[lev,o,cfg.rotY,cfg.tilt]);
   fs.writeFileSync(path.join(out,name+'.glb'),Buffer.from(b64,'base64'));
  }
  console.log('listo',lev);
 }
 await b.close();
})();
