import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy" updated="23 December 2026">
      <p>{BRAND.name} lets people make birthday pages and lets their friends and family leave wishes, photos and videos. This policy explains what we collect, why, and the choices you have. We keep it short and plain.</p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Your account</strong> (if you make pages): your name, email address and a password, or the name and email Google shares when you choose “Continue with Google”. We never see your Google password.</li>
        <li><strong>Pages you make</strong>: the birthday person’s first name, surname, date of birth, the theme, the tagline, and the photos and videos you upload.</li>
        <li><strong>Wishes from guests</strong>: the name a guest types (optional) and their message. Guests don’t need an account.</li>
        <li><strong>Reactions</strong>: counts only (for example “12 ❤️”). We don’t record who reacted.</li>
        <li><strong>Reports</strong>: if you report a page, the reason, your note and (only if you give it) your email, plus a one-way code made from a random key in your browser so the same browser can’t report a page more than once a day. Page owners never see who reported their page.</li>
        <li><strong>Page views</strong>: when someone opens a birthday page, we count their device once so the page owner can see how many guests have seen it. We store only one-way codes made from the browser’s settings (such as screen size, language and time zone), the network address and a random key in the browser, mixed with the page so a device can’t be followed from page to page. We never store the network address itself, and owners see numbers only, never who visited.</li>
        <li><strong>Notifications</strong>: if you turn on notifications (as a guest with “Remind me”, or as a page owner on your phone or computer), we keep the address your browser gives us for sending them. Turning them off deletes it.</li>
        <li><strong>On your device</strong>: your sign-in session, and small notes so the page remembers your own reactions and wish drafts. These stay in your browser’s storage.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To show birthday pages to people who have the link, and to let page owners manage their pages.</li>
        <li>To send account emails, such as verifying your address or resetting your password.</li>
        <li>To keep the service safe, for example by limiting how many wishes can be posted at once.</li>
      </ul>
      <p>We don’t sell your information, show ads, or use advertising or tracking cookies.</p>

      <h2>Who can see what</h2>
      <ul>
        <li>A birthday page, with its wishes, photos and videos, can be seen by <strong>anyone who has its link</strong>. Pages are kept out of search engines.</li>
        <li>Wishes stay sealed until the birthday; only the page’s owner can read them early.</li>
        <li>Only the page’s owner and our administrators can change or delete a page.</li>
      </ul>

      <h2>Where it’s stored</h2>
      <p>Your data is stored with our database and file-storage provider (Supabase) and the app is served by our hosting provider. They process it only to run {BRAND.name} for us.</p>

      <h2>Keeping and deleting</h2>
      <ul>
        <li>Page owners can delete a page at any time; its wishes, photos and videos are deleted with it.</li>
        <li>To delete your account, or to ask what we hold about you, contact us (see below). We’ll respond within 30 days.</li>
        <li>If you’re a guest and want a wish removed, ask the page owner or contact us.</li>
      </ul>

      <h2>Children</h2>
      <p>Accounts are for adults (18 or older). Pages can be about children, but they’re made and managed by an adult, such as a parent.</p>

      <h2>Your rights</h2>
      <p>Depending on where you live (for example under South Africa’s POPIA or the EU’s GDPR), you can ask to see, correct or delete your personal information, or object to how we use it. Contact us and we’ll help.</p>

      <h2>Changes</h2>
      <p>If we change this policy, we’ll update the date at the top. Big changes will be shown in the app.</p>
    </LegalPage>
  );
}
