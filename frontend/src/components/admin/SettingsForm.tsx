"use client";

import { useDeferredValue, useEffect, useState, type FormEvent } from "react";
import { BUTTON, Field, INPUT, ariaFor } from "@/components/admin/FormField";
import { ImageField } from "@/components/admin/ImageField";
import { Markdown } from "@/components/Markdown";
import { adminRequest } from "@/lib/admin-api";
import { AdminApiError } from "@/lib/admin-http";
import {
  SETTING_FIELDS,
  emptySettings,
  mapSettingsServerError,
  settingsChanges,
  settingsFromViews,
  validateSettings,
  type SettingKey,
  type SettingsErrors,
  type SettingsFormValues,
} from "@/lib/admin-settings";
import type { SettingView } from "@/lib/admin-types";

type Load = { kind: "loading" } | { kind: "error" } | { kind: "ready" };

export function SettingsForm() {
  const [tick, setTick] = useState(0);
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [baseline, setBaseline] = useState<SettingsFormValues>(emptySettings);
  const [values, setValues] = useState<SettingsFormValues>(emptySettings);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const aboutPreview = useDeferredValue(values["public.about_markdown"]);
  const dirty = Object.keys(settingsChanges(values, baseline)).length > 0;

  useEffect(() => {
    let cancelled = false;
    adminRequest<SettingView[]>("/settings")
      .then((views) => {
        if (cancelled) {
          return;
        }
        const loaded = settingsFromViews(views);
        setBaseline(loaded);
        setValues(loaded);
        setLoad({ kind: "ready" });
      })
      .catch(() => {
        if (!cancelled) {
          setLoad({ kind: "error" });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  // Sekme kapatılırken ya da sayfa yenilenirken kaydedilmemiş değişiklik için tarayıcı sorar.
  useEffect(() => {
    if (!dirty) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function set(key: SettingKey, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setNotice(null);
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) {
      return;
    }
    setNotice(null);
    setGeneral(null);
    const found = validateSettings(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setGeneral("Please fix the highlighted fields.");
      return;
    }
    const changes = settingsChanges(values, baseline);
    if (Object.keys(changes).length === 0) {
      setNotice("Nothing to save.");
      return;
    }

    setSaving(true);
    try {
      const views = await adminRequest<SettingView[]>("/settings", { method: "PUT", json: { values: changes } });
      const fresh = settingsFromViews(views);
      setBaseline(fresh);
      setValues(fresh);
      setErrors({});
      setNotice("Saved. Changes appear on the site within a minute.");
    } catch (error) {
      if (error instanceof AdminApiError) {
        const mapped = mapSettingsServerError(error);
        setErrors(mapped.fields);
        setGeneral(mapped.general ?? "Please fix the highlighted fields.");
      } else {
        setGeneral("The settings could not be saved. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (load.kind === "loading") {
    return (
      <p role="status" className="text-muted">
        Loading…
      </p>
    );
  }
  if (load.kind === "error") {
    return (
      <div role="alert" className="rounded-md border border-red-500 p-4">
        <p className="font-medium">The settings could not be loaded.</p>
        <button
          type="button"
          onClick={() => {
            setLoad({ kind: "loading" });
            setTick((value) => value + 1);
          }}
          className={`${BUTTON} mt-3`}
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <span aria-live="polite" className="text-sm text-muted">
          {dirty ? "Unsaved changes" : notice ?? ""}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        These texts appear on the public site. Leaving a field empty and saving removes that setting.
      </p>

      {general && (
        <p role="alert" className="mt-4 rounded-md border border-red-500 p-3 text-sm text-red-600 dark:text-red-400">
          {general}
        </p>
      )}

      <div className="mt-6 space-y-6">
        {SETTING_FIELDS.map((field) => {
          const id = field.key.replace(/\./g, "-");
          const value = values[field.key];
          const error = errors[field.key];
          if (field.kind === "image") {
            return (
              <ImageField
                key={field.key}
                id={id}
                label={field.label}
                hint={field.hint}
                value={value}
                error={error}
                maxLength={field.maxLength}
                allowManual={false}
                onChange={(next) => set(field.key, next)}
              />
            );
          }
          return (
            <Field
              key={field.key}
              id={id}
              label={field.label}
              hint={`${field.hint} ${value.length}/${field.maxLength}`}
              error={error}
            >
              {field.multiline ? (
                <>
                  <textarea
                    id={id}
                    rows={14}
                    spellCheck
                    value={value}
                    onChange={(e) => set(field.key, e.target.value)}
                    className={`${INPUT} font-mono text-sm leading-6`}
                    {...ariaFor(id, error, true)}
                  />
                  <div className="mt-2">
                    <button
                      type="button"
                      aria-pressed={showPreview}
                      onClick={() => setShowPreview((current) => !current)}
                      className={BUTTON}
                    >
                      {showPreview ? "Hide preview" : "Show preview"}
                    </button>
                  </div>
                  {showPreview && (
                    <div className="mt-3 rounded-lg border border-border p-5">
                      <p className="mb-3 text-xs uppercase tracking-wide text-muted">Preview</p>
                      {aboutPreview.trim() ? (
                        <Markdown content={aboutPreview} />
                      ) : (
                        <p className="text-muted">Nothing written yet.</p>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <input
                  id={id}
                  type="text"
                  inputMode={field.kind === "url" ? "url" : undefined}
                  value={value}
                  onChange={(e) => set(field.key, e.target.value)}
                  className={INPUT}
                  {...ariaFor(id, error, true)}
                />
              )}
            </Field>
          );
        })}
      </div>

      <div className="mt-6 flex items-center gap-3 border-t border-border pt-5">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
