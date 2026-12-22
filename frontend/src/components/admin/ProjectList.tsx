"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminRequest } from "@/lib/admin-api";
import type { AdminProject } from "@/lib/admin-types";

type State = { kind: "loading" } | { kind: "error" } | { kind: "ready"; projects: AdminProject[] };

export function ProjectList() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminRequest<AdminProject[]>("/projects")
      .then((projects) => {
        if (!cancelled) {
          setState({ kind: "ready", projects });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ kind: "error" });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
        <Link
          href="/admin/projects/new"
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
        >
          New project
        </Link>
      </div>

      {state.kind === "loading" && (
        <p role="status" className="mt-6 text-muted">
          Loading…
        </p>
      )}
      {state.kind === "error" && (
        <div role="alert" className="mt-6 rounded-md border border-red-500 p-4">
          <p className="font-medium">The projects could not be loaded.</p>
          <button
            type="button"
            onClick={() => {
              setState({ kind: "loading" });
              setTick((value) => value + 1);
            }}
            className="mt-3 rounded-md border border-border px-3 py-1.5 text-sm hover:border-accent"
          >
            Try again
          </button>
        </div>
      )}
      {state.kind === "ready" &&
        (state.projects.length === 0 ? (
          <p className="mt-6 text-muted">No projects yet.</p>
        ) : (
          <ul className="mt-6 divide-y divide-border overflow-hidden rounded-lg border border-border">
            {state.projects.map((project) => (
              <li key={project.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <Link href={`/admin/projects/${project.id}`} className="break-words font-medium hover:text-accent">
                    {project.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted">Sort order: {project.sortOrder}</p>
                  {project.technologies.length > 0 && (
                    <p className="mt-1 break-words text-xs text-muted">{project.technologies.join(", ")}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {project.featured && (
                    <span className="rounded-full border border-accent px-2 py-0.5 text-xs text-accent">Featured</span>
                  )}
                  <span
                    className={`rounded-full border px-2 py-0.5 text-xs ${
                      project.published
                        ? "border-green-600 text-green-700 dark:text-green-400"
                        : "border-border text-muted"
                    }`}
                  >
                    {project.published ? "Published" : "Hidden"}
                  </span>
                  {project.published && (
                    <a
                      href={`/projects/${encodeURIComponent(project.slug)}`}
                      target="_blank"
                      rel="noopener"
                      className="text-sm text-accent hover:underline"
                    >
                      View
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
