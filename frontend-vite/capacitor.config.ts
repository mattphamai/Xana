// Capacitor configuration for packaging Inorah into native iOS (.ipa) and Android (.apk/.aab) apps.
// Run `npx cap add ios && npx cap add android && npx cap sync` when building for App Store / Play Store.
const config = {
  appId: "com.inorah.command",
  appName: "Inorah",
  webDir: "dist",
  server: {
    androidScheme: "https",
    cleartext: true,
  },
  ios: {
    contentInset: "automatic",
    backgroundColor: "#050810",
  },
  android: {
    backgroundColor: "#050810",
  },
};

export default config;
