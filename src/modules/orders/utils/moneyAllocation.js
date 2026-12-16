// Cumulative rounding keeps every allocation in paise and preserves the total.
export function allocateMoney(amount, weights = []) {
  const positive = weights.map(value => Math.max(Number(value) || 0, 0));
  const total = positive.reduce((sum, value) => sum + value, 0);
  const paise = Math.round((Number(amount) || 0) * 100);
  let cumulative = 0;
  return positive.map(weight => {
    const before = total > 0 ? Math.round(paise * cumulative / total) : 0;
    cumulative += weight;
    return total > 0 ? (Math.round(paise * cumulative / total) - before) / 100 : 0;
  });
}

export const roundMoney = value => Math.round((Number(value) || 0) * 100) / 100;
