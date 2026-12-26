# REIGN — Strong on your terms

A personal full-body fitness and wellness journal based on Conquer, with a midnight-blue and champagne-gold theme, a custom crown icon and the supplied motivational workout photo (cropped to the actual photograph; no retouching).

## Publish with GitHub Pages
1. Create a new repository named `REIGN` (separate from Conquer).
2. Extract this archive and upload the **contents** of the REIGN folder to the repository root, including `.nojekyll`. Do not upload the ZIP itself.
3. In the repository, open Settings → Pages. Choose Deploy from a branch, main, /(root), then Save.
4. Open the Pages URL on Lauren's iPhone in Safari, choose Share → Add to Home Screen.
5. Open once online to install the offline cache. Subsequent usage is available offline after the service worker has cached the files.

**Important photo privacy:** GitHub Pages is generally public, even for some private repositories. The bundled `hero.jpg` is the supplied personal photograph and will be accessible to anyone who can access the deployed files. Only deploy the image after obtaining Lauren's permission and considering the other people visible in it. If you prefer a public-safe deployment, replace `hero.jpg` with an image you are happy to share (retain the exact filename). The app does not upload logs or personal entries, but local storage is not encrypted or password protected. Never commit exported JSON or CSV files.

## Start and rhythm
- Default start date: Monday, December 28, 2026, matching the initial Conquer schedule. Change the start date in Program.
- Monday, Wednesday and Friday alternate full-body A/B/A and B/A/B. Tuesday and Thursday offer optional gentle mobility; weekends are rest days.
- The two full-body sessions use 5 movements and 1–2 light working sets as tolerated. Assisted pull-ups are optional in B.
- Allow roughly 30–50 minutes for warm-up, lifting with unrushed rests, and cool-down; finish earlier whenever needed. A two-minute rest countdown is optional and does not require restarting when it ends.
- The training plan is a template, **not a medical prescription**. For a known heart rhythm condition, get individualized clinician guidance before starting and follow any exercise and fluid limits. This app cannot diagnose symptoms or determine safe heart rates. If you have new or concerning symptoms, stop activity and seek medical guidance; call 911 for chest pain, fainting, severe breathlessness or a sudden racing heartbeat with dizziness.

Sources for general precautions:
- Mayo Clinic — https://www.mayoclinic.org/diseases-conditions/supraventricular-tachycardia/diagnosis-treatment/drc-20355249
- American Heart Association — https://www.heart.org/en/health-topics/cardiac-rehab/getting-physically-active/develop-a-physical-activity-plan-for-you

## Tracking and progression
- Log actual reps, weight, completed working sets and a 1–5 difficulty rating. For dumbbells use weight per hand. Compare only the same movement and equipment.
- Foundation mode repeats comfortable targets, or suggests scaling back. No increases until clinician clearance is self-attested in Program and Steady is selected.
- Steady mode may suggest a single additional rep or a small weight change (never both) after two comparable completed easy sessions with symptoms explicitly marked None, subject to clearance. This is a conservative logging heuristic, not a clinical recommendation. Optional pull-up suggestions never decrease assistance automatically.
- Training readiness, symptoms, total minutes, optional heart rate, gentle cardio minutes and notes can be recorded. Symptom entries suppress progression suggestions. Seek guidance before resuming exercise if symptoms occur.
- Monday weigh-in (optional), monthly clothing fitment, and Stats. No starting weight, targets or actual check-in records have been invented. Clothing size hints are 14/32 jeans and XL shirts; enter or correct and save the first check-in if desired.
- Band-assisted, machine-assisted and strict pull-up records are separate. Band color does not indicate a standard amount of assistance.
- Blue hydration meter with quick/custom entries, date history and undo; one US gallon (128 fl oz) is carried over as an adjustable tracking reference. It is not a required intake. Never force a fluid target, and follow clinician advice.

## Data and backups
REIGN uses its own local-storage key and cache, separate from Conquer. The installation's journal is stored in its current browser/device; there is no automatic sync, account, or backend. Export backups regularly from Program. JSON backup import replaces the current REIGN log, and accepts REIGN backups only. CSV is for review. Clearing browser data or changing devices may erase records. Weight is hidden from the Training dashboard by default; weight records are still readable in Stats.

The app is intended for GitHub Pages; it is not pre-published. You can also preview with a local static web server (e.g. `python3 -m http.server 8000` from the folder). Offline installation requires HTTPS or localhost.
