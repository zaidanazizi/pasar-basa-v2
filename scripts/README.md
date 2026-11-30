# Browser validation

Build the app with `npm run build`, then run `npm run preview` in one terminal. Use a local Chrome installation and an available Playwright package. The scripts resolve `playwright` by default. Set `PASAR_BASA_PLAYWRIGHT` to the directory of an existing Playwright or Playwright Core installation if needed.

In PowerShell, set `PASAR_BASA_QA_URL` if preview uses a port other than 4173. The journey check also needs the three original marker PNGs in a local directory. It reads them to simulate camera input in Chrome.

```powershell
$env:PASAR_BASA_QA_URL = 'http://127.0.0.1:4173'
$env:PASAR_BASA_MARKER_DIR = 'C:/path/to/original/assets/markers'
node scripts/check-polish.cjs
node scripts/check-journey.cjs
```

Screenshots go to ignored `test-results/`. These checks use browser automation and simulated camera input.
