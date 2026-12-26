import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.slidefling.game",
  appName: "SlideFling",
  webDir: "dist",
  backgroundColor: "#0b3a4a",
  ios: {
    contentInset: "automatic",
    preferredContentMode: "mobile",
    backgroundColor: "#0b3a4a",
  },
  android: {
    backgroundColor: "#0b3a4a",
    allowMixedContent: false,
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
