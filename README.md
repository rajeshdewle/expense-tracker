# Expense Tracker (Android)

React Native (Expo) app to track daily income, expenses and transfers.

## Features so far
- Income, expense and transfer entries
- Accounts (cash, bank, credit card) with opening balance; credit cards show outstanding and available limit
- Pay expenses from any account or credit card
- Default categories (Social Life, Transport, Culture, Health, Education, EMI, Food) plus your own with a custom icon and colour
- Home dashboard with account balance, monthly income and expenses, savings, a six-month chart and top spending categories
- Transactions tab for adding, editing and reviewing entries
- Account tab for managing cash, bank and credit card accounts
- More tab for categories and the planned PC Manager feature
- Reports screen: monthly summary, 6-month income vs expense chart and category breakdown

## Planned
- Google Drive sync (hidden app data folder)
- PC Manager local web server with secure pairing for managing data on a computer

## Run locally
```bash
npm install
npx expo start
```

## Get the APK
Every push to `main` builds an APK in GitHub Actions:
**Actions tab > latest "Build Android APK" run > Artifacts > ExpenseTracker-apk**.
Push a tag like `v1.0.0` to also attach the APK to a GitHub Release.

Note: the release APK is signed with the default debug key, which is fine for installing on your own phone. Use your own keystore before publishing to the Play Store.
