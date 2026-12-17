"use client";

import { useEffect, useState } from "react";
import { useAdminSession } from "@/components/admin/AdminSession";
import { adminRequest, fetchCvAvailable } from "@/lib/admin-api";

type Stats = {
  unread: number | null;
  drafts: number | null;
  published: number | null;
  projects: number | null;
  cv: boolean | null;
};

function fulfilled<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === "fulfilled" ? result.value : null;
}

function Card({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function AdminDashboard() {
  const session = useAdminSession();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      adminRequest<{ count: number }>("/messages/unread-count"),
      adminRequest<{ totalElements: number }>("/posts?status=DRAFT&size=1"),
      adminRequest<{ totalElements: number }>("/posts?status=PUBLISHED&size=1"),
      adminRequest<unknown[]>("/projects"),
      fetchCvAvailable(),
    ]).then(([unread, drafts, published, projects, cv]) => {
      if (cancelled) {
        return;
      }
      setStats({
        unread: fulfilled(unread)?.count ?? null,
        drafts: fulfilled(drafts)?.totalElements ?? null,
        published: fulfilled(published)?.totalElements ?? null,
        projects: fulfilled(projects)?.length ?? null,
        cv: fulfilled(cv),
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const show = (value: number | null) => (stats === null ? "…" : value === null ? "—" : String(value));
  const cvText = stats === null ? "…" : stats.cv === null ? "—" : stats.cv ? "Uploaded" : "Missing";

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="mt-1 text-muted">Signed in as {session.email}.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card label="Unread messages" value={show(stats?.unread ?? null)} />
        <Card label="Draft posts" value={show(stats?.drafts ?? null)} />
        <Card label="Published posts" value={show(stats?.published ?? null)} hint="Includes scheduled posts" />
        <Card label="Projects" value={show(stats?.projects ?? null)} />
        <Card label="CV" value={cvText} />
        <Card
          label="Two-factor sign-in"
          value={session.twoFactorEnabled ? "On" : "Off"}
          hint={session.twoFactorEnabled ? undefined : "Turn it on before going live"}
        />
      </div>
    </div>
  );
}
