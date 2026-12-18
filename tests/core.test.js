const test = require("node:test");
const assert = require("node:assert/strict");
const { scan, timeline, summarize } = require("../core");
const example = require("node:fs").readFileSync("examples/sample.txt", "utf8");
const stats = (s, r = 0) => summarize(timeline(scan(s)).events, r);
test("bilingual example", () => {
  const s = stats(example);
  assert.equal(s.count, 6);
  assert.equal(s.activeDays, 3);
  assert.equal(s.longestStreak, 2);
});
test("Android 24-hour format", () =>
  assert.equal(stats("25/12/24, 13:50 - A: Hello").peakHour, 13));
test("iOS direction marks, narrow spaces and midnight", () =>
  assert.equal(
    stats("\u200e[12/31/2024, 12:04:55\u202fAM] Name: Test").peakHour,
    0,
  ));
test("12 noon", () =>
  assert.equal(stats("31.12.2024, 12:11 p.m. - A: hello").peakHour, 12));
test("year-first syntax", () =>
  assert.equal(stats("2026-11-12, 18:02 - A: text").peakWeekday, 3));
test("unmatched lines are counted separately", () => {
  const t = scan(
    "31/10/25, 10:20 - A: Hello\nline two\n31/10/25, 11:00 - A left",
  );
  assert.equal(t.stamps.length, 1);
  assert.equal(t.unmatched, 2);
});
test("ambiguous dates require review", () => {
  const data = scan("03/04/26, 09:55 - A: Hi");
  assert.equal(timeline(data).ambiguous, true);
  assert.notEqual(
    timeline(data, "dmy").events[0].day,
    timeline(data, "mdy").events[0].day,
  );
});
test("conflicting date orders", () =>
  assert.throws(
    () => timeline(scan("31/10/26, 10:10 - A: Hi\n10/31/26, 10:10 - A: Hi")),
    /Mixed/,
  ));
test("impossible dates and times", () => {
  assert.throws(() => stats("29/02/25, 10:20 - A: Bad"));
  assert.throws(() => stats("29/02/24, 24:65 - A: Bad"));
});
test("last seven calendar days include final day", () => {
  const a =
    "14/07/26, 09:55 - A: Hi\n15/07/26, 09:55 - A: Hi\n21/07/26, 09:55 - A: Hi";
  assert.equal(stats(a, 7).count, 2);
});
test("no sender names, bodies or actual dates in report", () => {
  assert.doesNotMatch(JSON.stringify(stats(example)), /Rana|Ali|train|2026/);
  assert.doesNotMatch(JSON.stringify(scan(example)), /Rana|Ali|train/);
});
test("all cells add up to the total", () => {
  const s = stats(example);
  assert.equal(
    s.cells.flat().reduce((a, b) => a + b, 0),
    s.count,
  );
});
test("CLI handles stdin", () => {
  const r = require("node:child_process").spawnSync(
    process.execPath,
    ["cli.js", "-"],
    { input: example, encoding: "utf8" },
  );
  assert.equal(r.status, 0);
  assert.equal(JSON.parse(r.stdout).count, 6);
});
