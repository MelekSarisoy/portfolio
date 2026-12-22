"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useState, type FormEvent } from "react";
import { BUTTON, Field, INPUT, ariaFor } from "@/components/admin/FormField";
import { ProjectPreview } from "@/components/admin/ProjectPreview";
import { adminRequest } from "@/lib/admin-api";
import { AdminApiError } from "@/lib/admin-http";
import {
  PROJECT_LIMITS,
  emptyProjectForm,
  formFromProject,
  mapProjectServerErrors,
  projectFormsEqual,
  toProjectRequest,
  validateProjectForm,
  type ProjectFormErrors,
  type ProjectFormValues,
} from "@/lib/admin-projects";
import type { AdminProject } from "@/lib/admin-types";

// Form alanı adı ile hata anahtarı farklı olanlar.
const ERROR_KEY: Partial<Record<keyof ProjectFormValues, keyof ProjectFormErrors>> = {
  sortOrderText: "sortOrder",
  technologiesText: "technologies",
};

export function ProjectForm({ project }: { project: AdminProject | null }) {
  const router = useRouter();
  const [saved, setSaved] = useState<AdminProject | null>(project);
  const [baseline, setBaseline] = useState<ProjectFormValues>(() =>
    project ? formFromProject(project) : emptyProjectForm(),
  );
  const [values, setValues] = useState<ProjectFormValues>(baseline);
  const [errors, setErrors] = useState<ProjectFormErrors>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const previewDescription = useDeferredValue(values.descriptionMarkdown);
  const dirty = !projectFormsEqual(values, baseline);

  // Sekme kapatılırken ya da sayfa yenilenirken kaydedilmemiş değişiklik için tarayıcı sorar.
  useEffect(() => {
    if (!dirty) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function set<K extends keyof ProjectFormValues>(key: K, value: ProjectFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setNotice(null);
    const errorKey = ERROR_KEY[key] ?? (key as keyof ProjectFormErrors);
    setErrors((current) => (current[errorKey] ? { ...current, [errorKey]: undefined } : current));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) {
      return;
    }
    setNotice(null);
    setGeneral(null);
    const found = validateProjectForm(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setGeneral("Please fix the highlighted fields.");
      return;
    }

    setSaving(true);
    try {
      const body = toProjectRequest(values);
      const result =
        saved === null
          ? await adminRequest<AdminProject>("/projects", { method: "POST", json: body })
          : await adminRequest<AdminProject>(`/projects/${saved.id}`, { method: "PUT", json: body });
      if (saved === null) {
        // Adresi yeni projenin sayfasına çevir (sayfa yeniden yüklenmez), sonraki kayıtlar güncelleme olur.
        window.history.replaceState(null, "", `/admin/projects/${result.id}`);
      }
      const fresh = formFromProject(result);
      setSaved(result);
      setBaseline(fresh);
      setValues(fresh);
      setErrors({});
      setNotice("Saved.");
    } catch (error) {
      if (error instanceof AdminApiError) {
        const mapped = mapProjectServerErrors(error);
        setErrors(mapped.fields);
        setGeneral(mapped.general ?? "Please fix the highlighted fields.");
      } else {
        setGeneral("The project could not be saved. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (saved === null || deleting) {
      return;
    }
    setDeleting(true);
    try {
      await adminRequest(`/projects/${saved.id}`, { method: "DELETE" });
      router.replace("/admin/projects");
    } catch {
      setGeneral("The project could not be deleted. Please try again.");
      setConfirmDelete(false);
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <Link href="/admin/projects" className="text-sm text-muted hover:text-foreground">
            ← All projects
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{saved ? "Edit project" : "New project"}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span aria-live="polite" className="text-muted">
            {dirty ? "Unsaved changes" : notice ?? ""}
          </span>
          {saved?.published && (
            <a
              href={`/projects/${encodeURIComponent(saved.slug)}`}
              target="_blank"
              rel="noopener"
              className="text-accent hover:underline"
            >
              View on site
            </a>
          )}
          <button
            type="button"
            aria-pressed={showPreview}
            onClick={() => setShowPreview((current) => !current)}
            className={BUTTON}
          >
            {showPreview ? "Hide preview" : "Show preview"}
          </button>
        </div>
      </div>

      {general && (
        <p role="alert" className="mt-4 rounded-md border border-red-500 p-3 text-sm text-red-600 dark:text-red-400">
          {general}
        </p>
      )}

      <div className={`mt-6 grid gap-8 ${showPreview ? "lg:grid-cols-2" : ""}`}>
        <div className="space-y-5">
          <Field id="title" label="Title" error={errors.title}>
            <input
              id="title"
              type="text"
              maxLength={PROJECT_LIMITS.title}
              value={values.title}
              onChange={(e) => set("title", e.target.value)}
              className={INPUT}
              {...ariaFor("title", errors.title, false)}
            />
          </Field>

          <Field
            id="summary"
            label="Summary"
            hint={`Shown on the project cards. ${values.summary.length}/${PROJECT_LIMITS.summary}`}
            error={errors.summary}
          >
            <textarea
              id="summary"
              rows={3}
              maxLength={PROJECT_LIMITS.summary}
              value={values.summary}
              onChange={(e) => set("summary", e.target.value)}
              className={INPUT}
              {...ariaFor("summary", errors.summary, true)}
            />
          </Field>

          <Field id="description" label="Description (Markdown)" error={errors.descriptionMarkdown}>
            <textarea
              id="description"
              rows={18}
              maxLength={PROJECT_LIMITS.description}
              spellCheck
              value={values.descriptionMarkdown}
              onChange={(e) => set("descriptionMarkdown", e.target.value)}
              className={`${INPUT} font-mono text-sm leading-6`}
              {...ariaFor("description", errors.descriptionMarkdown, false)}
            />
          </Field>

          <Field
            id="technologies"
            label="Technologies"
            hint={`Separate with commas, up to ${PROJECT_LIMITS.technologies}. The order is kept.`}
            error={errors.technologies}
          >
            <input
              id="technologies"
              type="text"
              value={values.technologiesText}
              onChange={(e) => set("technologiesText", e.target.value)}
              className={INPUT}
              {...ariaFor("technologies", errors.technologies, true)}
            />
          </Field>

          <Field id="github" label="GitHub address (optional)" hint="Must start with https://" error={errors.githubUrl}>
            <input
              id="github"
              type="text"
              inputMode="url"
              maxLength={PROJECT_LIMITS.url}
              value={values.githubUrl}
              onChange={(e) => set("githubUrl", e.target.value)}
              className={INPUT}
              {...ariaFor("github", errors.githubUrl, true)}
            />
          </Field>

          <Field id="demo" label="Live demo address (optional)" hint="Must start with https://" error={errors.demoUrl}>
            <input
              id="demo"
              type="text"
              inputMode="url"
              maxLength={PROJECT_LIMITS.url}
              value={values.demoUrl}
              onChange={(e) => set("demoUrl", e.target.value)}
              className={INPUT}
              {...ariaFor("demo", errors.demoUrl, true)}
            />
          </Field>

          <Field
            id="sortOrder"
            label="Sort order"
            hint={`A whole number from 0 to ${PROJECT_LIMITS.sortOrderMax}. Smaller numbers come first.`}
            error={errors.sortOrder}
          >
            <input
              id="sortOrder"
              type="text"
              inputMode="numeric"
              value={values.sortOrderText}
              onChange={(e) => set("sortOrderText", e.target.value)}
              className={`${INPUT} max-w-40`}
              {...ariaFor("sortOrder", errors.sortOrder, true)}
            />
          </Field>

          <div className="space-y-3">
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={values.published}
                onChange={(e) => set("published", e.target.checked)}
                className="mt-1 h-4 w-4"
              />
              <span>
                <span className="font-medium">Published</span>
                <span className="block text-muted">Unpublished projects are only visible in this panel.</span>
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={values.featured}
                onChange={(e) => set("featured", e.target.checked)}
                className="mt-1 h-4 w-4"
              />
              <span>
                <span className="font-medium">Featured</span>
                <span className="block text-muted">Shown on the home page (only when the project is also published).</span>
              </span>
            </label>
          </div>

          <Field
            id="cover"
            label="Cover image address (optional)"
            hint="Not displayed on the site yet. The value is kept for later."
            error={errors.coverImageUrl}
          >
            <input
              id="cover"
              type="text"
              maxLength={PROJECT_LIMITS.url}
              value={values.coverImageUrl}
              onChange={(e) => set("coverImageUrl", e.target.value)}
              className={INPUT}
              {...ariaFor("cover", errors.coverImageUrl, true)}
            />
          </Field>

          <Field
            id="slug"
            label="Address (slug)"
            hint={
              saved
                ? "Changing the address breaks existing links to this project."
                : "Leave empty to generate it from the title."
            }
            error={errors.slug}
          >
            <input
              id="slug"
              type="text"
              maxLength={PROJECT_LIMITS.slug}
              value={values.slug}
              onChange={(e) => set("slug", e.target.value)}
              className={`${INPUT} font-mono text-sm`}
              {...ariaFor("slug", errors.slug, true)}
            />
          </Field>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save"}
            </button>
            {saved &&
              (confirmDelete ? (
                <span className="flex items-center gap-2 text-sm">
                  <span>Delete this project permanently?</span>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void onDelete()}
                    className="rounded-md border border-red-500 px-3 py-1.5 text-red-600 hover:bg-red-500/10 disabled:opacity-60 dark:text-red-400"
                  >
                    Yes, delete
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className={BUTTON}>
                    Cancel
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className={BUTTON}>
                  Delete
                </button>
              ))}
          </div>
        </div>

        {showPreview && (
          <aside aria-label="Preview" className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-auto">
            <ProjectPreview
              title={values.title}
              summary={values.summary}
              description={previewDescription}
              technologiesText={values.technologiesText}
              githubUrl={values.githubUrl}
              demoUrl={values.demoUrl}
            />
          </aside>
        )}
      </div>
    </form>
  );
}
