import {cpSync,readFileSync,writeFileSync,rmSync,readdirSync,statSync} from 'node:fs';
import {join,relative,resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(import.meta.dirname,'..'),out=join(root,'dist');
const config=JSON.parse(readFileSync(join(root,'pages.config.json'),'utf8'));
const mode=process.argv.includes('--pwa')?'pwa':config.mode;
if(!['online','pwa'].includes(mode))throw Error('Invalid mode');
if(!/^[a-z0-9-]+$/.test(config.cacheNamespace))throw Error('Use a unique cacheNamespace (a-z, 0-9, hyphen)');
rmSync(out,{recursive:true,force:true});cpSync(join(root,'site'),out,{recursive:true});
const copy=(from,to)=>cpSync(join(root,'workers',from),join(out,to));
const html=join(out,'index.html');let text=readFileSync(html,'utf8');if(!text.includes('<!-- pages-mode -->'))throw Error('Keep <!-- pages-mode --> in index.html');
if(mode==='online'){
 copy('retire.js','sw.js');copy('legacy-sw-cleanup.js','assets/legacy-sw-cleanup.js');
 text=text.replace('<!-- pages-mode -->','<script defer src="./assets/legacy-sw-cleanup.js"></script>');
}else{
 copy('pwa.js','sw.js');copy('pwa-client.js','assets/pwa-client.js');
 text=text.replace('<!-- pages-mode -->','<link rel="manifest" href="./manifest.webmanifest"><script defer src="./assets/pwa-client.js"></script>');
}
writeFileSync(html,text);writeFileSync(join(out,'.nojekyll'),'');
if(mode==='pwa'){
 const files=[...new Set([...config.offlineFiles,'index.html','assets/pwa-client.js'])];
 for(const p of files){if(!/^[a-zA-Z0-9_./-]+$/.test(p)||p.startsWith('/')||p.split('/').includes('..')||!resolve(out,p).startsWith(out+sep)||!statSync(join(out,p)).isFile())throw Error('Invalid offline file: '+p);}
 const hash=createHash('sha256');for(const p of [...new Set([...files,'sw.js'])].sort())hash.update(p+'\0').update(readFileSync(join(out,p)));
 hash.update(config.cacheNamespace);
 writeFileSync(join(out,'offline-manifest.js'),'self.PAGES_OFFLINE='+JSON.stringify({namespace:config.cacheNamespace,version:hash.digest('hex').slice(0,16),files})+';\n');
}
console.log('Built',mode,'→ dist/');
