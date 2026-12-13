# Aggie Simulator

Open-world UC Davis sandbox: bike the campus, pull 2 AM register heists on G Street, outrun TAPS and Davis PD, and gamble it all in the Silo speakeasy. Zero-build browser game (Three.js + vanilla ES modules).

**Play:** https://aggie-sim.vercel.app

## Run locally

```sh
node tools/serve.mjs --open   # recommended fast dev server (gzip + ETags + auto port/browser)
python3 -m http.server 8000   # alternative static server at http://localhost:8000
node tools/verify.mjs         # test gate
```

## Contributing

Read [AGENTS.md](AGENTS.md) for who owns which folders. Open a PR: it auto-merges once `verify`, `guard` and `smoke` pass, then deploys to production.
