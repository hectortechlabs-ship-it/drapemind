import type { ExpoConfig } from "expo/config";

const projectId = process.env.EAS_PROJECT_ID;
const config: ExpoConfig = {
  name: "DrapeMind AI", slug: "drapemind", version: "0.1.0", orientation: "portrait", scheme: "drapemind", userInterfaceStyle: "automatic", icon: "./assets/icon.png",
  ios: { bundleIdentifier: "ai.drapemind.app", supportsTablet: true, usesAppleSignIn: true, infoPlist: { ITSAppUsesNonExemptEncryption: false } },
  android: { package: "ai.drapemind.app", adaptiveIcon: { foregroundImage: "./assets/adaptive.png", backgroundColor: "#191919" }, blockedPermissions: ["android.permission.RECORD_AUDIO"] },
  web: { bundler: "metro", output: "single" },
  plugins: [
    "expo-router", "expo-secure-store", "expo-apple-authentication", "expo-font", "expo-image", "expo-web-browser",
    ["expo-splash-screen", { backgroundColor: "#F8F7F4", image: "./assets/splash.png", imageWidth: 160, dark: { backgroundColor: "#151413", image: "./assets/splash.png" } }],
    ["expo-camera", { cameraPermission: "DrapeMind uses the camera to photograph clothes for your wardrobe and for purchase checks.", recordAudioAndroid: false }],
    ["expo-image-picker", { photosPermission: "Choose photos of clothes to add to your wardrobe.", microphonePermission: false }],
    ["expo-notifications", { color: "#C7A66B" }],
  ],
  experiments: { typedRoutes: false },
  extra: projectId ? { eas: { projectId } } : {},
};
export default config;
