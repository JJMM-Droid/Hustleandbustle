

export function createEvents() {
  const map = new Map();
  let any = [];
  const counts = new Map();
  let recordMax = 0;
  let seq = 0;

  const bus = {
    history: [],

    on(type, fn) {
      const list = map.get(type);
      map.set(type, list ? [...list, fn] : [fn]);
      return () => bus.off(type, fn);
    },

    once(type, fn) {
      const wrap = (payload, t) => { bus.off(type, wrap); fn(payload, t); };
      return bus.on(type, wrap);
    },

    off(type, fn) {
      const list = map.get(type);
      if (!list) return;
      const i = list.indexOf(fn);
      if (i < 0) return;
      if (list.length === 1) map.delete(type);
      else map.set(type, list.filter((_, j) => j !== i));
    },

    onAny(fn) {
      any = [...any, fn];
      return () => { any = any.filter((f) => f !== fn); };
    },

    emit(type, payload) {
      seq++;
      counts.set(type, (counts.get(type) || 0) + 1);
      if (recordMax > 0) {
        bus.history.push({ type, payload, seq });
        if (bus.history.length > recordMax) bus.history.splice(0, bus.history.length - recordMax);
      }
      const list = map.get(type);
      if (list) for (let i = 0; i < list.length; i++) list[i](payload, type);
      const all = any;
      for (let i = 0; i < all.length; i++) all[i](payload, type);
    },

    record(max = 256) {
      recordMax = max;
      if (max === 0) bus.history.length = 0;
    },

    count(type) { return counts.get(type) || 0; },

    clear() {
      map.clear();
      any = [];
      counts.clear();
      bus.history.length = 0;
    },
  };
  return bus;
}
