// Public page: Google's Branding screen needs a privacy policy address.
const CONTACT_EMAIL = "muhammedhisham9551@gmail.com";

const sections = [
  [
    "What we collect",
    "From Google sign-in: your name, email address and basic profile information. In the app: your register number, batch, category, study dates, activity claims, the Google Drive links you give as evidence, and the review decisions on them.",
  ],
  [
    "Why we use it",
    "Only to sign you in and to record, review and report KTU activity points.",
  ],
  [
    "Who can see it",
    "You, your assigned SFA and the administrators. The data is stored with Supabase and the app is hosted on Vercel. We do not sell it or use it for advertising.",
  ],
  [
    "Keeping and removing it",
    "It is kept while needed for your activity point record. Contact us to ask for a correction or removal.",
  ],
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Privacy policy</h1>
      <p>KTU Activity Point Management System.</p>
      {sections.map(([title, text]) => (
        <section key={title} className="space-y-2">
          <h2 className="text-lg font-medium">{title}</h2>
          <p>{text}</p>
        </section>
      ))}
      <p>Contact: {CONTACT_EMAIL}</p>
    </main>
  );
}
