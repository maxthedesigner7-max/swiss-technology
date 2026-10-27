import type { Metadata } from "next";
import Link from "next/link";
import { PencilIcon, PlusIcon, UsersIcon } from "@/components/icons";
import { StaffCreateForm } from "@/components/admin/staff-create-form";
import { requirePermission } from "@/lib/auth";
import { ROLE_LABELS, type AdminRole } from "@/lib/roles";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Staff — Admin" };

const ROLE_STYLES: Record<AdminRole, string> = {
  owner: "bg-brand/8 text-brand ring-1 ring-brand/20",
  manager: "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  staff: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
};

export default async function AdminStaffPage() {
  await requirePermission("staff");

  const staff = await prisma.adminUser.findMany({
    orderBy: [{ active: "desc" }, { role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });

  const active = staff.filter((member) => member.active).length;

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Staff</h1>
            <p className="mt-1 text-sm text-muted">
              {staff.length} account{staff.length === 1 ? "" : "s"} · {active} active. Owners control the store;
              managers run operations; staff handle day-to-day sales and stock.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 px-4 py-6 sm:px-6 lg:px-8 xl:grid-cols-[1.55fr_1fr] xl:items-start">
        <section className="card overflow-hidden">
          <div className="flex items-center gap-3 border-b border-line px-5 py-4">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand/8 text-brand">
              <UsersIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-ink">Admin accounts</h2>
              <p className="mt-0.5 text-xs text-faint">Sign-in and permission state takes effect immediately.</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-surface/70 text-[11px] uppercase tracking-wider text-faint">
                <tr>
                  <th className="px-5 py-3 font-semibold">Staff member</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Last sign-in</th>
                  <th className="px-5 py-3 text-right font-semibold">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {staff.map((member) => {
                  const role = (member.role as AdminRole) in ROLE_LABELS ? (member.role as AdminRole) : "staff";
                  return (
                    <tr key={member.id} className="transition hover:bg-surface/50">
                      <td className="px-5 py-4">
                        <Link
                          href={`/admin/staff/${member.id}`}
                          className="font-semibold text-ink transition hover:text-brand"
                        >
                          {member.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-faint">{member.email}</p>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`badge ${ROLE_STYLES[role]}`}>{ROLE_LABELS[role]}</span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`badge ${
                            member.active
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                              : "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200"
                          }`}
                        >
                          {member.active ? "Active" : "Deactivated"}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-muted">
                        {member.lastLoginAt ? formatDateTime(member.lastLoginAt) : "Never"}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/admin/staff/${member.id}`}
                          className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface hover:text-ink"
                          aria-label={`Edit ${member.name}`}
                          title="Edit account"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-5">
          <StaffCreateForm />
          <section className="card p-5">
            <div className="flex items-center gap-2">
              <PlusIcon className="h-4 w-4 text-brand" />
              <h2 className="text-sm font-semibold text-ink">Safe account rules</h2>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
              <li>• You cannot deactivate or demote your own owner account.</li>
              <li>• The last active owner always stays active.</li>
              <li>• Deactivation keeps order and audit history intact.</li>
              <li>• Password resets are logged in the activity trail.</li>
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
