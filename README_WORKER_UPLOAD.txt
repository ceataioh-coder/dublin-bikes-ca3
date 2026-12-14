DUBLIN BIKES CA3 - WORKER SOURCE FILES

Upload all four files in this folder to the ROOT of the GitHub repository:
https://github.com/ceataioh-coder/dublin-bikes-ca3

Files:
- worker.js
- policy.mjs
- package.json
- wrangler.toml (replace the existing root wrangler.toml)

The root-level wrangler.toml is configured with main = "worker.js", so it matches this upload layout. The worker imports policy.mjs from the same folder.

Do NOT upload your Gemini API key. Add it later as a Cloudflare Worker secret named GEMINI_API_KEY.

The existing index.html and config.js remain at the repository root for GitHub Pages. After the Worker deploys, update config.js so workerUrl contains the actual Cloudflare Worker URL.
