import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),config=resolve(root,'pages.config.json');const original=readFileSync(config,'utf8');
const run=(...args)=>execFileSync(process.execPath,args,{cwd:root,stdio:'inherit'});
try{writeFileSync(config,JSON.stringify({...JSON.parse(original),mode:'online'}));run('scripts/build.mjs');run('tests/retire.mjs');run('scripts/build.mjs','--pwa');run('tests/pwa.mjs');}finally{writeFileSync(config,original);run('scripts/build.mjs');}
run('tests/folio.mjs');

run('tests/day-night.mjs');

run('tests/environment.mjs');

run('tests/static-lighting.mjs');

run('tests/mobile-lighting.mjs');

run('tests/time-devices.mjs');

run('tests/fine-lighting.mjs');

run('tests/release-integration.mjs');
