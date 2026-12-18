"use strict";
const { scan, timeline, summarize } = require("./core");
const fs = require("node:fs");
try {
  const [file, order = "auto", range = "0"] = process.argv.slice(2);
  if (
    !file ||
    process.argv.length > 5 ||
    !["auto", "dmy", "mdy"].includes(order) ||
    !["0", "7", "30", "90"].includes(range)
  )
    throw Error("Usage: node cli.js chat.txt [auto|dmy|mdy] [0|7|30|90]");
  const t = timeline(scan(fs.readFileSync(file === "-" ? 0 : file, "utf8")), order);
  if (t.ambiguous) console.error("Ambiguous dates. Assuming day/month/year.");
  console.error(t.unmatched + " unmatched lines, " + t.invalid + " invalid dates.");
  console.log(JSON.stringify(summarize(t.events, +range), null, 2));
} catch (e) {
  console.error(e.code ? "Could not read file." : e.message);
  process.exitCode = 2;
}
