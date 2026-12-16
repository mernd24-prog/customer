export const stableRequestKey = value => {
  if (Array.isArray(value)) return `[${value.map(stableRequestKey).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().filter(key => value[key] !== undefined).map(key => `${JSON.stringify(key)}:${stableRequestKey(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
};

// Share only pending read/quote requests. Never cache stock or payment results.
export function createInFlightDeduper() {
  const pending = new Map();
  return (key, request) => {
    if (pending.has(key)) return pending.get(key);
    const promise = Promise.resolve().then(request).finally(() => {
      if (pending.get(key) === promise) pending.delete(key);
    });
    pending.set(key, promise);
    return promise;
  };
}
