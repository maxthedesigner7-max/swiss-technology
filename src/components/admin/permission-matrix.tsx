"use client";

import { ADMIN_MODULES, grantableModules } from "@/lib/roles";

/**
 * Extra access on top of the role defaults — e.g. giving a staff member the
 * reports or the discount codes without making them a manager.
 */
export function PermissionMatrix({
  selected = [],
  disabled = false,
}: {
  selected?: string[];
  disabled?: boolean;
}) {
  const grantable = grantableModules();
  const chosen = new Set(selected);

  return (
    <div className="rounded-xl border border-line bg-surface/60 p-3">
      <p className="text-xs font-semibold text-ink">Extra access</p>
      <p className="mt-0.5 text-[11px] text-faint">
        On top of what the role already allows. Store settings and staff accounts stay with the owner.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {ADMIN_MODULES.filter((module) => grantable.includes(module.key)).map((module) => (
          <label
            key={module.key}
            className="flex items-center gap-2 rounded-lg border border-line bg-white px-2.5 py-2 text-xs text-ink-soft"
          >
            <input
              type="checkbox"
              name="grants"
              value={module.key}
              defaultChecked={chosen.has(module.key)}
              disabled={disabled}
              className="h-3.5 w-3.5 rounded border-line accent-[#f10e0e]"
            />
            {module.label}
          </label>
        ))}
      </div>
    </div>
  );
}
