# LIFEVERSE Android build

LIFEVERSE uses Next.js for its web interface and Capacitor to package the same application as an Android app. The Android build uses locally bundled web assets; it does not depend on a deployed website being open in a browser.

## Requirements for a local build

- Node.js 22 or newer
- npm
- Android Studio (current stable release)
- Android SDK installed through Android Studio

## First-time setup

From the repository folder:

```bash
npm install
npm run build
npm run android:init
npm run android:sync
npm run android:open
```

In Android Studio, wait for Gradle sync to finish. Connect an Android phone with USB debugging enabled, select it as the run target, and press Run.

## Build an APK

After the first-time setup and after any web-code changes:

```bash
npm run android:prepare
```

Then, from the Android Studio Build menu, choose Build Bundle(s) / APK(s) > Build APK(s). The debug APK is normally created at:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

You can copy that APK to your Android phone and install it. Android may ask you to allow installation from the file manager or browser used to open it.

## Automated cloud build

GitHub Actions also builds a debug APK when relevant files are pushed to main, or when the Android APK workflow is manually started.

Open the repository's Actions tab, select **Android APK**, open the completed run, and download the **lifeverse-android-debug** artifact.

## Important notes

- The Android project folder is generated locally or by GitHub Actions and is intentionally ignored by Git. The Capacitor configuration and build workflow are version-controlled.
- This first Android package bundles the web application. Game progress continues to use the browser-compatible local storage mechanism on that device.
- Supabase cloud authentication needs a mobile deep-link callback configuration before magic-link sign-in can be considered fully tested inside the native app. Do not assume cloud authentication works in the APK until that separate callback flow is implemented and tested.
- A debug APK is suitable for installation and testing. Public release requires a properly managed release signing key and a release build.
- Keep the release signing key and passwords private. Never commit them to Git.
