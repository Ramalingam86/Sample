# ToolShare – Neighbourhood Tool-Lending App

Expo / React Native application for borrowing and lending household tools with neighbours.
Offline-first: users, tool listings, bookings, simulated payments, condition photos and reviews are stored locally with AsyncStorage.

## Run

```powershell
cd Source-Code
npm install
npx expo start          # Expo Go / dev server
npx expo start --web    # Browser preview
npx expo start --android
```

## Verify

```powershell
npm run check           # Parse all JS files, verify imports, StyleSheet scope and undeclared identifiers
npm test                # Pure utility unit tests (dates, validation, pricing, overlap, simulated payment)
npx expo export --platform web --output-dir dist
```

## Features

- Authentication: welcome, login, registration, validation, persistent session
- Tool marketplace: 8 seeded sample tools, search, category filters, add/edit/delete listings with Expo ImagePicker photos and available-date picker
- Borrowing: tool details, booking request with automatic duration and cost calculation, owner approval/rejection, overlapping confirmed-booking protection
- Simulated payments: clearly labelled `SIMULATED` deposit + rental charges (isolated in `src/utils/paymentService.js` for a future Razorpay integration)
- Return management: due-today/upcoming/overdue labels (`src/utils/dateUtils.js`), Expo Notifications return reminders, before/after condition photos, return/submission/confirmation and damage reporting
- Ratings & reviews: 1–5 star ratings and written feedback for borrowers and owners after completed bookings, duplicate prevention
- Profile & dashboard: profile photo/photo edit, average rating, listed/borrowed/lending history, 5-tab bottom navigation

## Structure

- `App.js` – root providers and navigation gate
- `src/theme/theme.js` – green & white design tokens
- `src/context/` – Theme, Auth, Tools, Bookings, Reviews contexts
- `src/navigation/` – AuthStack, AppStack (bottom tabs), RootNavigator
- `src/screens/` – auth, home, tools, bookings, profile screens
- `src/components/` – reusable inputs, buttons, cards, badges, pickers, dialogs
- `src/utils/` – validation, dates, pricing/overlap, simulated payments, notifications, storage, seed data

> Note: Local authentication stores credentials in AsyncStorage for demo purposes only (no backend, no real payments).
