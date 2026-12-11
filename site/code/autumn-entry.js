import {setupAutumn} from './autumn/runtime.js';
import {assets} from './asset-manifest.js';
import {createAssets} from './runtime/resources.js';
import {createEvents} from './engine/core/events.js';
const resources=createAssets(assets);const events=createEvents();const app={events,loop:{running:false},stop(){},start(){}};
(async()=>{await resources.preload();const town=setupAutumn(app,resources);town.open();document.getElementById("boot").hidden=true;window.autumnResources=resources;})().catch(e=>{console.error('Autumn initialization failed',e);document.getElementById('boot').textContent='加载失败，请刷新页面重试。';});