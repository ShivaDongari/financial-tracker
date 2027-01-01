# FinTracker (version 1)

> **This version is no longer developed.** See [financial-tracker-v2](https://github.com/ShivaDongari/financial-tracker-v2) for the current app.

My first version of a personal finance tracker, with accounts, transactions, bills, subscriptions, budgets, savings goals, reports, receipt scanning and CSV import.

## What I learned

This version stored a balance on each account and kept two copies of the data, one in the browser and one in Firestore. Edits and deletes could leave them out of step, and several fixes in the commit history deal with that. Version 2 calculates every balance from the transactions and uses a single data store.

## Tech stack

React, TypeScript, Vite, Tailwind CSS, Zustand, Dexie (IndexedDB), Firebase, Recharts and Tesseract.js.

## Run it locally

Create a `.env` file with your Firebase web config (the `VITE_FIREBASE_*` names are in `src/firebase.ts`), then:

```bash
npm install
npm run dev
```
