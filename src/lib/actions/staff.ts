"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/activity";
import { endSessionsFor, hashPassword, requirePermission } from "@/lib/auth";
import { isAdminRole, grantableModules, type AdminModule, type AdminRole } from "@/lib/roles";
import { prisma } from "@/lib/db";

export type StaffFormState = { error: string } | { ok: true; message?: string } | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function roleFrom(formData: FormData): AdminRole {
  const role = str(formData, "role");
  return isAdminRole(role) ? role : "staff";
}

/** Extra modules the owner grants on top of the role defaults. */
function grantsFrom(formData: FormData): string[] {
  const grantable = new Set(grantableModules());
  return [...new Set(formData.getAll("grants").map(String))]
    .filter((grant) => grantable.has(grant as AdminModule))
    .slice(0, 20);
}

export async function createStaff(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const actor = await requirePermission("staff");

  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = roleFrom(formData);

  if (name.length < 2) return { error: "Enter the staff member's name." };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Set a password with at least 8 characters." };

  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (existing) return { error: "An account already uses that email address." };

  const user = await prisma.adminUser.create({
    data: {
      name,
      email,
      passwordHash: hashPassword(password),
      role,
      active: true,
      grants: JSON.stringify(grantsFrom(formData)),
    },
  });

  await logActivity({
    actor,
    action: "staff.created",
    entityType: "admin_user",
    entityId: user.id,
    summary: `Staff account created — ${name} (${role})`,
    meta: { role, email },
  });

  revalidatePath("/admin/staff");
  return { ok: true, message: `${name} can now sign in as ${role}.` };
}

export async function updateStaff(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const actor = await requirePermission("staff");

  const id = str(formData, "id");
  const name = str(formData, "name");
  const role = roleFrom(formData);
  const active = formData.get("active") === "on";
  const password = String(formData.get("password") ?? "");

  if (!id) return { error: "Missing staff account." };
  if (name.length < 2) return { error: "Enter the staff member's name." };
  if (password && password.length < 8) {
    return { error: "A new password must be at least 8 characters." };
  }

  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) return { error: "Staff account not found." };

  if (target.id === actor.id && (!active || role !== "owner")) {
    return { error: "You cannot deactivate or demote your own owner account." };
  }

  if (target.active && target.role === "owner" && (!active || role !== "owner")) {
    const otherOwners = await prisma.adminUser.count({
      where: { role: "owner", active: true, id: { not: target.id } },
    });
    if (otherOwners === 0) return { error: "Keep at least one active owner account." };
  }

  const grants = grantsFrom(formData);

  await prisma.adminUser.update({
    where: { id },
    data: {
      name,
      role,
      active,
      grants: JSON.stringify(grants),
      ...(password ? { passwordHash: hashPassword(password) } : {}),
    },
  });

  // A new password or a deactivation signs the account out everywhere at once.
  if (password || !active) await endSessionsFor(id, { keepCurrent: id === actor.id });

  await logActivity({
    actor,
    action: "staff.updated",
    entityType: "admin_user",
    entityId: id,
    summary: `Staff account updated — ${name} (${role}${active ? "" : ", deactivated"})${password ? ", password reset" : ""}`,
    meta: { role, active, passwordReset: Boolean(password), grants },
  });

  revalidatePath("/admin/staff");
  revalidatePath(`/admin/staff/${id}`);
  return { ok: true, message: password ? "Account and password updated." : "Staff account updated." };
}
