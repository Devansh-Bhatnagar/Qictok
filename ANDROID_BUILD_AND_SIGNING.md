# Android Build & Release Signing Guide

## 1. Prerequisites

- JDK 17 (`JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home`)
- Android SDK Platform 37, Build Tools 37.0.0, NDK `27.1.12297006`
- Node >= 20 and `npm install` completed in `mobile/`

---

## 2. Build Commands

### Debug APK
```bash
cd mobile/android
./gradlew assembleDebug
```
Output: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`

### Release APK
```bash
cd mobile/android
./gradlew assembleRelease
```
Output: `mobile/android/app/build/outputs/apk/release/app-release.apk`

### Release Android App Bundle (.aab for Play Store)
```bash
cd mobile/android
./gradlew bundleRelease -PreactNativeArchitectures=armeabi-v7a,arm64-v8a,x86,x86_64
```
Output: `mobile/android/app/build/outputs/bundle/release/app-release.aab`

---

## 3. Production Release Keystore Setup (Do Not Commit Keys!)

`mobile/android/app/build.gradle` already reads `QICTOK_UPLOAD_*` Gradle properties and safely falls back to `debug.keystore` only when those properties are absent.

To sign with your Play Store upload key:

1. Generate a keystore **outside the repository**:
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore ~/qictok-upload-key.keystore -alias qictok-upload -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Add credentials to `~/.gradle/gradle.properties` (or `mobile/android/gradle.properties` — keep secrets gitignored):
   ```properties
   QICTOK_UPLOAD_STORE_FILE=/Users/you/qictok-upload-key.keystore
   QICTOK_UPLOAD_KEY_ALIAS=qictok-upload
   QICTOK_UPLOAD_STORE_PASSWORD=your-store-password
   QICTOK_UPLOAD_KEY_PASSWORD=your-key-password
   ```
3. Run `./gradlew bundleRelease` to produce a Play-signed `.aab`.
