// Keep first-seen order/item ordering after the existing search/status filters.
export function groupOrderEntries(entries = []) {
  const groups = new Map();
  entries.forEach((entry, index) => {
    const order = entry.order;
    const id = order?.id || order?._id || order?.orderId || order?.order_id;
    // Missing identities must not combine unrelated purchases.
    const key = id ? String(id) : `unidentified-${index}`;
    if (!groups.has(key)) groups.set(key, { key, order, entries: [] });
    groups.get(key).entries.push(entry);
  });
  return [...groups.values()];
}
