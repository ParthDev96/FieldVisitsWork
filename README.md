# Field Visits

## Overview

Field Visits logs small-shop visits on a phone when network access is unreliable. Visits are persisted locally first, shown immediately, and synchronized to a fake idempotent endpoint when possible.

## Run it

```sh
npm install
cd ios && pod install && cd ..
npm start
npm run ios
```

Alternatively, open `ios/FieldVisits.xcworkspace` in Xcode.

## Tests

```sh
npm test
npx tsc --noEmit
npm run lint
```

## Offline demo

Turn on **Simulate offline**, log visits, kill the app, reopen it to confirm they remain, then turn simulation off and watch them sync.

## Architecture

The app uses a local outbox: AsyncStorage is the source of truth and saves happen before network work. UUIDs provide idempotency, retries use exponential backoff capped at 60 seconds, and serialized store writes prevent concurrent read-modify-write loss. `recoverStuck` resets `syncing` visits on launch. The sync engine has an instance-level lock and dependency-injected clock/API for deterministic tests.

## How I checked my work

I removed the line that schedules `nextRetryAt` to confirm the tests catch it — two sync-engine tests failed, then passed once restored. I ran TypeScript, Jest, and ESLint, and manually tested offline → kill app → reopen → back online on the iOS Simulator.

Screen recording: _link to be added_

## What I'd do next

SQLite, background sync, max attempts plus manual retry, a real API with an idempotency key, a photo upload queue, and queueing a follow-up sync when one is requested mid-flight.

## One thing I'd change

I would change the AsyncStorage single JSON blob to SQLite with one row per visit and indexed status.

## Where I stopped

The photo stretch and screen recording are not done.
