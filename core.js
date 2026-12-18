"use strict";
// Capture only the numeric timestamp. The rest of the line establishes that
// the entry looks like a sender-prefixed message rather than a system event.
function scan(source) {
  const stamps = [];
  let unmatched = 0;
  const pattern =
    /^\s*(\[?)(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*([ap]\.?\s*m\.?)?\s*(\]\s*(?:[-–]\s+)?|[-–]\s+)[^:\r\n]{1,160}:(?:\s|$)/i;
  for (const line of source.split(/\r\n?|\n/)) {
    if (!line.trim()) continue;
    const m = pattern.exec(
      line.slice(0, 300).replace(/[\u200e\u200f\ufeff\u202a-\u202e\u2066-\u2069]/g, ""),
    );
    if (!m) {
      unmatched++;
      continue;
    }
    let h = +m[5];
    if (+m[6] > 59 || +(m[7] || 0) > 59 || h > 23 || (m[8] && (h > 12 || h < 1))) {
      unmatched++;
      continue;
    }
    if (m[8]) h = (h % 12) + (m[8][0].toLowerCase() === "p" ? 12 : 0);
    stamps.push({ a: +m[2], b: +m[3], c: +m[4], yearFirst: m[2].length === 4, h });
    if (stamps.length > 200000) throw Error("Choose an export with up to 200,000 messages.");
  }
  if (!stamps.length)
    throw Error("No supported messages found. Choose a plain UTF-8 WhatsApp .txt export.");
  return { stamps, unmatched };
}
function timeline({ stamps, unmatched }, order = "auto") {
  const dmy = stamps.some((s) => !s.yearFirst && s.a > 12 && s.b <= 12);
  const mdy = stamps.some((s) => !s.yearFirst && s.b > 12 && s.a <= 12);
  if (dmy && mdy && order === "auto")
    throw Error("Mixed date formats. Choose one date order and check skipped rows.");
  const chosen = order === "auto" ? (mdy ? "mdy" : "dmy") : order;
  const ambiguous = order === "auto" && !mdy && !dmy && stamps.some((s) => !s.yearFirst);
  const events = [];
  let invalid = 0;
  for (const { a, b, c, yearFirst, h } of stamps) {
    let [y, m, d] = yearFirst ? [a, b, c] : chosen === "dmy" ? [c, b, a] : [c, a, b];
    if (y < 100) y += 2000;
    const t = new Date(Date.UTC(y, m - 1, d));
    if (
      y < 1900 ||
      y > 2199 ||
      m < 1 ||
      m > 12 ||
      t.getUTCMonth() !== m - 1 ||
      t.getUTCDate() !== d
    ) {
      invalid++;
      continue;
    }
    events.push({ day: Math.floor(t.getTime() / 86400000), week: (t.getUTCDay() + 6) % 7, h });
  }
  if (!events.length) throw Error("No valid dates. Try another date order.");
  return { events, invalid, unmatched, ambiguous, chosen };
}
function summarize(events, range = 0) {
  if (!events.length) throw Error("No events.");
  const end = events.reduce((n, e) => Math.max(n, e.day), -Infinity);
  const cells = Array.from({ length: 7 }, () => Array(24).fill(0)),
    days = new Set(),
    hours = Array(24).fill(0);
  let count = 0;
  for (const { day, week, h } of events) {
    if (range && day <= end - range) continue;
    cells[week][h]++;
    hours[h]++;
    count++;
    days.add(day);
  }
  let best = 0,
    current = 0,
    prev;
  for (const day of [...days].sort((a, b) => a - b)) {
    current = prev === day - 1 ? current + 1 : 1;
    prev = day;
    best = Math.max(current, best);
  }
  const weekdays = cells.map((row) => row.reduce((a, b) => a + b, 0));
  return {
    count,
    activeDays: days.size,
    longestStreak: best,
    peakHour: hours.indexOf(Math.max(...hours)),
    peakWeekday: weekdays.indexOf(Math.max(...weekdays)),
    weekdays,
    cells,
  };
}
if (typeof module !== "undefined") module.exports = { scan, timeline, summarize };
