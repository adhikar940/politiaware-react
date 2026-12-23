# Politiaware (Adhikar) - Android Deployment & Release Guide

This guide provides end-to-end instructions for building, testing, and publishing the **Politiaware** Android application using **Ionic React** and **Capacitor 7** to the **Google Play Store**.

---

## 📋 1. Project Specifications

| Property | Value |
| :--- | :--- |
| **Package Name (`appId`)** | `com.adhikar.app` |
| **App Title (`appName`)** | `Adhikar` |
| **Web Framework** | React 19 + Ionic 9 + Vite |
| **Native Runtime** | Capacitor 7 (`@capacitor/android`) |
| **Target SDK** | Android 14/15 (API 34/35) |
| **Minimum SDK** | Android 7.0 (API 24+) |
| **Output Release Format** | Android App Bundle (`.aab`) |

---

## 🛠️ 2. Prerequisites & Environment Setup

### 2.1 Java Development Kit (JDK 17)
Gradle requires JDK 17 (or JDK 21):
```bash
sudo apt update
sudo apt install -y openjdk-17-jdk
# Verify
java -version
```

### 2.2 Android Studio & SDK
If installed via Snap:
```bash
sudo snap install android-studio --classic
```
Launch Android Studio, open the **SDK Manager** (**Settings > Languages & Frameworks > Android SDK**), and ensure the following are installed:
- **SDK Platforms**: `Android API 34` (or latest stable)
- **SDK Tools**:
  - `Android SDK Build-Tools`
  - `Android SDK Command-line Tools`
  - `Android SDK Platform-Tools`
  - `Android Emulator`

### 2.3 Environment Variables
Add to your `~/.bashrc` (or `~/.zshrc`) if not already present:
```bash
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin
```
Reload your shell:
```bash
source ~/.bashrc
```

---

## 🔄 3. Development & Build Lifecycle

### 3.1 Standard Web Development
For day-to-day UI and feature development, use the fast Vite dev server:
```bash
npm run dev
```

### 3.2 Syncing Web Changes to Native Android
Whenever web files (`src/`, `public/`, or dependencies) are updated, build the web distribution and sync to the native `android/` directory:
```bash
npm run android:sync
```
*(This executes `tsc && vite build && npx cap sync android` under the hood).*

### 3.3 Opening Project in Android Studio
To launch Android Studio with the native project:
```bash
npm run android:open
```

---

## 📱 4. Testing & Quality Assurance

### 4.1 Running on a Physical Android Device
1. On your phone: Go to **Settings > About Phone** -> Tap **Build Number** 7 times to enable **Developer Options**.
2. Go to **Developer Options** -> Enable **USB Debugging**.
3. Connect your phone via USB cable and allow USB debugging when prompted.
4. Verify detection:
   ```bash
   adb devices
   ```
5. Click the green **Run (Play button)** in Android Studio, or run from terminal:
   ```bash
   npx cap run android
   ```

### 4.2 Running on Android Virtual Device (AVD Emulator)
1. In Android Studio, open **Device Manager** (right sidebar or **Tools > Device Manager**).
2. Click **Create Virtual Device** (e.g. Pixel 8 / Pixel 7 with Google Play System Image, API 34).
3. Start the virtual device, then click **Run** in Android Studio.

### 4.3 Debugging the WebView (Chrome DevTools)
Because Capacitor runs your React app inside an Android WebView, you can inspect console logs, network requests, and DOM elements in Chrome:
1. Run the app on your device/emulator.
2. On your computer, open Google Chrome and navigate to:
   ```text
   chrome://inspect/#devices
   ```
3. Locate `com.adhikar.app` and click **inspect**.

### 4.4 Mobile-Specific QA Checklist
- [ ] **Hardware / Gesture Back Button**: Verify navigating back doesn't abruptly close the app. Handled via `@capacitor/app`:
  ```typescript
  import { App } from '@capacitor/app';
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) {
      window.history.back();
    } else {
      App.exitApp();
    }
  });
  ```
- [ ] **Status Bar & Safe Areas**: Ensure content does not overlap notch or system navigation bars.
- [ ] **Ads Handling**: Ensure **Google AdSense** is disabled on mobile (`Capacitor.isNativePlatform()`), as Google prohibits AdSense inside native apps. Use AdMob if mobile ads are required.
- [ ] **Network Connectivity**: Test behavior under offline or slow network conditions.

---

## 🎨 5. App Icons and Splash Screens

To generate all required Android mipmap densities automatically:

1. Install the Capacitor assets utility:
   ```bash
   npm install -D @capacitor/assets
   ```
2. Place your source images in an `assets/` folder in the project root:
   - `assets/icon.png` (minimum 1024x1024 px, no rounded corners)
   - `assets/splash.png` (minimum 2732x2732 px)
3. Run the asset generator:
   ```bash
   npx capacitor-assets generate --android
   ```
This updates all launcher icons (`ic_launcher`, adaptive icons) and splash screens in `android/app/src/main/res/`.

---

## 📦 6. Building Signed Production Bundle (.aab)

Google Play requires the **Android App Bundle (.aab)** format.

### 6.1 Versioning
Before every release, update version numbers in `android/app/build.gradle`:
```groovy
defaultConfig {
    applicationId "com.adhikar.app"
    versionCode 1        // MUST be incremented by 1 on every release (1, 2, 3...)
    versionName "1.0.0"  // User-facing version string
}
```

### 6.2 Create a Release Keystore (One-Time)
Generate a private signing key using `keytool` (keep this safe!):
```bash
mkdir -p ~/keystores
keytool -genkey -v -keystore ~/keystores/politiaware-release.jks \
  -alias politiaware_key -keyalg RSA -keysize 2048 -validity 10000
```
> [!CAUTION]
> **Backup your keystore and remember the passwords!**
> Never commit `*.jks` or `*.keystore` files to GitHub. If you lose this key, updating existing users requires contacting Google Play Support.

### 6.3 Generate the Signed `.aab` Bundle

#### Method A: Using Android Studio (Recommended)
1. Open project: `npm run android:open`
2. In the top menu: **Build > Generate Signed Bundle / APK...**
3. Select **Android App Bundle** -> click **Next**.
4. Choose your keystore path (`~/keystores/politiaware-release.jks`), enter your passwords, and choose alias `politiaware_key`.
5. Select **Release** build variant.
6. Click **Finish**.
7. The generated bundle will be located at:
   `android/app/release/app-release.aab`

#### Method B: Command Line (Gradle)
Create `android/keystore.properties` (make sure it's in `.gitignore`):
```properties
storeFile=/home/username/keystores/politiaware-release.jks
storePassword=your_store_password
keyAlias=politiaware_key
keyPassword=your_key_password
```
Then run:
```bash
cd android
./gradlew bundleRelease
```
Output: `android/app/build/outputs/bundle/release/app-release.aab`.

---

## ⚖️ 7. Google Play Policy & Compliance (Important for Politiaware)

Because **Politiaware (Adhikar)** presents data regarding elections, Chief Ministers, MPs, MLAs, and governance, Google Play's **Government Apps Policy** applies:

1. **Non-Affiliation Disclaimer (Mandatory)**:
   Add a prominent disclaimer in your Play Store description and in the app's *About* screen:
   > *"Disclaimer: Politiaware (Adhikar) is an independent civic portal and does NOT represent, nor is affiliated with, endorsed by, or connected to any government agency or political entity."*
2. **Official Data Sources (Mandatory)**:
   Explicitly link the government public sources of your data in the store listing:
   - Election Commission of India (ECI): `https://eci.gov.in`
   - Lok Sabha Secretariat: `https://loksabha.nic.in`
   - Rajya Sabha: `https://rajyasabha.nic.in`
3. **Public Privacy Policy (Mandatory)**:
   Provide an active HTTPS link to your Privacy Policy (e.g., hosted on GitHub Pages or `https://app.politiaware.com/privacy`).
4. **AdSense vs AdMob**:
   Do **not** serve Google AdSense banners inside the native Android app. AdSense is strictly for web; Google will reject or suspend apps embedding AdSense in WebViews. Use Google AdMob for mobile apps.

---

## 🚀 8. Google Play Console Publishing Steps

### 8.1 Setup Developer Account
1. Register at [Google Play Console](https://play.google.com/console/signup) (one-time \$25 fee).
2. Complete identity and developer verification.

> [!IMPORTANT]
> **20 Testers Requirement (Personal Accounts)**:
> If your Google Play Console account was created as a Personal Account after November 2023, Google requires a **Closed Testing phase with 20+ testers continuously opted-in for 14 days** before applying for production rollout.

### 8.2 Create App Listing
1. In Play Console, click **Create App**:
   - App Name: `Adhikar-politiaware`
   - Default Language: English
   - App or Game: `App`
   - Free or Paid: `Free`
2. Complete **Set up your app** tasks:
   - **Privacy Policy**: Enter public URL.
   - **App Access**: Indicate if credentials are required to test any feature.
   - **Ads**: Check "Yes, my app contains ads" (if using AdMob) or "No".
   - **Content Rating**: Complete the IARC questionnaire.
   - **Target Audience**: Select 18+ (civic/political data).
   - **Government Apps**: Check "No, this app does not represent a government entity".
   - **Data Safety**: Declare data collected (e.g. analytics, crash logs, or none).

### 8.3 Prepare Store Graphics
- **App Icon**: 512 x 512 px PNG (32-bit color, max 1MB)
- **Feature Graphic**: 1024 x 500 px JPG or PNG
- **Phone Screenshots**: Minimum 2 (recommended 4-6) showing key sections (CMs directory, Lok Sabha portal, Assemblies, Analytics).

### 8.4 Release Tracks & Rollout
1. **Internal Testing**:
   - Upload `app-release.aab`.
   - Add internal team email addresses for instant installation (no Google review delay).
2. **Closed Testing (Alpha/Beta)**:
   - Invite testers to fulfill testing requirements.
3. **Production**:
   - Create a Production Release, upload the final signed `.aab`, write release notes, and submit for review.
4. **Review & Approval**:
   - Google review typically takes **1 to 7 business days**.
   - Once approved, Politiaware will be live on Google Play!

---

## 🔧 9. Quick Command Reference

```bash
# 1. Run web dev server
npm run dev

# 2. Build React app & sync to Android
npm run android:sync

# 3. Open Android Studio
npm run android:open

# 4. Run directly on connected Android device
npx cap run android

# 5. Clean & rebuild Gradle (from inside android/)
cd android && ./gradlew clean bundleRelease && cd ..
```
