// NOTE: the "test" script sets EXPO_PUBLIC_USE_RN_FETCH=1. Without it,
// jest-expo's setup pulls in Expo's native-backed WinterCG fetch polyfill
// (ExpoFetchModule), which drags in expo-modules-core's native view manager
// code — that resolves fine on some Node/OS combinations and fails with
// "Cannot find module 'react'" on others (observed: passes on Windows/Node
// 26 locally, fails on Linux/Node 22 in CI). The env var keeps React
// Native's built-in fetch as global instead, sidestepping that codepath.
module.exports = {
  preset: "jest-expo",
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg)",
  ],
};
