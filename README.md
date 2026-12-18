# Chattempo

[**Open the live demo**](https://chattempo-nadir.nadyi-s-0679.chatgpt.site) · [Mobile screenshot](docs/mobile.png) · [Sample text export](examples/sample.txt) · [MIT](LICENSE)

Which hours are busiest in your group chat? Explore a WhatsApp text export as a weekday-by-hour heatmap. The chart, PNG and CSV show counts without participant names or message text.

![Chattempo heatmap and weekday totals for a fictional studio team](docs/desktop.png)

## Try it

1. Open the built-in simulated conversation. Tap any square to inspect the combined count for that weekday and hour.
2. Choose the last 7, 30 or 90 days. Each window ends on the latest recognized message date in the file.
3. Open the [six-message example](examples/sample.txt) to check the parser. It has three active days and a two-day streak.
4. For your own data, export a WhatsApp chat without media. If you get a ZIP, extract the UTF-8 text file. Choose **Open chat file** or **Paste text**.
5. Check the date order and skipped lines. A date like 03/04 can mean March 4 or April 3. When dates are ambiguous, the app starts with day first and displays a warning.

Use **Save PNG** for a shareable chart or **Export CSV** for all 168 weekday-hour combinations. Counts and routines can still reveal personal details. Review before sharing.

## Offline and command line

Open `index.html` in a modern browser, or use Node.js 22 or 24 from the repository directory. Neither path requires an API key or dependency install.

```sh
node cli.js examples/sample.txt dmy 7 > summary.json
node --test
```

Use `-` to read stdin. The second argument is `auto`, `dmy` or `mdy`. The third is `0` for all dates or `7`, `30` or `90`. The summary goes to stdout and parser diagnostics go to stderr. Bad input returns code 2.

## Parser scope

- Recognizes common numeric Android and iPhone headers, year-first dates, optional seconds, 24-hour time and English AM/PM. Two-digit years map to 2000–2099. Times are used as written.
- Counts sender-prefixed headers. Unmatched continuation lines, system events and unsupported formats may be skipped. Text that mimics a header can be misclassified. A count is an estimate of recognized entries.
- Tied peak hours choose the earliest hour. Date windows use calendar days, including empty days.
- The browser file limit is 16 MB. The parser accepts at most 200,000 candidate timestamps. Only timestamps are kept for filtering after parsing.

Independent project by Nadir Nawaz. No affiliation with WhatsApp or Meta.

[Contributing](CONTRIBUTING.md) · [Privacy](SECURITY.md) · [Release notes](CHANGELOG.md) · [MIT](LICENSE)
