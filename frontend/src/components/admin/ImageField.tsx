"use client";

import { useRef, useState } from "react";
import { BUTTON, Field, INPUT, ariaFor } from "@/components/admin/FormField";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { isSiteMediaPath } from "@/lib/format";

type Props = {
  id: string;
  label: string;
  hint?: string;
  value: string;
  error?: string;
  maxLength: number;
  /** false: adres elle yazılamaz, yalnızca kütüphaneden seçilir. */
  allowManual: boolean;
  onChange: (value: string) => void;
};

export function ImageField({ id, label, hint, value, error, maxLength, allowManual, onChange }: Props) {
  const [picking, setPicking] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const trimmed = value.trim();
  const preview = isSiteMediaPath(trimmed) ? trimmed : null;

  function closePicker() {
    setPicking(false);
    opener.current?.focus();
  }

  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <div className="mt-1 flex flex-wrap items-start gap-3">
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-20 w-20 shrink-0 rounded-md border border-border object-cover" />
        )}
        <div className="min-w-0 flex-1 basis-60">
          <input
            id={id}
            type="text"
            readOnly={!allowManual}
            maxLength={maxLength}
            value={value}
            placeholder={allowManual ? "" : "No image chosen"}
            onChange={(e) => onChange(e.target.value)}
            className={INPUT.replace("mt-1 ", "")}
            {...ariaFor(id, error, Boolean(hint))}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <button ref={opener} type="button" onClick={() => setPicking(true)} className={BUTTON}>
              Choose from library
            </button>
            {value && (
              <button type="button" onClick={() => onChange("")} className={BUTTON}>
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
      {picking && (
        <MediaPicker
          title={`Choose an image: ${label}`}
          onSelect={(url) => {
            onChange(url);
            closePicker();
          }}
          onClose={closePicker}
        />
      )}
    </Field>
  );
}
