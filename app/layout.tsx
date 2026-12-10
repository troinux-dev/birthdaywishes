import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/caveat";
import "@fontsource-variable/nunito";
import "@fontsource/luckiest-guy";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import Confetti from "@/components/Confetti";

export const metadata: Metadata = {
  title: "Birthday Wishes",
  description: "A birthday celebration page with wishes, photos and videos.",
};

export const viewport: Viewport = {
  themeColor: "#140f2b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
          <Confetti />
        </AuthProvider>
      </body>
    </html>
  );
}
