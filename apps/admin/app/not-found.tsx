import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[60vh] place-items-center p-6 text-center">
      <div>
        <h1 className="text-2xl font-semibold">Not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">This item doesn&apos;t exist, or it was deleted.</p>
        <Link href="/" className="mt-4 inline-block text-sm text-brand-ink hover:underline">Back to the dashboard</Link>
      </div>
    </main>
  );
}
