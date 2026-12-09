# Up-Down Town v34

v34 extends the uploaded v33 prototype with a text and touch learning loop. The existing English theme, investment rules and onboarding are retained.

1. Finish an investment and optionally select the clue used: shop news, town mood, or unsure.
2. Watch the market result and open **Reflect with Momo**.
3. Answer two multiple-choice questions. Momo responds to the selected answer and gives a short recap. Reflection can be skipped.
4. The following round recalls the earlier explicit clue for that company. Memories stay within the current game; restarting clears them.

## Run

From the project root:

```sh
npm run build:v34
npm run dev -- --port 5174
```

Open `http://localhost:5174/archive/legacy-html/public/up_down_town_ui_v34.html`.

For an iPad on the same Wi-Fi, use the computer's network address shown by Vite and the same HTML path. Landscape orientation is recommended. The server must remain running.

`GEMINI_API_KEY` and optional `GEMINI_MODEL` belong in the server's `.env.local`. They are never embedded in the HTML. When AI is unavailable, the screen labels its **Prepared question** fallback. Opening the HTML directly also uses prepared questions and requires no server.

## Implementation

- `archive/legacy-html/prototypes/v34/source-v33.html`: unchanged source snapshot.
- `learning.js` / `learning.css`: additive screens and navigation.
- `build.mjs`: generates `archive/legacy-html/public/up_down_town_ui_v34.html` and extracts its game rules into `shared/v34-rules.json`.
- `shared/v34Coach.mjs`: validates game outcomes, derives bounded learning facts and supplies prepared questions.
- `server/v34-coach.mjs`: generates question wording and feedback from those facts and the child's selected answers. Choices come from the game; AI cannot alter prices, holdings, balances or XP.

No names, card IDs, audio or free-form child text are sent to the coach endpoint. Existing v33 hardware commands are unchanged.

## Verification

`npm test` includes the v34 server contract and legacy regression tests. `npm run build:v34` regenerates the archived prototype.

With the development server running, `node prototypes/v34/check-browser.mjs` checks the complete learning flow with controlled AI responses, including skipping, stale-request cancellation, unchanged finances, restart, standalone fallback, and an iPad-sized landscape viewport. Set `BROWSER_PATH` to a Chromium executable if the default local browser path is unavailable. Reports are written to `output/v34-browser-check.json`; screenshots go to `docs/exhibition/previews/v34-*.png`. A browser viewport check does not replace a physical iPad Safari check.
