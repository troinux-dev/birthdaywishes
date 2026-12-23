import Link from "next/link";
import { BRAND } from "@/lib/brand";
import LogoMark from "./LogoMark";
import SignedInMenu from "./app/SignedInMenu";

/** Simple, readable page for the privacy policy and terms (needed for Google brand verification too). */
export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="legal">
      <header className="legal-head">
        <Link href="/" className="brand-mark"><LogoMark size={36} animate /><span>{BRAND.name}</span></Link>
      </header>
      <article className="legal-body">
        <h1>{title}</h1>
        <p className="legal-updated">Last updated {updated}</p>
        {children}
        <p className="legal-contact">
          {BRAND.contact
            ? <>Questions or requests? Email <a href={`mailto:${BRAND.contact}`}>{BRAND.contact}</a>.</>
            : <>Questions or requests about your information? A {BRAND.name} contact address is coming soon and will be listed here.</>}
        </p>
      </article>
      <footer className="site-foot">
        <Link href="/">Home</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link>
      </footer>
      <SignedInMenu />
    </main>
  );
}
