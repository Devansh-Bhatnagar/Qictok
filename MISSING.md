# Pending Items & Environment Notes

1. **External Production Credentials** (not committed — app runs cleanly without them in Mock Mode and dev fallbacks):
   - SMS/OTP (`TWILIO_*` or `MSG91_*`) — defaults to `SMS_PROVIDER=console`
   - S3/R2 Object Storage (`STORAGE_*`) — defaults to local `/media/local` + `/uploads`
   - Push Notifications (`FCM_SERVER_KEY`, `google-services.json`, APNs key) — defaults to `PUSH_PROVIDER=log` + Notifee local channels
   - Cloud STT (`OPENAI_API_KEY`) — defaults to on-device `QictokSpeech` + `STT_PROVIDER=mock`
   - WebRTC TURN (`TURN_URLS`, `TURN_SECRET`) — defaults to public Google STUN
   - Release Upload Keystore (`QICTOK_UPLOAD_*`) — see `ANDROID_BUILD_AND_SIGNING.md`

2. **iOS CocoaPods**:
   - CocoaPods (`pod`) is not installed in the current macOS environment, so `pod install` / Xcode `.xcworkspace` build was not executed on iOS (all iOS Swift/ObjC native modules and `Info.plist` are written and ready).

3. **Physical Device / Live Calling Verification**:
   - WebRTC peer-to-peer camera/microphone media streaming and hardware rPPG frame capture require testing across two physical devices / cameras outside a headless simulator.
