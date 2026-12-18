"use strict";
const $ = (id) => document.getElementById(id);
function notice(message = "") {
  $("notice").textContent = message;
  $("notice").hidden = !message;
}
function download(name, data, type = "text/plain;charset=utf-8") {
  const el = document.createElement("a");
  el.href = URL.createObjectURL(new Blob([data], { type }));
  el.download = name;
  document.body.append(el);
  el.click();
  el.remove();
  setTimeout(() => URL.revokeObjectURL(el.href), 30000);
}
function textNode(tag, text, cls = "") {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  return el;
}
$("open").onclick = () => $("file").click();
function busy(active) {
  $("demo").disabled = active;
  $("open").disabled = active;
  document.body.dataset.ready = active ? "no" : "yes";
}
async function task(fn) {
  if ($("open").disabled) return;
  busy(true);
  notice();
  try {
    await fn();
  } catch (e) {
    notice(e.message || "Could not read this file.");
  } finally {
    busy(false);
  }
}
$("file").onchange = () => {
  const files = [...$("file").files];
  $("file").value = "";
  if (files.length) task(() => loadFiles(files));
};
$("demo").onclick = () => task(demo);

const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const palette = ["#f0ebf4", "#e2d2f7", "#c4a4eb", "#a470dc", "#8041be", "#562281"];
const hour = (h) => String(h).padStart(2, "0") + ":00";
const narrow = matchMedia("(max-width:750px)");
let data,
  summary,
  marked,
  mode = "auto",
  sample = false;
const color = (n, max) => palette[n ? Math.ceil((n / max) * 5) : 0];
function draw() {
  const max = Math.max(...summary.cells.flat()),
    width = narrow.matches ? 12 : 24;
  $("map").replaceChildren();
  marked = null;
  let peak;
  for (let from = 0; from < 24; from += width) {
    $("map").append(textNode("span", width === 12 ? (from ? "PM" : "AM") : ""));
    for (let h = from; h < from + width; h++)
      $("map").append(textNode("span", h % 3 === 0 ? String(h).padStart(2, "0") : ""));
    for (const [d, row] of summary.cells.entries()) {
      $("map").append(textNode("span", names[d]));
      for (let h = from; h < from + width; h++) {
        const count = row[h],
          button = document.createElement("button");
        const label =
          names[d] + " " + hour(h) + " · " + count + " message" + (count === 1 ? "" : "s");
        button.style.backgroundColor = color(count, max);
        button.setAttribute("aria-label", label);
        button.title = label;
        button.onclick = () => {
          marked?.setAttribute("aria-pressed", "false");
          marked = button;
          button.setAttribute("aria-pressed", "true");
          $("hover").textContent = label;
        };
        if (!peak && count === max) peak = button;
        $("map").append(button);
      }
    }
  }
  peak?.click();
}
function display(t) {
  summary = summarize(t.events, +$("range").value);
  $("source").textContent = sample ? "Demo · Studio team" : "Local export";
  $("stats").replaceChildren();
  $("days").replaceChildren();
  for (const [key, value] of [
    ["Messages", summary.count.toLocaleString()],
    ["Active days", summary.activeDays],
    ["Longest streak", summary.longestStreak + (summary.longestStreak === 1 ? " day" : " days")],
    ["Peak hour", hour(summary.peakHour)],
  ]) {
    const el = document.createElement("div");
    el.append(textNode("small", key), textNode("b", value));
    $("stats").append(el);
  }
  summary.weekdays.forEach((n, i) => {
    const row = document.createElement("div"),
      track = document.createElement("i"),
      fill = document.createElement("b");
    fill.style.width = (100 * n) / Math.max(...summary.weekdays) + "%";
    track.append(fill);
    row.append(textNode("small", names[i]), track, textNode("small", n.toLocaleString()));
    $("days").append(row);
  });
  $("parse").textContent =
    (t.ambiguous ? "Ambiguous dates. Assuming day / month. Check the date order above. " : "") +
    t.unmatched +
    " unmatched lines · " +
    t.invalid +
    " invalid dates · Times as written in the export";
  draw();
}
function load(text, isDemo = false) {
  if (text.length > 16000000) throw Error("Choose a smaller text export.");
  const next = scan(text),
    timelineData = timeline(next, $("order").value);
  data = next;
  mode = $("order").value;
  sample = isDemo;
  $("range").value = "0";
  display(timelineData);
  notice();
}
async function loadFiles(files) {
  if (files[0].size > 16000000) throw Error("Use a text export under 16 MB.");
  load(await files[0].text());
}
function demo() {
  let seed = 54;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const rows = [];
  for (let i = 0; i < 56; i++) {
    const d = new Date(Date.UTC(2026, 9, 1 + i));
    if (i % 17 === 7) continue;
    for (let h = 0; h < 24; h++) {
      const scale =
        (h < 7 ? 0.4 : h < 10 ? 5 : h < 16 ? 8 : h < 18 ? 5 : h < 22 ? 12 : 4) *
        (d.getUTCDay() === 0 ? 0.45 : 1);
      const n = Math.floor((random() * 1.65 + 0.05) * scale);
      for (let j = 0; j < n; j++)
        rows.push(
          d.getUTCDate() + "/" + (d.getUTCMonth() + 1) + "/26, " + hour(h) + " - Member: Demo",
        );
    }
  }
  $("order").value = "auto";
  load(rows.join("\n"), true);
}
for (const color of palette) {
  const el = document.createElement("i");
  el.style.background = color;
  $("legend").append(el);
}
function adjust() {
  try {
    const t = timeline(data, $("order").value);
    mode = $("order").value;
    display(t);
    notice();
  } catch (e) {
    $("order").value = mode;
    notice(e.message + " Previous order retained.");
  }
}
$("order").onchange = adjust;
$("range").onchange = adjust;
narrow.addEventListener("change", () => {
  if (summary) draw();
});
$("paste").onclick = () => $("dialog").showModal();
$("cancel").onclick = () => $("dialog").close();
$("dialog").onclose = () => {
  $("data").value = "";
  $("error").hidden = true;
};
$("run").onclick = () => {
  try {
    load($("data").value);
    $("dialog").close();
  } catch (e) {
    $("error").textContent = e.message;
    $("error").hidden = false;
  }
};
$("csv").onclick = () => {
  const rows = ["weekday,hour,messages"];
  summary.cells.forEach((row, d) => row.forEach((n, h) => rows.push([names[d], h, n].join(","))));
  download("hours.csv", rows.join("\r\n"), "text/csv");
};
$("share").onclick = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 1400;
  canvas.height = 960;
  const g = canvas.getContext("2d"),
    max = Math.max(...summary.cells.flat());
  function label(x, y, v, size, c = "#241939") {
    g.fillStyle = c;
    g.font = "600 " + size + "px Arial,sans-serif";
    g.fillText(v, x, y);
  }
  g.fillStyle = "#faf7f4";
  g.fillRect(0, 0, 1400, 960);
  label(70, 86, (sample ? "Sample · " : "") + "Chattempo", 34, "#6734ad");
  label(70, 178, summary.count.toLocaleString() + " messages", 65);
  label(
    70,
    239,
    summary.activeDays +
      " active days   /   " +
      summary.longestStreak +
      "-day streak   /   Peak hour " +
      hour(summary.peakHour),
    32,
  );
  for (let h = 0; h < 24; h += 3) label(166 + 48 * h, 331, hour(h), 24);
  summary.cells.forEach((row, i) => {
    label(67, 389 + i * 65, names[i], 26);
    row.forEach((n, h) => {
      g.fillStyle = color(n, max);
      g.fillRect(166 + h * 48, 350 + i * 65, 41, 56);
    });
  });
  label(
    70,
    888,
    $("range").selectedOptions[0].textContent + "   ·   Darker squares mean more messages",
    26,
    "#675c70",
  );
  canvas.toBlob((blob) => {
    if (blob) download("chat-activity.png", blob, "image/png");
    else notice("Image export failed. Try CSV.");
  });
};
$("demo").click();
