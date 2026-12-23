# iOS builds with EAS

You need an Expo account and an Apple Developer Program membership (yearly fee). A Mac is not needed.

Do the first steps in [android.md](android.md), then:

```bash
eas build -p ios --profile preview       # for registered test devices
eas build -p ios --profile production
eas submit -p ios                        # sends it to TestFlight
```

EAS asks for your Apple sign-in and creates the certificates, the profile and the push key.

**Sign in with Apple.** Apple requires it when Google sign-in is offered. Turn on the capability for the app id, switch on Apple in Supabase with the bundle id as a client id, then set `EXPO_PUBLIC_AUTH_PROVIDERS=google,apple`.

**Paid plans.** The app does not sell anything. Apple and Google have their own rules for digital subscriptions, and store billing is not built yet. The plan page says that plans cannot be changed in the app.

**Before you submit.** Change the bundle id if `ai.drapemind.app` is not yours. Add a review account with sample clothes. Fill in the privacy labels from the privacy page.

Guides: [production build](https://docs.expo.dev/tutorial/eas/ios-production-build/), [App Store](https://docs.expo.dev/submit/ios/).
