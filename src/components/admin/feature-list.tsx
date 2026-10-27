"use client";

import { useState } from "react";
import { CloseIcon, PlusIcon } from "@/components/icons";

export function FeatureList({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState("");

  function add() {
    const feature = draft.trim();
    if (!feature) return;
    if (value.some((item) => item.toLowerCase() === feature.toLowerCase())) {
      setDraft("");
      return;
    }
    onChange([...value, feature].slice(0, 12));
    setDraft("");
  }

  return (
    <div>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((feature, index) => (
            <li
              key={`${feature}-${index}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface py-1 pl-3 pr-1.5 text-xs font-medium text-ink-soft ring-1 ring-line"
            >
              {feature}
              <button
                type="button"
                onClick={() => onChange(value.filter((_, position) => position !== index))}
                className="grid h-5 w-5 place-items-center rounded-full text-faint transition hover:bg-red-50 hover:text-red-600"
                aria-label={`Remove ${feature}`}
              >
                <CloseIcon className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
          }}
          placeholder={value.length ? "Add another feature…" : "e.g. Face ID, 5G, MagSafe compatible"}
          className="field flex-1"
          disabled={value.length >= 12}
        />
        <button
          type="button"
          onClick={add}
          disabled={!draft.trim() || value.length >= 12}
          className="btn btn-outline px-3 disabled:opacity-50"
          aria-label="Add feature"
        >
          <PlusIcon className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-2 text-[11px] text-faint">
        {value.length}/12 · press Enter to add. These appear as bullet points on the product page.
      </p>
    </div>
  );
}
