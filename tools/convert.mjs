import fs from 'fs'; import path from 'path'; import {createRequire} from 'module'; import vm from 'vm';
const dir='src/lib/logic';
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.js'));
// load each CJS-ish by evaluating in vm with fake module & require
const cache={};
function load(f){ if(cache[f])return cache[f]; const src=fs.readFileSync(path.join(dir,f),'utf8');
  const m={exports:{}}; vm.runInNewContext(src,{module:m,require:(p)=>load(path.basename(p)),globalThis:{}, console}); return cache[f]=m.exports;}
for(const f of files){
  const src=fs.readFileSync(path.join(dir,f),'utf8'); const keys=Object.keys(load(f));
  const needBands=/require\('\.\/temperature-bands\.js'\)/.test(src);
  // split header comment(s) before "(function (root"
  const i=src.indexOf('(function (root, factory)');
  const head=src.slice(0,i);
  const j=src.indexOf('})(typeof globalThis');
  const k=src.indexOf('{',src.indexOf('function',j)); // factory open brace
  const fstart=src.indexOf('function (',j+2); 
  const bodyStart=src.indexOf('{',fstart)+1;
  const bodyEnd=src.lastIndexOf('});');
  const body=src.slice(bodyStart,bodyEnd);
  const params=needBands?'deps':'';
  let out=head+(needBands?"import * as bands from './temperature-bands.js';\n\n":'')+
   `function factory(${params}) {${body}}\n\nconst api = factory(${needBands?'{ bands }':''});\nexport default api;\nexport const { ${keys.join(', ')} } = api;\n`;
  fs.writeFileSync(path.join(dir,f),out);
  console.log(f,keys.length);
}
