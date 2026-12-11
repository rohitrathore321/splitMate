# SplitMate

An offline React Native Community CLI app for personal expenses, money lent or borrowed, and bills shared with groups. It uses React Native 0.89.0, TypeScript, React Navigation, and on-device SQLite. All amounts use INR.

## Run locally

Use a Node.js version supported by React Native 0.89. Node 24 LTS is a good default. Install the native toolchain following the [React Native environment guide](https://reactnative.dev/docs/set-up-your-environment).

```sh
npm ci
npm start
```

Open another terminal in this directory. Start an Android emulator or connect a device, then run the Android script.

```sh
npm run android
```

For iOS on macOS, install the native dependencies with the generated Podfile and start the app on a simulator.

```sh
bundle install
bundle exec pod install --project-directory=ios
npm run ios
```

## Try it

1. Add a ₹150 lunch under Expenses.
2. In Udhaar, add a person, record ₹1,000 as lent, and save a ₹400 repayment. The outstanding loan is ₹600.
3. Create a group with two other members and split a ₹900 dinner paid by you. Your home dashboard should show ₹450 spent today. The group should show ₹600 owed to you.
4. Record a partial group payment, close and reopen the app, then check the remaining balance. A group can be closed once its balances are zero and reopened later.

## Project layout

- `src/navigation` contains the bottom tabs and detail routes.
- `src/features` contains the dashboard, Expenses, Udhaar, and Groups.
- `src/database` owns the SQLite schema, reads, and transactional writes.
- `src/ledger.ts` calculates outstanding loans, group balances, suggested payments, and spending in integer paise.

Run `npm test -- --runInBand` for the ledger tests, `npm run typecheck` for type checking, and `npm run lint` for linting.
