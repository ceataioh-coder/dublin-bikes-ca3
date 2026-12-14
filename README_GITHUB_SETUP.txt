DUBLIN BIKES CA3 - GITHUB PAGES FRONT-END FILES

Upload the CONTENTS of this folder to the ROOT of a new PUBLIC GitHub repository.
Do not upload this folder as a nested folder.

Expected repository structure:
  .nojekyll
  index.html
  config.js
  README_GITHUB_SETUP.txt
  summary/station_summary.csv

The GitHub Pages entry file is index.html at the repository root.
The historical summary will be available at:
  https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/summary/station_summary.csv

IMPORTANT:
- config.js currently contains a placeholder backend URL. The live page will not make decisions until the backend URL has been configured.
- The current frontend source is wired to the Cloudflare Worker API (POST /api/decision). If choosing Google Apps Script instead, the frontend must be adapted before it is considered functional.
- Never upload API keys, secrets, the full raw historical CSV, or private account credentials to GitHub.
- GitHub Pages is public. Review every file before uploading.
- This bundle is the static website and summary only; it is not the backend and does not by itself make the tool live.

After upload:
1. Repository Settings > Pages.
2. Build and deployment > Source: Deploy from a branch.
3. Branch: main; Folder: /(root); Save.
4. Open the published site and the summary CSV URL to confirm both are public.
