// World time is independent of the animation fixed step and story speed.
export const DAY_MS=240_000, DAY_MINUTES=1440, DEFAULT_MINUTE=480;
const wrap=m=>((m%DAY_MINUTES)+DAY_MINUTES)%DAY_MINUTES;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// Shared environmental light curves for the day/night renderer.
const keys=[
 [0,.32,0,0],[4,.32,0,0],[5,.38,0,.1],[6,.62,.2,.8],
 [7,.94,.9,.25],[8,1,1,0],[16,1,1,0],[17,.94,.9,.4],
 [18,.72,.4,1],[19,.46,.05,.45],[20,.32,0,0],[24,.32,0,0]
];
export function daylight(minute){
 if(!Number.isFinite(minute))throw new TypeError('Invalid world minute');
 const m=wrap(minute),h=m/60;
 let i=1;while(h>=keys[i][0]&&i<keys.length-1)i++;
 const a=keys[i-1],b=keys[i],u=smooth((h-a[0])/(b[0]-a[0]));
 const interp=n=>a[n]+(b[n]-a[n])*u;
 const whole=Math.floor(m+1e-9)%DAY_MINUTES;
 const pad=n=>String(n).padStart(2,'0');
 const phase=h<5?'深夜':h<7?'黎明':h<8?'清晨':h<16?'白昼':h<18?'黄昏':h<20?'暮色':'夜晚';
 return {minute:m,hour:h,label:`${pad(Math.floor(whole/60))}:${pad(whole%60)}`,phase,
  ambient:interp(1),sunlight:interp(2),twilight:interp(3),night:1-interp(2),progress:m/DAY_MINUTES};
}
export function createWorldClock({now=()=>performance.now(),initialMinute=DEFAULT_MINUTE}={}){
 if(!Number.isFinite(initialMinute))throw new TypeError('Invalid world minute');
 let base=wrap(initialMinute),anchor=0,running=false;
 const minuteAt=t=>wrap(base+(running?Math.max(0,t-anchor)*DAY_MINUTES/DAY_MS:0));
 return {
  sample(){return {...daylight(minuteAt(now())),running};},
  setRunning(value){value=!!value;if(value===running)return;const t=now();base=minuteAt(t);anchor=t;running=value;},
  seek(minute){if(!Number.isFinite(minute))throw new TypeError('Invalid world minute');base=wrap(minute);anchor=now();return this.sample();},
  snapshot(){return {schema:1,minute:minuteAt(now())};},
  restore(saved){if(saved==null)return this.seek(DEFAULT_MINUTE);if(saved.schema!==1||!Number.isFinite(saved.minute)||saved.minute<0||saved.minute>=DAY_MINUTES)throw new Error('昼夜时间存档无效');return this.seek(saved.minute);}
 };
}
