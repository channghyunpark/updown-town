# Up-Down Town v35 — Parent report

v35 adds a local parent report to v34's multiple-choice learning flow. v34 remains available unchanged.

## Use

```sh
npm run build:v35
npm run dev -- --port 5174
```

Open `http://localhost:5174/archive/legacy-html/public/up_down_town_ui_v35.html`.

After a round, select **Parent report** on the result screen. After the final round, use **For grown-ups**. Both open the same scrollable preview.

- **Save PDF / Print** opens a printable report and the browser's print dialog. Save it as a PDF using that dialog.
- **Download HTML** saves a self-contained report that can be reopened and printed later, without the app or AI server.

The standalone `archive/legacy-html/public/up_down_town_ui_v35.html` also supports report export. Its coach uses prepared questions, and the parent report works without an AI connection.

## Recorded evidence

The report includes settled holdings and trades, predictions and company prices, the clue explicitly selected before the result, submitted multiple-choice answers, actual question wording and follow-up explanations, and an explicitly chosen next plan. Each question and explanation identifies its AI or prepared source.

Unsubmitted choices, implicit plan defaults and unsettled rounds are excluded. Skipped answers and missing follow-up explanations remain unrecorded. Earlier rounds keep their own snapshots after later trading. The overview describes observed choices and offers discussion prompts; it does not infer personality or learning ability from investment gains or prediction matches.

Data stays in the current game on this device. Export before starting a new game; restarting clears the report. The parent report sends no additional data to the coach API and excludes hardware card IDs and API credentials.

## Implementation and checks

- `report.js` records settled snapshots, committed answers and explicit plans, then connects preview and export actions.
- `shared/v35Report.mjs` calculates and renders the report without changing game state.
- `report.css` styles the application preview and A4 print output with the existing palette.
- `build.mjs` builds v34, then adds the report to a separate v35 HTML file. `npm run build:v35` generates both files in the archive.

`npm test` covers data integrity, missing answers, provenance and escaping. With the development server running, `node prototypes/v35/check-browser.mjs` checks the complete flow, real HTML download, printable PDF output, restart and an iPad-sized landscape viewport. It uses controlled AI responses; the exported sample is explicitly labeled as scripted play. Set `BROWSER_PATH` for another Chromium executable.

Reports: `output/v35-browser-check.json` and `output/UpDownTown_Parent_Report_Sample.pdf`. Browser viewport tests do not replace checking print/share controls on a physical iPad.
