# KSG Partnerships and MOU Monitoring: demo prototype

A clickable, working React prototype of the KSG partnerships system. It loads the test data from the DLC Google Sheet: 51 agreements, 51 partners, activities, monthly updates, stages and indicators. Every form saves changes in the visitor's browser.

## Run it on your computer

You need Node.js 18 or later.

```bash
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173.

## Put it on Vercel

**Option A: GitHub (recommended)**

1. Create a new repository on GitHub and push this folder to it.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Vercel detects **Vite**. Keep the defaults:
   - Build command: `npm run build`
   - Output folder: `dist`
4. Click **Deploy**.

Every push to the repository redeploys the site.

**Option B: Vercel CLI**

```bash
npm install -g vercel
vercel        # first time: answer the prompts, accept the Vite defaults
vercel --prod
```

The app uses `#/` links, so it needs no rewrite rules.

## Using the demo

- **Signing in.** The sign-in page lists one demo user per role:
  - DLC officer
  - Director, DLC
  - DLC administrator
  - two implementing units: L&D and KSG Mombasa Campus
  - Legal Services
  - Finance
  - DG and management
  - SDAA

  You can also type a demo user's email.
- **Switching role.** "Switch role" is in the sidebar and the yellow banner.
- **Resetting.** "Reset demo data" in the sidebar restores the original test data.
- **Where changes live.** Changes stay in the visitor's browser only, so each person who opens the link starts from the test data.

## What each role can do

| Role | Main work |
|---|---|
| DLC officer | Work queue, register, stage tracker, create partnerships, review unit updates, DLC commentary, reopen requests, partner suggestions, contribution checks, replies to management, reports |
| Implementing unit | Own MOUs only, monthly update per MOU (with the Financing detail), log activities, upload evidence, suggest partners, ask DLC to reopen, unit dashboard and report |
| Legal Services | Agreements waiting for legal review; clears or returns them |
| Finance | Verifies revenue (A-I-A) reported on activities |
| DG, management, SDAA | Dashboard, reports, indicators; comment on any MOU and see DLC replies |
| DLC administrator | Year set-up, closed quarters, thresholds, users, units, lists, stages, indicator targets, audit trail |

## Rules built in

- Quarter locks:
  - Units cannot change an activity after its quarter closes. They ask DLC to reopen it.
  - Monthly updates are not locked by month. They lock once submitted, and DLC can reopen them.
- The monthly report is DLC commentary plus every unit's updates. The quarterly report consolidates three months. "Full year" gives the annual report.
- There is no approval step on reports. Signature lines appear on the printout.
- Dormancy flags:
  - 90 days without activity: no recent activity
  - 6 months: at risk
  - 12 months: dormant

  The administrator can change these thresholds.
- Local MOUs skip the AG or Treasury and MFA clearance stages.

## Changing the test data

The data is in `src/data/seed.json`. To change it, edit the file and redeploy.

If you change its structure, also raise `version` in the file. Browsers with old saved data will then reload the new seed.

## Project layout

```
src/
  App.jsx            routes, sidebar per role, top bar
  store.jsx          data store (browser storage, reset, audit trail)
  lib.js             dates, financial year and quarters, status, health, indicators
  ui.jsx             shared components and charts (same design system as the canvas)
  styles.css
  pages/
    common.jsx       sign-in, notifications, profile, search, comments
    mou.jsx          register, MOU record, edit, assign, stages, renewal, uploads, new partnership
    unit.jsx         unit home, monthly update, activity form, suggestions, reopen, unit dashboard
    work.jsx         DLC home, interest, activities, updates review, commentary, Legal, Finance
    partners.jsx     partners, profile, partner form
    reports.jsx      dashboard, reports and indicators
    admin.jsx        administration
  data/seed.json     test data from the Google Sheet
  data/world.json    world tile-map positions
```
