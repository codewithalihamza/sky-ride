# Sky Ride Android builds

## Toolchain

- Android Studio with Android SDK Platform 37 and Android SDK Build Tools installed. API 37 is the compile SDK required by the bundled AndroidX Core 1.19.1 dependency.
- Google Play target SDK is API 36 (Android 16), the current requirement for new apps and updates from August 31, 2026.
- Java 21 or newer. The project wrapper is Gradle 9.8.2 and Android Gradle Plugin 9.4.1. Android Studio's bundled JDK is recommended.
- Capacitor 9.2.x and the checked-in Android project.

The application ID is `com.skyride.game`, display name `Sky Ride`, orientation portrait, version name `1.0.0`, and initial version code `1`. It uses local web assets, Capacitor Preferences, Haptics, and App. `VIBRATE` is its only user-granted runtime permission; AndroidX also contributes a signature-level, app-local permission for non-exported dynamic receivers. App backup is disabled.

## Build and install the debug APK (Windows PowerShell)

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
npm run android:debug
```

The script builds the strict TypeScript/Vite production site, synchronizes Capacitor, then runs `assembleDebug`.

Artifact: `android/app/build/outputs/apk/debug/app-debug.apk`.

Install on a connected device or emulator:

```powershell
& "$env:ANDROID_HOME\platform-tools\adb.exe" install -r android/app/build/outputs/apk/debug/app-debug.apk
```

## Signed release APK and Android App Bundle

Create an upload keystore in a secure location outside the repository. Example:

```powershell
keytool -genkeypair -v -keystore "$env:USERPROFILE\skyride-upload.jks" -keyalg RSA -keysize 4096 -validity 10000 -alias skyride-upload
```

Set credentials only in the local build environment:

```powershell
$env:SKYRIDE_KEYSTORE_PATH = "$env:USERPROFILE\skyride-upload.jks"
$env:SKYRIDE_KEYSTORE_PASSWORD = '<your keystore password>'
$env:SKYRIDE_KEY_ALIAS = 'skyride-upload'
$env:SKYRIDE_KEY_PASSWORD = '<your key password>'
npm run android:release
npm run android:bundle
```

Alternatively, put `skyRideKeystorePath`, `skyRideKeystorePassword`, `skyRideKeyAlias`, and `skyRideKeyPassword` in ignored `android/signing.properties`. Do not commit that file or a keystore. Release tasks only attach a signing config when all four values are present.

Artifacts when signing credentials are configured:

- `android/app/build/outputs/apk/release/app-release.apk`
- `android/app/build/outputs/bundle/release/app-release.aab`

Google Play App Signing should be enabled when creating the Play Console listing. Keep the upload key backed up securely and never place its password in source control.

## Emulator and device checks

The `Medium_Phone_API_37.0` emulator is configured locally. Start it with Android Studio Device Manager or:

```powershell
& "$env:ANDROID_HOME\emulator\emulator.exe" -avd Medium_Phone_API_37.0
```

Then use the `adb install` command above. Check fullscreen launch, portrait layout, touch controls, game audio, gravity gates, pause/resume, reward persistence after force-stop/relaunch, and offline launch with Wi-Fi/mobile data disabled. Haptic behavior, cutouts, system back handling, and sustained performance still require physical-device verification.
