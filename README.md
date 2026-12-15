# QICTOK — Complete React Native CLI & Node.js Application

QICTOK is a modular, privacy-first ambient short-video, voice-discovery, real-time messaging, and WebRTC calling mobile platform built strictly with **React Native CLI (Bare React Native 0.89.0 + TypeScript)** and a **Node.js + Express 5 + PostgreSQL + WebSocket** backend.

> Zero Expo packages (`expo-*`, `expo-router`, Expo Go) are used anywhere in the repository.

---

## Repository Structure

```text
Qictok/
  backend/                          # Express 5 + PostgreSQL + ws modular API
    migrations/                     # Core SQL schema
    scripts/                        # Modular migration runner, smoke.sh, smoke-modules.mjs, ws-check.js
    src/
      core/                         # Config, JWT/refresh tokens, PG pool, seed, hub, S3/local storage
      modules/                      # 21 plug-and-play backend modules + registry
    test/                           # node:test unit tests
  mobile/                           # React Native CLI 0.89.0 + TypeScript
    android/                        # Native Kotlin modules (QictokCapture, QictokSpeech), Gradle, Manifest
    ios/                            # Native Swift/ObjC modules (QictokCapture, QictokSpeech), Info.plist
    src/
      theme/                        # Centralized design tokens (colors, typography, spacing, dimensions, shadows, borderRadius)
      core/                         # Config (react-native-config), Keychain session store, API client, WS realtime, SlotHost, UI kit
      modules/                      # 21 plug-and-play mobile modules + dependency resolver
    test/                           # Pure mobile module & on-device AI tests
  docs/                             # API reference & filter asset licenses
  db/                               # Schema overview
  EXTERNAL_SERVICES_AND_CREDENTIALS.md
  ANDROID_BUILD_AND_SIGNING.md
  MISSING.md
```

---

## Quick Start

### 1. Start PostgreSQL & Migrate/Seed Backend
```bash
cd backend
cp .env.example .env
npm install
npm run migrate:all
npm run seed
npm run dev
```

### 2. Run Backend & Mobile Tests
```bash
cd backend
npm run typecheck
npm run build
npm test
npm run test:mobile
MODULES_ENABLED=all CHAT_CLEANUP_INTERVAL_SECONDS=5 OTP_RESEND_SECONDS=0 ADMIN_TOKEN=dev-admin-token-123 npm run start
# In another shell:
npm run smoke
MODULES_ENABLED=all ADMIN_TOKEN=dev-admin-token-123 node scripts/smoke-modules.mjs
```

### 3. Run React Native CLI Mobile App
```bash
cd mobile
cp .env.example .env
npm install
npm run typecheck
npm test
npx react-native run-android
```

See [ANDROID_BUILD_AND_SIGNING.md](./ANDROID_BUILD_AND_SIGNING.md) for debug/release APK and AAB builds, and [EXTERNAL_SERVICES_AND_CREDENTIALS.md](./EXTERNAL_SERVICES_AND_CREDENTIALS.md) for production keys (Twilio/MSG91, S3/R2, FCM/APNs, coturn, Whisper STT).
