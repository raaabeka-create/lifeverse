import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.lifeverse.app",
  appName: "LIFEVERSE",
  webDir: "out",
  bundledWebRuntime: false,
  server: {
    androidScheme: "https"
  }
};

export default config;
