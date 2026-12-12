import assert from 'node:assert/strict';
import {createWorldClock,daylight,DAY_MS} from '../site/code/autumn/day-night.js';
let t=0;const c=createWorldClock({now:()=>t});
assert.equal(c.sample().label,'08:00');c.setRunning(true);
t=10_000;assert.equal(c.sample().label,'09:00');
t=160_000;assert.equal(c.sample().label,'00:00');
t=DAY_MS;assert.equal(c.sample().label,'08:00');
c.seek(1439);t+=DAY_MS/1440;assert.equal(c.sample().label,'00:00');
c.seek(600);c.setRunning(false);t+=60_000;assert.equal(c.sample().label,'10:00');
c.setRunning(true);t+=10_000;assert.equal(c.sample().label,'11:00');
const s=c.snapshot();c.seek(0);c.restore(s);assert.equal(c.sample().label,'11:00');c.restore(undefined);assert.equal(c.sample().label,'08:00');assert.throws(()=>c.restore({schema:1,minute:1440}));assert.throws(()=>c.seek(NaN));
for(let m=0;m<1440;m++){const a=daylight(m),b=daylight(m+1);for(const k of ['ambient','sunlight','night','twilight']){assert(a[k]>=0&&a[k]<=1);assert(Math.abs(a[k]-b[k])<.03);}}
assert.equal(daylight(720).ambient,1);assert.equal(daylight(0).ambient,.32);
console.log('PASS world clock: 240s cycle, midnight, pause/resume, save/restore, continuous daylight curves');
