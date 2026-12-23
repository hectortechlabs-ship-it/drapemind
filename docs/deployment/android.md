# Android builds with EAS

You need a free [Expo](https://expo.dev) account, and a Google Play developer account (one-time fee) to publish.

```bash
npm install -g eas-cli
cd apps/mobile
eas login
eas init                      # gives you a project id
```

`app.config.ts` reads the id from `EAS_PROJECT_ID`, so set that variable on your computer and in the EAS project's environment. Push notifications need it too.

**Try it on a phone.** `eas build -p android --profile preview` gives an APK link. Open it on the phone and install.

**Release.** `eas build -p android --profile production`, then `eas submit -p android`. EAS makes and keeps the signing key. Google asks for the first upload to be done by hand in Play Console.

**Push notifications.** Create a Firebase project only for the push key, upload its service account key with `eas credentials`, and add `google-services.json` as Expo describes. No other Firebase service is used.

**Before you submit.** Change the package name in `app.config.ts` if `ai.drapemind.app` is not yours, because it cannot change after release. Fill in the Data safety form from the privacy page. Give the account deletion address `/app/settings`.

Guides: [first build](https://docs.expo.dev/build/setup/), [Play Store](https://docs.expo.dev/submit/android/).
