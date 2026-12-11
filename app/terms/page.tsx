import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = { title: "Terms of Use" };

export default function Terms() {
  return (
    <LegalPage title="Terms of Use" updated="11 December 2026">
      <p>These terms apply when you use {BRAND.name}, whether you make a birthday page or leave a wish. By using it, you agree to them.</p>

      <h2>Using {BRAND.name}</h2>
      <ul>
        <li>You need an account to make pages, and you must be 18 or older to have one. Guests can leave wishes without an account.</li>
        <li>Keep your sign-in details safe. You’re responsible for what happens on your account.</li>
        <li>Each account can have up to 25 birthday pages.</li>
      </ul>

      <h2>Your content</h2>
      <ul>
        <li>You keep ownership of what you post: names, messages, photos and videos.</li>
        <li>You give us permission to store and show it on the page it belongs to, to anyone with the page’s link, for as long as the page exists.</li>
        <li>Only post things you have the right to share, and only share someone’s details or photos if they’d be happy with it.</li>
      </ul>

      <h2>Be kind</h2>
      <p>Don’t post anything hateful, harassing, sexual, violent, illegal or misleading, and don’t use {BRAND.name} to spam people or to break or overload the service. Page owners can hide or delete wishes on their pages, and we may remove content or close accounts that break these terms.</p>

      <h2>The service</h2>
      <ul>
        <li>{BRAND.name} is provided “as is”. We work to keep it running and your content safe, but we can’t promise it will always be available or error-free, so keep copies of photos and videos that matter to you.</li>
        <li>We may change or improve features over time.</li>
        <li>As far as the law allows, we aren’t liable for indirect losses, or for content posted by other people.</li>
      </ul>

      <h2>Ending</h2>
      <p>You can stop using {BRAND.name} and delete your pages at any time, or ask us to delete your account. How we handle your information is explained in our <a href="/privacy">Privacy Policy</a>.</p>

      <h2>Changes</h2>
      <p>If we change these terms, we’ll update the date at the top. Continuing to use {BRAND.name} after a change means you accept it.</p>
    </LegalPage>
  );
}
