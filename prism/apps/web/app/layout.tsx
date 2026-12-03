import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "PRISM — Instructional Design OS", description: "Outcome-first, AI-assisted instructional design." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
