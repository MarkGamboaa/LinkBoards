import BrandLogo from "./BrandLogo";

// The same address shown as "User support email" on the Google sign-in screen. Change it in both places together.
const CONTACT_EMAIL = "gamboamark21@gmail.com";
const UPDATED = "December 3, 2026";

function Section({ title, children }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-extrabold tracking-[-0.01em] text-base-content">{title}</h2>
      <div className="flex flex-col gap-2 text-charcoal">{children}</div>
    </section>
  );
}

// Plain-language privacy policy, linked from Google's sign-in screen. Keep it in step with what the app really does.
export default function PrivacyPage({ onBack }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="cover-band flex items-center justify-between gap-2 px-4 py-3 sm:px-10 sm:py-4">
        <BrandLogo />
        <button type="button" className="btn btn-sm btn-ghost" onClick={onBack}>
          <svg aria-hidden="true" className="mr-1 inline-block h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-16 pt-8 sm:px-6">
        <article className="sheet flex flex-col gap-6 px-6 py-8 sm:px-10">
          <div>
            <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-base-content sm:text-4xl">Privacy policy</h1>
            <p className="mt-1 text-sm text-steel">Last updated {UPDATED}</p>
          </div>

          <p className="text-charcoal">LinkBoards lets you save links into boards and share them. This page explains what we store, why, and how to delete it.</p>

          <Section title="What we store">
            <ul className="list-disc space-y-1 pl-5">
              <li><strong>Account:</strong> your email address, first and last name, nickname, and profile picture if you add one. If you sign in with Google, we receive your name, email and profile picture from Google.</li>
              <li><strong>Your boards:</strong> board names, the links you save, and any titles, tags, notes and page previews attached to them.</li>
              <li><strong>Sharing:</strong> which boards are public, and who you have invited to collaborate.</li>
              <li><strong>Preferences:</strong> display settings such as whether website addresses are shown.</li>
            </ul>
            <p>We don’t sell your data, show ads, or use tracking or analytics cookies.</p>
          </Section>

          <Section title="Who can see what">
            <ul className="list-disc space-y-1 pl-5">
              <li><strong>Private boards</strong> are visible only to you and the people you invite.</li>
              <li><strong>Public boards</strong> can be seen by anyone, along with your nickname.</li>
              <li><strong>Collaborators</strong> see each other’s nicknames. Only a board’s owner sees collaborators’ email addresses.</li>
            </ul>
          </Section>

          <Section title="Services we rely on">
            <ul className="list-disc space-y-1 pl-5">
              <li><strong>Google Firebase</strong> handles sign-in and passwords. We never see your password.</li>
              <li><strong>Supabase</strong> stores your profile and boards. <strong>Render</strong> runs our server and <strong>Vercel</strong> hosts the website.</li>
              <li><strong>Cloudinary</strong> stores profile pictures.</li>
              <li><strong>Microlink</strong> receives a link’s address when you add it, to fetch its title and preview. <strong>Google</strong> receives a site’s domain to show its icon.</li>
              <li>Previews of YouTube, TikTok, Instagram and Facebook links are loaded from those sites, which may apply their own policies.</li>
            </ul>
          </Section>

          <Section title="Stored on your device">
            <p>Your browser keeps your sign-in session, a copy of your boards so the dashboard opens quickly, and your theme and view settings. Logging out clears the copy of your boards.</p>
          </Section>

          <Section title="Deleting your data">
            <p>You can delete your account at any time from <strong>Profile → Delete account</strong>. This permanently removes your profile, boards and links. You can download a copy first from <strong>Profile → Your data → Export</strong>.</p>
          </Section>

          <Section title="Contact">
            <p>Questions or requests about your data: <a className="font-semibold text-link underline-offset-2 hover:underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
          </Section>
        </article>
      </main>
    </div>
  );
}
