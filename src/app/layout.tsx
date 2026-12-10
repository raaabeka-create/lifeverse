import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LIFEVERSE — Every choice creates a life",
  description: "A text-first life simulation where every choice shapes your story.",
  applicationName: "LIFEVERSE",
  appleWebApp: {
    capable: true,
    title: "LIFEVERSE",
    statusBarStyle: "black-translucent"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#24272d"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
