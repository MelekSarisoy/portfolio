"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProjectForm } from "@/components/admin/ProjectForm";
import { adminRequest } from "@/lib/admin-api";
import { AdminApiError } from "@/lib/admin-http";
import type { AdminProject } from "@/lib/admin-types";

type State = { kind: "loading" } | { kind: "missing" } | { kind: "error" } | { kind: "ready"; project: AdminProject };

export function EditProject({ id }: { id: number }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    adminRequest<AdminProject>(`/projects/${id}`)
      .then((project) => {
        if (!cancelled) {
          setState({ kind: "ready", project });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState(error instanceof AdminApiError && error.status === 404 ? { kind: "missing" } : { kind: "error" });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (state.kind === "loading") {
    return (
      <p role="status" className="text-muted">
        Loading…
      </p>
    );
  }
  if (state.kind === "missing") {
    return (
      <div>
        <p className="font-medium">This project could not be found.</p>
        <Link href="/admin/projects" className="mt-2 inline-block text-accent hover:underline">
          ← All projects
        </Link>
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <div role="alert" className="rounded-md border border-red-500 p-4">
        <p className="font-medium">The project could not be loaded.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-3 rounded-md border border-border px-3 py-1.5 text-sm hover:border-accent"
        >
          Try again
        </button>
      </div>
    );
  }
  return <ProjectForm project={state.project} />;
}
