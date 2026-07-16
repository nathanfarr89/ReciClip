import type { ConfigContext, ExpoConfig } from "expo/config";

// Set only by the GitHub Pages deploy workflow, so Expo Router's static web
// export resolves asset/route URLs under the repo subpath
// (https://<user>.github.io/ReciClip/). Left unset for local dev and native
// builds, which serve from the root and don't need a base path at all.
const basePath = process.env.EXPO_PUBLIC_BASE_PATH;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "ReciClip",
  slug: "reciclip",
  scheme: "reciclip",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.example.reciclip",
  },
  android: {
    adaptiveIcon: {
      backgroundColor: "#E6F4FE",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: "./assets/favicon.png",
    output: "static",
  },
  plugins: ["expo-router", "expo-sqlite", "expo-status-bar"],
  experiments: {
    typedRoutes: true,
    ...(basePath ? { baseUrl: basePath } : {}),
  },
});
