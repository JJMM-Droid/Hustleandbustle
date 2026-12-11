
export const STEP = 1 / 60;
export const MAX_CATCHUP_STEPS = 5;

export function createLoop(opts) {
  const step = opts.step ?? STEP;
  const stepMs = step * 1000;
  const maxSteps = opts.maxSteps ?? MAX_CATCHUP_STEPS;
  const update = opts.update;
  const render = opts.render ?? (() => {});
  const frozenUpdate = opts.frozenUpdate ?? null;
  const now = opts.now ?? (() => globalThis.performance.now());
  const g = /** @type {any} */ (globalThis);
  const raf = opts.raf ?? (typeof g.requestAnimationFrame === 'function'
    ? (/** @type {(t: number) => void} */ cb) => g.requestAnimationFrame(cb)
    : (/** @type {(t: number) => void} */ cb) => setTimeout(() => cb(now()), 16));
  const caf = opts.caf ?? (typeof g.cancelAnimationFrame === 'function'
    ? (/** @type {any} */ h) => g.cancelAnimationFrame(h)
    : (/** @type {any} */ h) => clearTimeout(h));

  let acc = 0;          // accumulated unsimulated time, ms
  let slowLeft = 0;     // simulation ticks of slow motion remaining (slowMo)
  let dropBacklog = false;   // set by resetAccumulator() while advance() is looping
  let last = -1;        // timestamp of the previous display frame, ms
  let handle = null;

  function tickOnce() {
    loop.tick++;
    if (loop.hitstopLeft > 0) {
      loop.hitstopLeft--;
      if (frozenUpdate) frozenUpdate(step);
      return;
    }
    update(step);
    loop.frame++;
    loop.time = loop.frame * step;
    if (slowLeft > 0 && --slowLeft === 0) loop.timeScale = 1;
  }

  function onFrame(t) {
    if (!loop.running) return;
    handle = raf(onFrame);
    const elapsed = last < 0 ? stepMs : t - last;
    last = t;
    loop.advance(elapsed);
  }

  const loop = {
    running: false,
    paused: false,
    frame: 0,
    tick: 0,
    time: 0,
    alpha: 0,
    timeScale: 1,
    hitstopLeft: 0,
    stats: { stepsLastFrame: 0, droppedMs: 0, frames: 0 },

    start() {
      if (loop.running) return;
      loop.running = true;
      last = -1;
      handle = raf(onFrame);
    },

    stop() {
      loop.running = false;
      if (handle !== null) caf(handle);
      handle = null;
    },

    pause(flag = true) {
      loop.paused = flag;
      if (!flag) acc = 0;   // never replay the time spent paused
    },

    resume() { loop.pause(false); },

    step(n = 1) {
      for (let i = 0; i < n; i++) tickOnce();
      acc = 0;
      loop.alpha = 0;
      render(0);
    },

    hitstop(frames) {
      if (frames > loop.hitstopLeft) loop.hitstopLeft = frames | 0;
    },

    slowMo(scale, ticks) {
      loop.timeScale = scale > 0 ? scale : 1;
      slowLeft = Math.max(0, ticks | 0);
      if (slowLeft === 0) loop.timeScale = 1;
    },

    resetAccumulator() {
      acc = 0;
      last = -1;            // the next scheduled frame counts as exactly one step
      dropBacklog = true;   // ...and if we are inside advance() right now, stop its catch-up loop
    },

    advance(ms) {
      let steps = 0;
      if (!loop.paused) {
        let dt = ms < 0 ? 0 : ms > 250 ? 250 : ms;
        if (Math.abs(dt - stepMs) < 1.5) dt = stepMs;
        else if (Math.abs(dt - stepMs * 0.5) < 1) dt = stepMs * 0.5;
        else if (Math.abs(dt - stepMs * 2) < 2) dt = stepMs * 2;
        acc += dt * loop.timeScale;
        dropBacklog = false;
        while (acc >= stepMs - 1e-6 && steps < maxSteps) {
          tickOnce();
          steps++;
          if (dropBacklog) { acc = 0; break; }     // resetAccumulator() was called from inside the step
          acc -= stepMs;
        }
        dropBacklog = false;
        if (acc < 0) acc = 0;
        if (acc >= stepMs) {            // still behind after maxSteps: drop the backlog
          loop.stats.droppedMs += acc - (acc % stepMs);
          acc %= stepMs;
        }
        loop.alpha = acc / stepMs;
      }
      loop.stats.stepsLastFrame = steps;
      loop.stats.frames++;
      render(loop.paused ? 0 : loop.alpha);
      return steps;
    },
  };
  return loop;
}
