"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { PostPreview } from "@/components/admin/PostPreview";
import { adminRequest } from "@/lib/admin-api";
import { AdminApiError } from "@/lib/admin-http";
import {
  LIMITS,
  emptyPostForm,
  formFromPost,
  formsEqual,
  mapServerErrors,
  toPostRequest,
  validatePostForm,
  visibilityHint,
  type FormErrors,
  type PostFormValues,
} from "@/lib/admin-posts";
import type { AdminPost } from "@/lib/admin-types";

const INPUT = "mt-1 w-full rounded-md border border-border bg-background px-3 py-2 aria-[invalid=true]:border-red-500";
const BUTTON = "rounded-md border border-border px-3 py-1.5 text-sm hover:border-accent disabled:opacity-60";

// Form alanı adı ile hata anahtarı farklı olanlar.
const ERROR_KEY: Partial<Record<keyof PostFormValues, keyof FormErrors>> = {
  publishedAtLocal: "publishedAt",
  tagsText: "tags",
};

function aria(id: string, error: string | undefined, hasHint: boolean) {
  const described = [hasHint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ");
  return { "aria-invalid": error ? true : undefined, "aria-describedby": described || undefined } as const;
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function PostForm({ post }: { post: AdminPost | null }) {
  const router = useRouter();
  const [saved, setSaved] = useState<AdminPost | null>(post);
  const [baseline, setBaseline] = useState<PostFormValues>(() => (post ? formFromPost(post) : emptyPostForm()));
  const [values, setValues] = useState<PostFormValues>(baseline);
  const [errors, setErrors] = useState<FormErrors>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const previewContent = useDeferredValue(values.contentMarkdown);
  const dirty = !formsEqual(values, baseline);

  // Sekme kapatılırken ya da sayfa yenilenirken kaydedilmemiş değişiklik için tarayıcı sorar.
  useEffect(() => {
    if (!dirty) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function set<K extends keyof PostFormValues>(key: K, value: PostFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setNotice(null);
    const errorKey = ERROR_KEY[key] ?? (key as keyof FormErrors);
    setErrors((current) => (current[errorKey] ? { ...current, [errorKey]: undefined } : current));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) {
      return;
    }
    setNotice(null);
    setGeneral(null);
    const found = validatePostForm(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setGeneral("Please fix the highlighted fields.");
      return;
    }

    setSaving(true);
    try {
      const body = toPostRequest(values);
      const result =
        saved === null
          ? await adminRequest<AdminPost>("/posts", { method: "POST", json: body })
          : await adminRequest<AdminPost>(`/posts/${saved.id}`, { method: "PUT", json: body });
      if (saved === null) {
        // Adresi yeni yazının sayfasına çevir (sayfa yeniden yüklenmez), sonraki kayıtlar güncelleme olur.
        window.history.replaceState(null, "", `/admin/posts/${result.id}`);
      }
      const fresh = formFromPost(result);
      setSaved(result);
      setBaseline(fresh);
      setValues(fresh);
      setErrors({});
      setNotice("Saved.");
    } catch (error) {
      if (error instanceof AdminApiError) {
        const mapped = mapServerErrors(error);
        setErrors(mapped.fields);
        setGeneral(mapped.general ?? "Please fix the highlighted fields.");
      } else {
        setGeneral("The post could not be saved. Please try again.");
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
      await adminRequest(`/posts/${saved.id}`, { method: "DELETE" });
      router.replace("/admin/posts");
    } catch {
      setGeneral("The post could not be deleted. Please try again.");
      setConfirmDelete(false);
      setDeleting(false);
    }
  }

  const hint = visibilityHint(values.status, values.publishedAtLocal);

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <Link href="/admin/posts" className="text-sm text-muted hover:text-foreground">
            ← All posts
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{saved ? "Edit post" : "New post"}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span aria-live="polite" className="text-muted">
            {dirty ? "Unsaved changes" : notice ?? ""}
          </span>
          {saved?.visibility === "LIVE" && (
            <a
              href={`/blog/${encodeURIComponent(saved.slug)}`}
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
              maxLength={LIMITS.title}
              value={values.title}
              onChange={(e) => set("title", e.target.value)}
              className={INPUT}
              {...aria("title", errors.title, false)}
            />
          </Field>

          <Field
            id="summary"
            label="Summary"
            hint={`Shown in lists and when the post is shared. ${values.summary.length}/${LIMITS.summary}`}
            error={errors.summary}
          >
            <textarea
              id="summary"
              rows={3}
              maxLength={LIMITS.summary}
              value={values.summary}
              onChange={(e) => set("summary", e.target.value)}
              className={INPUT}
              {...aria("summary", errors.summary, true)}
            />
          </Field>

          <Field id="content" label="Content (Markdown)" error={errors.contentMarkdown}>
            <textarea
              id="content"
              rows={24}
              maxLength={LIMITS.content}
              spellCheck
              value={values.contentMarkdown}
              onChange={(e) => set("contentMarkdown", e.target.value)}
              className={`${INPUT} font-mono text-sm leading-6`}
              {...aria("content", errors.contentMarkdown, false)}
            />
          </Field>

          <Field
            id="tags"
            label="Tags"
            hint={`Separate with commas, up to ${LIMITS.tags}. New tags are created automatically.`}
            error={errors.tags}
          >
            <input
              id="tags"
              type="text"
              value={values.tagsText}
              onChange={(e) => set("tagsText", e.target.value)}
              className={INPUT}
              {...aria("tags", errors.tags, true)}
            />
          </Field>

          <Field
            id="cover"
            label="Cover image address (optional)"
            hint="Only images from this site (/api/public/media/...) are displayed. Uploading will be added in a later step."
            error={errors.coverImageUrl}
          >
            <input
              id="cover"
              type="text"
              maxLength={LIMITS.cover}
              value={values.coverImageUrl}
              onChange={(e) => set("coverImageUrl", e.target.value)}
              className={INPUT}
              {...aria("cover", errors.coverImageUrl, true)}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="language" label="Language" error={errors.language}>
              <select
                id="language"
                value={values.language}
                onChange={(e) => set("language", e.target.value)}
                className={INPUT}
                {...aria("language", errors.language, false)}
              >
                <option value="tr">Turkish</option>
                <option value="en">English</option>
              </select>
            </Field>

            <Field id="status" label="Status">
              <select
                id="status"
                value={values.status}
                onChange={(e) => set("status", e.target.value === "PUBLISHED" ? "PUBLISHED" : "DRAFT")}
                className={INPUT}
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
              </select>
            </Field>
          </div>

          {values.status === "PUBLISHED" && (
            <Field id="publishedAt" label="Publish date and time (optional)" error={errors.publishedAt}>
              <input
                id="publishedAt"
                type="datetime-local"
                value={values.publishedAtLocal}
                onChange={(e) => set("publishedAtLocal", e.target.value)}
                className={INPUT}
                {...aria("publishedAt", errors.publishedAt, false)}
              />
            </Field>
          )}
          <p className="text-sm text-muted" aria-live="polite">
            {hint}
          </p>

          <Field
            id="slug"
            label="Address (slug)"
            hint={
              saved
                ? "Changing the address breaks existing links to this post."
                : "Leave empty to generate it from the title."
            }
            error={errors.slug}
          >
            <input
              id="slug"
              type="text"
              maxLength={LIMITS.slug}
              value={values.slug}
              onChange={(e) => set("slug", e.target.value)}
              className={`${INPUT} font-mono text-sm`}
              {...aria("slug", errors.slug, true)}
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
                  <span>Delete this post permanently?</span>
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
            <PostPreview
              title={values.title}
              summary={values.summary}
              content={previewContent}
              language={values.language}
            />
          </aside>
        )}
      </div>
    </form>
  );
}
