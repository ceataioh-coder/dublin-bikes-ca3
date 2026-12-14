# CA3 final submission checklist — Dublin Bikes

**Deadline shown in the brief:** 23:59, Thursday 17 December 2026.

This package contains draft written components and the working code. It is not yet a complete submission because the public services have not been connected and published, the eight live tool tests have not been run, and the reflection must be written by the student without AI.

## Required before upload

- [ ] Replace the cover-page placeholders with your own name and student number.
- [ ] Confirm the actual date you downloaded the June 2026 CSV and update the source record if needed.
- [ ] Upload `Station_Inputs_and_Policy.xlsx` to Google Drive and open it as Google Sheets.
- [ ] Publish the `StationInputs` tab as CSV and check that it opens without requiring a Google login.
- [ ] Share the Google Sheet with `victor.delrosal@ncirl.ie` as Viewer.
- [ ] Create your Gemini API key. Never paste the key into ChatGPT, GitHub, a screenshot or a file.
- [ ] Deploy `tool/worker.js` and `tool/policy.mjs` as a Cloudflare Worker. Put `GEMINI_API_KEY` in Worker Secrets. Set `SHEET_CSV_URL`, `ALLOWED_ORIGIN`, `GBFS_URL` and `GEMINI_MODEL` as Worker variables.
- [ ] Replace the placeholder in `tool/config.js` with the public Worker URL. This URL is not a secret.
- [ ] Publish `tool/index.html`, `tool/config.js` and `tool/policy.mjs` on GitHub Pages. Keep `worker.js` out of the browser execution path; it is deployed separately as the Worker.
- [ ] Set the Worker's `ALLOWED_ORIGIN` to your actual GitHub Pages origin and redeploy.
- [ ] Open the GitHub Pages link on a second device / private browser and confirm it works without the marker having an API key.
- [ ] Run all eight live tests in `docs/test_log.csv`. Record actual answers, mark Match / Not match and take screenshots. The 17 passing Node tests (16 policy unit tests and one mocked Worker integration test) are not replacements for the eight live end-to-end tests.
- [ ] Independently compare one live value and timestamp with the GBFS source in your browser.
- [ ] Replace the mock example on slide 7 with a genuine live-tool screenshot (or show the page and test evidence if it only runs locally, explaining the issue as permitted by the brief).
- [ ] Write your own 300–500 word reflection, without AI, and replace the reflection placeholder page.
- [ ] Update the cover with the actual GitHub Pages link, Google Sheet link and AI provider.
- [ ] Export/merge the final PDF and working ZIP. Use the required naming pattern with your student number.
- [ ] Keep the GitHub Pages site and Google Sheet live until marks are released.

## Fictional modelling assumptions

The one-van capacity of 20 bikes per morning shift and the 8-bike per-station delivery cap are fictional coursework assumptions. They are not published operational facts about Dublin Bikes or its contractor. Replace them if you obtain verified operational values; otherwise label them as assumptions everywhere they appear.

## Main data limits to keep visible

The June 2026 file has 606,511 rows and 15 columns; 606,510 active rows remain after the stated active-status filter. It covers one month and contains asynchronous station stock snapshots, not individual journeys, customer attempts or lost rentals. 29,935 active records (4.94%) do not reconcile bikes plus free docks to the listed capacity and are flagged, not corrected. Station 30 has incomplete coverage and is excluded from peer rankings.
