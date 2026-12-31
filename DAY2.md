# Excel EV • Day 2

Same site, app and Excelev module. This patch adds files only. It depends on the Day 1 EV VIN Mapping and ERPNext v16. Use a test site and fictional buyers.

## Apply from WSL

Save ExcelEV-Day2.patch in your Windows Downloads folder. From your bench terminal run the following. If you have several Windows accounts, use the exact file path instead of the wildcard. Start from your clean Day 1 checkout.

```bash
cd ~/obsidion-bench/apps/excelev
git status --short
git switch -c day2
git apply --check /mnt/c/Users/*/Downloads/ExcelEV-Day2.patch && git apply --index /mnt/c/Users/*/Downloads/ExcelEV-Day2.patch
git diff --cached --stat
python3 -m unittest discover -s tests -p test_ev_day2.py
cd ~/obsidion-bench
bench --site excelev.localhost backup
bench --site excelev.localhost migrate
bench build --app excelev
bench --site excelev.localhost clear-cache
```

Restart the existing bench start process and hard-refresh. If a command fails, stop at that command. Do not reapply a successful patch.

## CUST-04 • Retail handover

1. Sign in as Administrator. Search EV Dealer Access and add a record. Choose a named test user, dealer Customer, and Excel EV Pvt Ltd. Enable access. For the demo, use 36, 24 and 12 months for battery, motor and controller. Administrator can be mapped for a quick local test. Use a separate Website User for the dealer isolation demonstration.
2. Verify EV VIN Mapping for the selected scooter points to a submitted Manufacture entry. The scooter must be in available stock for dispatch. Prepare a submitted ERPNext Delivery Note to the same dealer using the exact VIN. A Sales Invoice alone is outside this version. Check the Serial No status is Delivered.
3. Sign in as the mapped user and open /ev_dealer on the same site. Select Register sale, enter a test buyer, retail invoice number and date from delivery through today. Submit once. Open Warranty records and print the certificate with Save as PDF.
4. Verify the dealer cannot register someone else's delivery or repeat the VIN. A return before registration removes eligibility. After activation, returns, resale, cancellation and policy exceptions need separate review. This version records the invoice number only and allows one registration per VIN. Expiry is inclusive.

## CUST-05 • Component service

1. As Stock Manager or System Manager, select a compatible unused spare. For a demo battery, use an available BAT-CITY serial never mapped to a vehicle. Check the original registration, coverage and stock first.
2. In ERPNext make a standard Material Issue for that specific spare from its source warehouse. Submit on the service date. This posts stock. Use the evaluation company only. If a defective component is physically returned and receipted, keep its separate Material Receipt number.
3. Open EV Component Replacement. Select the submitted registration, Battery, service date, new serial, service type, reason and submitted Material Issue. The current serial and original coverage date come from the server. Return Receipt is optional. All linked stock entries must match the company, serial and service date. Save and submit.
4. Open a new replacement for the same registration. Verify the previous replacement is now current and the history shows both serials. The original VIN Mapping stays unchanged. Replacement keeps the original expiry. A wrong issue, expired warranty request or reused serial is blocked. Chargeable service records a classification only. It does not invoice.
5. A failed service validation does not reverse a separately submitted issue. Reconcile it in ERPNext. No automated return, accounting, claim approval or reversal is included.

## Publish only to a separate empty repository

Create an empty GitHub repository named Excel-EV-Day2 under SAMJENIL. Review the staged changes on day2. The new repository will include Day 1 history and all files needed for the same app. Leave origin untouched.

```bash
cd ~/obsidion-bench/apps/excelev
git branch --show-current
git diff --cached --stat
git commit -m "Add dealer warranty registration and component service history"
git remote add evaluation https://github.com/SAMJENIL/Excel-EV-Day2.git
git remote -v
git push -u evaluation day2:main
```
