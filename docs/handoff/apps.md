# Brief: إبداع phone apps, iPhone + Android (second account)

Read `docs/handoff/README.md` and `CLAUDE.md` first. This chat replaces the "إبداع phone apps" chat of the main
account (brief written by that chat, 28 Nov 2026). Work on branch `mobile-apps` and on `apps/<topic>` branches;
when the WEBSITE needs a change, open a `[MERGE]` issue: the main chat gates, merges and deploys.

## 1. What the apps are, where, how to build and test

- Capacitor 8.6.2 apps that show the live shop (https://ebda3.me) in a web view, plus native extras. App id
  `me.ebda3.app`, name إبداع (test builds: "إبداع (تجربة)"). Customer shop only (no team app).
- Repo smah1064/test, branch `mobile-apps` (latest fae2cdd). All app code is in top-level `mobile/`; the
  website files on that branch are an older, untouched copy of the site. No PR opened.
- `mobile/README.md` is the full manual (features, build, versions, what the website provides, store steps).
  - `www/app-glue.js`: injected into shop pages only (Android document-start script limited to the site
    origin; iOS WKUserScript, checks origin). Marks `<html class="in-app in-app-android|ios">`,
    `window.ebda3App`, share sheet, file downloads → native save, print, link routing, remote config, update
    sheet/banner, push offer, social sign-in handoff (dormant).
  - `www/offline.html`: own bilingual "no connection" page; it retries by asking the APP (Android: a request to
    https://localhost/online-check answered natively; iOS: `ebda3Online` reply handler). It can't probe the
    shop itself because the shop sends Cross-Origin-Resource-Policy: same-site.
  - Android: `android/app/src/main/java/me/ebda3/app/` (MainActivity, shell/ShellPlugin, ShellWebViewClient,
    ShellChromeClient, LinkPolicy, DeepLinks, BackNavigator: the last three pure Java with JUnit tests).
  - iOS: `ios/App/App/Shell/` (ShellCore.swift pure logic + Swift package tests in `ios/ShellCoreTests`,
    ShellPlugin.swift, ShellViewController.swift).
  - Version: only `mobile/package.json` "version" (1.0.0 → build 10000 = major*10000 + minor*100 + patch);
    `npm run version:bump`.
- Local: `cd mobile && npm ci && npm test` (needs `npm ci` in the repo root too; the tests start a copy of the
  shop and use Playwright Chromium; about 60 tests). Native builds can't run in a cloud session
  (dl.google.com is blocked): all native building and testing is on GitHub Actions.
- CI: `.github/workflows/mobile-apps.yml` on pushes to `mobile-apps` touching `mobile/**` or the workflow (also
  workflow_dispatch). Jobs: tests; Android build + lint + JUnit + store bundle; Android 14 emulator E2E
  (`test/device/android.mjs` against a proxied shop copy); iPhone simulator build + Swift tests + E2E
  (`test/device/ios.mjs`, screen read by macOS OCR). Only "publish" takes turns. The repo is public, so
  Actions are free.
- Android test app (live site, debug-signed with a CI-cached test key, replaced by each fully passing run):
  release tag `android-test` on the repo, file `ebda3-android-test.apk`.
- Known CI facts: the iOS simulator asks "Open in إبداع?" for `simctl openurl`, so the outside-link check is
  reported as not checkable there (not an app bug). The Android check uses the app's log ("Page shown: …",
  tag Ebda3Shell, test builds only) as truth.

## 2. Owner's standing decisions

- Plain short English, no code talk, Cairo time; the owner is on a phone.
- Never spend money or credits, never create accounts, never touch Hostinger; secrets never in git or chat
  (the credential form only); keystores and certificates stay out of git.
- Build on GitHub's Macs. Android first. Approach approved: a Capacitor shell of the live site + native
  features. Test delivery = a direct download link.
- Payment at launch is prepayment only: the app relies on the shop's checkout and promises nothing about cash
  on delivery; `inAppHosts` can later allow the payment page.

## 3. Done, published, website side

- Both apps built and checked on CI; the Android test app is published; the owner has it on his Samsung
  (384 px wide).
- Fixed: the offline page returns by itself (app-side check); the editor overflow on 361–417 px phones was a
  website bug, fixed on the website (62d928f).
- Website additions LIVE: the preview gate lets through `/.well-known/assetlinks.json`,
  `/.well-known/apple-app-site-association`, `/app/config.json`; config live with min/latestBuild 10000, push
  false, socialLogin false, inAppHosts [] (`glue.test.mjs` pins this exact live config). assetlinks and AASA
  answer 404 until the server env has APP_ANDROID_SHA256 / APP_APPLE_TEAM_ID (and APP_IOS_STORE_URL).
- Website items NOT built (they wait for accounts): app social sign-in (PKCE handoff), push (device
  registration + sending, Android channel "orders"), a privacy-policy line about the app.

## 4. Waiting for the owner (no secret values here)

- Google Play developer account ($25 once) → Play App Signing + an upload key (only as GitHub Actions secrets;
  the workflow reads EBDA3_UPLOAD_KEYSTORE* variables), SHA-256 fingerprints → APP_ANDROID_SHA256 on the server
  (a Hostinger setting: the main chat asks the owner), store listing (icons in `mobile/store/`).
- Apple Developer account ($99 a year) → Team ID → APP_APPLE_TEAM_ID; signing certificate and App Store Connect
  key as GitHub secrets so CI can sign and upload to TestFlight (not wired yet).
- Firebase project (free) for Android push and an APNs key for iOS push.
- Nothing is in progress on a branch: everything is pushed on `mobile-apps` (fae2cdd).

## 5. Backlog, in priority order

1. When the Play account exists: release signing secrets in CI, signed .aab job, internal-testing upload; set
   APP_ANDROID_SHA256 and verify App Links on a device.
2. When the Apple account exists: CI signing + TestFlight upload; APP_APPLE_TEAM_ID; verify universal links.
3. Push notifications end to end, then config `features.push` true.
4. App social sign-in (website PKCE endpoints, then config `socialLogin` true).
5. Privacy policy + store data-safety / App Privacy answers (iOS PrivacyInfo.xcprivacy is in the project).
6. Store listings and screenshots; merging `mobile-apps` into the main branch only through the main chat's
   gate (bring only `mobile/` and the workflow: the website files on that branch are older).
7. Nice to have: in-app handling of the app's own scheme without the OS round-trip; an XCUITest to tap iOS's
   "Open" prompt in CI.
