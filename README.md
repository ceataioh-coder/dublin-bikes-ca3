# CA3 - Dublin Bikes Morning Rebalancing Decision Support

## Project decision
At 07:00 on weekdays, an operations supervisor at a typical contracted bike-share operator prioritises which Dublin Bikes stations should receive bikes, using June 2026 station history and the current station-status feed.

## What is in this project
- `data/dublin-bikes_station_status_062026.csv` - full historical CSV as downloaded from the public Dublin Bikes dataset.
- `analysis/analyse_dublin_bikes.py` - repeatable analysis of the complete file.
- `analysis/output/` - full analysis outputs, including weekday/hour patterns, quality checks, insight register, controlled-change test and independent check.
- `summary/station_summary.csv` - separate one-row-per-station historical summary computed from the full file; the Worker reads this separately from the Google Sheet.
- `Station_Inputs_and_Policy.xlsx` - Google Sheet starter workbook for station inputs, resources, constraints, notes and rehearsal overrides. Historical metrics are deliberately kept in the separate summary CSV.
- `tool/index.html` - GitHub Pages front end.
- `tool/worker.js` - Cloudflare Worker: fetches published Sheet CSV, separate stored summary CSV and live GBFS source, joins on station_id, applies deterministic policy, and calls Gemini server-side.
- `tool/policy.mjs` - deterministic allocation rules.
- `tests/policy.test.mjs` - sixteen automated policy tests.
- `tests/worker.test.mjs` - mocked Worker integration test covering the three inputs, RFC3339 timestamps and AI explanation flow.
- `docs/` - source, policy, case study, memo and handover materials.

## Re-run the historical analysis
From the project root:

```bash
python -m pip install pandas numpy
python analysis/analyse_dublin_bikes.py data/dublin-bikes_station_status_062026.csv
```

The script processes the full file. It filters only to rows where `is_installed=True` and `is_renting=True`, leaving 606,510 active rows (from 606,511 original rows). The 100,000-row condition is still met after this filter.

## Test the policy code

```bash
node --test tests/*.test.mjs
```

The 17 local tests comprise 16 policy tests plus one mocked Worker integration test. They verify policy branches, timestamp formats, missing/stale live values, the two rehearsal overrides and the three-source request flow. They are not a substitute for the eight live end-to-end questions that must be completed after deployment.

## Important interpretation
The historical file consists of asynchronous station availability observations. It does not record individual customers, trips not made, or unmet demand. The tool therefore makes stock-availability recommendations, not demand forecasts. A Sheet note beginning `HOLD:` blocks delivery and sends the station for supervisor review; other notes are display-only. The 20-bike van limit and 8-bike per-station delivery cap are fictional coursework assumptions and must be clearly labelled as such.
