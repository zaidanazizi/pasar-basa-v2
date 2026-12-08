# Browser validation

Build the app with `npm run build`, then run `npm run preview` in one terminal. Use a local Chrome installation and an available Playwright package. The scripts resolve `playwright` by default. Set `PASAR_BASA_PLAYWRIGHT` to the directory of an existing Playwright or Playwright Core installation if needed.

In PowerShell, set `PASAR_BASA_QA_URL` if preview uses a port other than 4173. The AR expansion, target compiler, and journey checks read the three original marker PNGs from `PASAR_BASA_MARKER_DIR` and the four R12.5 marker PNGs from `docs/reviews/r12.5/markers/`.

```powershell
$env:PASAR_BASA_QA_URL = 'http://127.0.0.1:4173'
$env:PASAR_BASA_MARKER_DIR = 'C:/path/to/original/assets/markers'
node scripts/check-assessment-unit.mjs
node scripts/check-ar-expansion.cjs
node scripts/check-polish.cjs
node scripts/check-assessment.cjs
node scripts/check-journey.cjs
node scripts/check-final-qa.cjs
```

To recompile `public/assets/ar/targets.mind` from all 7 marker cards using the installed `mind-ar@1.2.5` compiler:

```powershell
$env:PASAR_BASA_MARKER_DIR = 'C:/path/to/original/assets/markers'
node scripts/compile-ar-targets.cjs
```

Screenshots go to ignored `test-results/`. These checks use browser automation and simulated camera input.
