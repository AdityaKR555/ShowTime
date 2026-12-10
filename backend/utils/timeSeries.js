// Counts items per day for the last `days` days (including today).
// Done in JS on purpose: simple to read and independent of Mongo aggregation features.
const dayKey = (date) => new Date(date).toISOString().slice(0, 10);

const countPerDay = (dates, days = 30, now = new Date()) => {
  const counts = new Map();
  for (let i = days - 1; i >= 0; i -= 1) {
    counts.set(dayKey(new Date(now.getTime() - i * 86400000)), 0);
  }
  for (const date of dates) {
    const key = dayKey(date);
    if (counts.has(key)) counts.set(key, counts.get(key) + 1);
  }
  return [...counts].map(([date, count]) => ({ date, count }));
};

module.exports = { countPerDay, dayKey };
