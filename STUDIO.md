# CUST-06 · Excel EV Studio

Open /ev_studio after migration and build. Drag to rotate the 3D model or use the arrow keys. Save GLB exports your selected model, finish and fitted accessories. No recall patch is needed.

The catalogue reads generic INR Standard Selling rates for enabled sales items at their stock UOM. Missing optional spares remain unavailable. The optional seed_accessories command creates missing accessory Items in Vehicle Accessories and Standard Selling prices for a top box with rack (₹4,990), backrest (₹1,490), cognac seat cover (₹1,190) and floor mat (₹690). It skips existing rows, disabled items and items with selling switched off. Do not run it on production.

A signed-in user requests a draft quotation using the account email. The server rechecks prices and links a Lead, Quotation and optional pending EV Test Ride in EV Configuration. No quotation is submitted and no stock is reserved. Paint is a preference recorded on the configuration and quotation line, not a stock variant. The recommendation compares price, power or capacity. Calculator inputs are editable estimates.

## Evaluation

1. Select Prime, Ocean and top box + rack. With the optional demo rate the subtotal should be ₹1,24,989.
2. Choose Test ride, enter demo contact details and select tomorrow at an available time. Send once.
3. As Administrator, open EV Configuration and follow the links. Expect the Prime demo scooter, a Pending ride and a draft Lead quotation with both lines.
4. Reopen the same date and model. The selected slot should be gone. The City demo has a separate schedule.
5. Check a quote without a ride. The same email should reuse its Lead. A missing rate disables the affected selection. If a submission fails, inspect the error before retrying.

## Handoff

Keep the same bench, site and app. Preserve all Day 1 files and the working Day 2 dealer UI. Only the studio files and the EV Configuration DocType are new. Check git status and remotes before staging. Use a separate Day 2 repository. Never push to the Day 1 remote. Before public use, review site permissions, account verification, business hours, rate limits, taxes, consent and the fixed demo vehicle IDs with the business.
