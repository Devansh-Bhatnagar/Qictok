# External Services and Credentials

QICTOK runs end-to-end in **Mock Mode** (`MOCK_MODE=true` on mobile) and local development backend fallbacks (`SMS_PROVIDER=console`, local `/uploads` storage, `STT_PROVIDER=mock`, `PUSH_PROVIDER=log`) **without any paid third-party credentials**.

When deploying to production or enabling live external integrations, configure the credentials below in `backend/.env` (never place server secrets in `mobile/.env` or client bundles).

---

## 1. SMS / OTP Delivery

- **Purpose**: Deliver 6-digit phone verification codes in `/auth/otp/request`.
- **Where used**: `backend/src/modules/core-auth/sms.ts`
- **Dev Fallback**: `SMS_PROVIDER=console` logs OTP codes to server stdout (and returns `devCode` in non-production responses).

### Option A: Twilio (Global SMS)
- **Env Vars**:
  - `SMS_PROVIDER=twilio`
  - `TWILIO_ACCOUNT_SID`
  - `TWILIO_AUTH_TOKEN`
  - `TWILIO_FROM`
- **Pricing**: Paid (trial credit available).

### Option B: MSG91 (India DLT SMS)
- **Env Vars**:
  - `SMS_PROVIDER=msg91`
  - `MSG91_AUTH_KEY`
  - `MSG91_TEMPLATE_ID`
- **Pricing**: Paid.

---

## 2. Object Storage (Video Clips, Thumbnails & Voice Notes)

- **Purpose**: Store uploaded video reels and `.m4a` voice messages via presigned AWS Signature V4 PUT URLs.
- **Where used**: `backend/src/core/lib/storage.ts`, `/media/upload-url`, `/chat/voice/upload-url`
- **Dev Fallback**: Without keys, uploads stream directly to `PUT /media/local/:key` and serve from `backend/uploads/`.
- **Env Vars**:
  - `STORAGE_BUCKET`
  - `STORAGE_REGION` (e.g. `ap-south-1`)
  - `STORAGE_ENDPOINT` (optional — for Cloudflare R2 or MinIO)
  - `STORAGE_ACCESS_KEY_ID`
  - `STORAGE_SECRET_ACCESS_KEY`
  - `STORAGE_PUBLIC_BASE_URL`
- **Pricing**: Free tiers available on Cloudflare R2 / AWS S3; self-hostable via MinIO.

---

## 3. Native Push Notifications (FCM / APNs)

- **Purpose**: Notify offline devices on incoming messages, reactions, comments, and incoming calls.
- **Where used**:
  - Backend: `backend/src/modules/notifications/push.ts`
  - Mobile: `@notifee/react-native` local channels (`messages`, `calls`) + `POST /notifications/devices`
- **Dev Fallback**: `PUSH_PROVIDER=log` records notification envelopes to PostgreSQL, emits real-time WebSocket `notification:new`, and triggers Notifee channels on-device.
- **Production Setup**:
  1. Create a Firebase project and download `google-services.json` -> `mobile/android/app/google-services.json`.
  2. Configure APNs key in Firebase & Apple Developer Portal for iOS VoIP/Push (`UIBackgroundModes` already configured in `mobile/ios/QICTOK/Info.plist`).
  3. Set backend env vars:
     - `PUSH_PROVIDER=fcm`
     - `FCM_SERVER_KEY`
- **Pricing**: Firebase Cloud Messaging is free.

---

## 4. Server-Side Voice Search Transcription (STT)

- **Purpose**: Transcribe uploaded audio files when on-device speech recognition (`QictokSpeech`) sends audio instead of pre-transcribed text.
- **Where used**: `backend/src/modules/voice-search/stt.ts`
- **Dev Fallback**: `STT_PROVIDER=mock` returns a deterministic transcript; native on-device Android `SpeechRecognizer` / iOS `SFSpeechRecognizer` works offline without API keys when OS speech models are present.
- **Production Env Vars**:
  - `STT_PROVIDER=openai`
  - `OPENAI_API_KEY`
- **Pricing**: Paid per audio minute.

---

## 5. WebRTC TURN Relay Server (Nat Traversal for Voice & Video Calls)

- **Purpose**: Relay peer-to-peer WebRTC media across strict symmetric NATs / mobile carrier firewalls.
- **Where used**: `backend/src/modules/calling/ice.ts` (`GET /calls/ice-servers`)
- **Dev Fallback**: `STUN_URLS=stun:stun.l.google.com:19302` works directly on LAN/Wi-Fi.
- **Production Env Vars**:
  - `STUN_URLS=stun:stun.l.google.com:19302`
  - `TURN_URLS=turn:turn.yourdomain.com:3478,turns:turn.yourdomain.com:5349`
  - `TURN_SECRET=<shared-coturn-static-auth-secret>`
  - `TURN_TTL_SECONDS=3600`
- **Pricing**: Free/self-hosted using `coturn` or metered SaaS (Twilio NTS / Cloudflare Calls).

---

## 6. Audited Chat Admin / Legal Hold

- **Purpose**: Stealth-404 (`/admin/chat/*`) audited access & legal-hold suspension for expiring messages.
- **Where used**: `backend/src/modules/chat/admin.ts`
- **Env Vars**: `ADMIN_TOKEN=<long-random-secret>` (when unset, endpoints intentionally return `404 not_found`).

---

## Pending Configuration Summary

| Feature | Current Status | Needed Before Production Launch |
| :--- | :--- | :--- |
| SMS OTP | `SMS_PROVIDER=console` working | Add Twilio or MSG91 credentials |
| Media Storage | Local `/uploads` working | Add S3/R2 bucket + access keys |
| Push Notifications | WebSocket + Notifee channels working | Add `google-services.json`, APNs cert, `FCM_SERVER_KEY` |
| Cloud STT | On-device Speech + Mock STT working | Add `OPENAI_API_KEY` if server transcription desired |
| WebRTC TURN | Google STUN configured | Deploy `coturn` and set `TURN_URLS` + `TURN_SECRET` |
| Android Release Signing | Fallback debug keystore in `build.gradle` | Generate release `.keystore` & set `QICTOK_UPLOAD_*` Gradle props |
