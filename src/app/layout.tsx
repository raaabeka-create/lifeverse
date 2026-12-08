import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LIFEVERSE — Every choice creates a life",
  description: "A text-first life simulation where every choice shapes your story."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
