"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { requirePermission } from "@/lib/auth";
import { linkCustomer, phoneKey } from "@/lib/customers";
import { prisma } from "@/lib/db";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

/** Creates (or links to an existing) customer from the admin list page. */
export async function createCustomer(formData: FormData): Promise<void> {
  const admin = await requirePermission("customers");

  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase();
  const phone = str(formData, "phone");
  const emirate = str(formData, "emirate");
  const address = str(formData, "address");
  const notes = str(formData, "notes");
  const marketingConsent = formData.get("marketingConsent") === "on";

  // Phone is required; email is optional but must be valid when given.
  if (!name || (email && !EMAIL_RE.test(email)) || !phone) return;

  const id = await linkCustomer(prisma, {
    name,
    email,
    phone,
    emirate: emirate || null,
    address: address || null,
    marketingConsent,
  });
  if (!id) return;

  if (notes || marketingConsent) {
    await prisma.customer.update({
      where: { id },
      data: { ...(notes ? { notes } : {}), ...(marketingConsent ? { marketingConsent: true } : {}) },
    });
  }

  await logActivity({
    actor: admin,
    action: "customer.created",
    entityType: "customer",
    entityId: id,
    summary: `Customer added by hand — ${name}`,
  });

  revalidatePath("/admin/customers");
  redirect(`/admin/customers/${id}`);
}

export async function updateCustomer(formData: FormData): Promise<void> {
  const admin = await requirePermission("customers");

  const id = str(formData, "id");
  if (!id) return;

  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase();
  const phone = str(formData, "phone");
  const emirate = str(formData, "emirate");
  const address = str(formData, "address");
  const notes = str(formData, "notes");
  const marketingConsent = formData.get("marketingConsent") === "on";

  if (!name || (email && !EMAIL_RE.test(email)) || !phone) {
    redirect(`/admin/customers/${id}?error=1`);
  }

  const existing = await prisma.customer.findUnique({ where: { id } });
  if (!existing) redirect("/admin/customers");

  await prisma.customer.update({
    where: { id },
    data: {
      name,
      email,
      phone,
      phoneKey: phoneKey(phone),
      emirate: emirate || null,
      address: address || null,
      notes: notes || null,
      marketingConsent,
    },
  });

  await logActivity({
    actor: admin,
    action: "customer.updated",
    entityType: "customer",
    entityId: id,
    summary: `Customer profile updated — ${name}`,
  });

  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${id}`);
  redirect(`/admin/customers/${id}?saved=1`);
}

export async function deleteCustomer(formData: FormData): Promise<void> {
  const admin = await requirePermission("customers");
  const id = str(formData, "id");
  if (!id) return;

  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) return;

  // The orders keep their name/phone snapshot; only the link is dropped.
  await prisma.customer.delete({ where: { id } });

  await logActivity({
    actor: admin,
    action: "customer.deleted",
    entityType: "customer",
    entityId: id,
    summary: `Customer deleted — ${customer.name} (order history kept)`,
  });

  revalidatePath("/admin/customers");
  revalidatePath("/admin/orders");
  redirect("/admin/customers");
}
