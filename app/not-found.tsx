import type { Metadata } from "next";
import NotFoundNotice from "@/components/NotFoundNotice";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: false } };

/** Every unknown address shows the Wish Well not-found page, not the framework's default. */
export default function NotFound() {
  return <NotFoundNotice />;
}
