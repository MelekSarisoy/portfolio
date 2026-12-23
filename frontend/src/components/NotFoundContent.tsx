import Link from "next/link";

export function NotFoundContent() {
  return (
    <div className="py-10 text-center">
      <p className="text-gradient text-6xl font-semibold tracking-tight sm:text-7xl">404</p>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="mx-auto mt-2 max-w-md text-muted">
        The page you are looking for does not exist or has moved.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-md bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
      >
        Back to home
      </Link>
    </div>
  );
}
