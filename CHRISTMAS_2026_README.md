# Christmas 2026 drop-in release

Source: current GitHub main (November Thanksgiving and preorder repair overlays match the current files inspected); live Uber Eats menu checked Dec 6, 2026. No worker or Cloudflare configuration changes. No AI imagery. Four uploaded original photographs optimized for the site. Gingerbread photo mapping is visually inferred: IMG_3689 is the dark, crackled sugar-coated cookie; verify label in preview. Unused photos remain in the original ZIP.

Christmas direct preorder prices, available pickup dates/hours, assortments and cutoff were not provided. Website requests preferred dates and quantities without promising availability or pricing. The promotional sunset is December 26 at midnight Central, not a customer pickup deadline. If capacity fills, set enabled: false in src/data/christmas.ts and rebuild/deploy. Thanksgiving page is closed and noindexed; removed from sitemap; existing URL still works.

## Install
Extract directly into the existing project root (merge src, public and tests). Run in VS Code PowerShell:

```powershell
node --test tests/local-import-integrity.test.mjs tests/seo-seasonal-regression.test.mjs tests/thanksgiving-campaign.test.mjs tests/preorder-delivery.test.mjs tests/christmas-campaign.test.mjs
if ($LASTEXITCODE -ne 0) { throw 'Tests failed; do not deploy' }
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed; do not deploy' }
npm.cmd run preview:cloudflare
```

Preview homepage, /menu/, /christmas-preorders/, /preorder/?holiday=christmas, /thanksgiving-preorders/, /preorder/?holiday=thanksgiving, /cinnamon-rolls-austin/, /cookies-austin/, /sitemap.xml. Test desktop/mobile and submit a local simulated request (existing .dev.vars PREORDER_DEV_MODE="simulate"; no real email). Confirm Christmas request does not lock the date or claim a price. Stop preview Ctrl+C. Stage only release paths, inspect status, commit, push. After Cloudflare deploy succeeds, send a clearly labeled LIVE test request and confirm bakery inbox receipt. Request indexing for /christmas-preorders/ and share from Google Business Profile and Instagram. Existing sitemap URL remains unchanged.

## Publish after preview passes

```powershell
git add src tests public/christmas-photo-og.jpg CHRISTMAS_2026_README.md
git status
git diff --cached --stat
git commit -m "Launch Christmas 2026 pre-orders and seasonal menu"
if ($LASTEXITCODE -ne 0) { throw 'Commit failed; do not push' }
git push origin main
```

Validation in preparation environment: 26/26 tests passed (SEO, historical retirement, Christmas content, client prefill fixture, simulated and mocked email delivery). Full repository import-integrity test and Astro build must be run locally; the current source was reconstructed from prior release overlays and checked against GitHub, not a complete installed checkout. Worker, Cloudflare secrets, DNS, ratings and dependencies are not changed.
