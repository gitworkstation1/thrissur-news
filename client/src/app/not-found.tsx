import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-5 text-center">
      <h1 className="font-title text-4xl font-bold leading-[1.08] sm:text-5xl">This page isn&apos;t here</h1>
      <p className="mt-4 text-base text-fg2">The story may have been moved or removed. The latest news is on the home page.</p>
      <Link href="/" className="mt-7 inline-flex h-11 items-center rounded-full bg-brand px-6 font-medium text-white hover:bg-brand-deep">Go to the home page</Link>
    </div>
  );
}
