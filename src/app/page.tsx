// Temporary start page. The real landing page comes from the Figma student app.
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6">
      <div className="rounded-2xl border border-line bg-white p-8">
        <h1 className="text-3xl font-bold text-brand">KeyTrack</h1>
        <p className="mt-3 text-ink-soft">
          Track a dorm key replacement from report to pickup.
        </p>
        <p className="mt-6 text-sm text-ink-muted">
          Demo in progress. Fake data only.
        </p>
      </div>
    </main>
  );
}
