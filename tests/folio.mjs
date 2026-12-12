import {folio} from '../site/code/folio.js';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
assert.equal(folio.roads.length,14);
for(const [name,size] of Object.values(folio.files)){
 const bytes=readFileSync(new URL('../dist/assets/folio/'+name,import.meta.url));
 assert.equal(bytes.length,size);
 assert(name.includes(createHash('sha256').update(bytes).digest('hex').slice(0,10)));
}
for(let i=0;i<14;i++)for(const prefix of ['s','h'])assert(folio.files[prefix+i]);
for(const [k,[atlas,x,y,w,h]] of Object.entries(folio.rects)){
 const [,,width,height]=folio.files[atlas];
 assert(folio.files[atlas.replace('a','m')]);
 assert(x>=0&&y>=0&&x+w<=width&&y+h<=height,k);
}
console.log('PASS 14 scenes and',Object.keys(folio.rects).length,'sprite regions');
