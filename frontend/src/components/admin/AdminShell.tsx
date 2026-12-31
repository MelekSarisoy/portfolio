"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AdminSessionProvider, type AdminSession } from "@/components/admin/AdminSession";
import { adminLogout, fetchAdminInfo } from "@/lib/admin-api";
import { isActiveNav } from "@/lib/admin-nav";
import { AdminApiError } from "@/lib/admin-http";

// Yeni bölümler yapıldıkça buraya eklenir.
const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/posts", label: "Posts" },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/cv", label: "CV" },
  { href: "/admin/security", label: "Security" },
];

type State = { status: "loading" } | { status: "error" } | { status: "ready"; session: AdminSession };

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<State>({ status: "loading" });
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchAdminInfo()
      .then((session) => {
        if (!cancelled) {
          setState({ status: "ready", session });
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (error instanceof AdminApiError && error.status === 401) {
          router.replace("/admin/login");
        } else {
          setState({ status: "error" });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function signOut() {
    if (signingOut) {
      return;
    }
    setSigningOut(true);
    try {
      await adminLogout();
    } catch {
      // Oturum zaten kapanmış olabilir: yine de giriş sayfasına gidilir.
    }
    router.replace("/admin/login");
  }

  if (state.status === "loading") {
    return (
      <p role="status" className="p-8 text-muted">
        Loading…
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <div role="alert" className="mx-auto max-w-md p-8">
        <p className="font-medium">The admin panel could not be reached.</p>
        <p className="mt-1 text-muted">Check that the backend is running, then try again.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-md border border-border px-4 py-2 text-sm font-medium hover:border-accent"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <AdminSessionProvider value={state.session}>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-6">
            <span className="font-semibold">Admin</span>
            <nav aria-label="Admin">
              <ul className="flex gap-4 text-sm">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActiveNav(pathname, item.href) ? "page" : undefined}
                      className={isActiveNav(pathname, item.href) ? "font-medium text-foreground" : "text-muted hover:text-foreground"}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/"
                      className= "text-muted hover:text-foreground" >
                     View site
                  </Link>
                 </li>
              </ul>
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm text-muted">
            <span>{state.session.email}</span>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="rounded-md border border-border px-3 py-1.5 text-foreground hover:border-accent disabled:opacity-60"
            >
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </header>
        {children}
      </div>
    </AdminSessionProvider>
  );
}
