"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";

export type SupplierFormState = { error: string } | null;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function revalidateSuppliers(id?: string) {
  revalidatePath("/admin/suppliers");
  revalidatePath("/admin/purchase-orders");
  if (id) revalidatePath(`/admin/suppliers/${id}`);
}

export async function saveSupplier(
  _previous: SupplierFormState,
  formData: FormData,
): Promise<SupplierFormState> {
  const actor = await requirePermission("purchasing");

  const id = str(formData, "id");
  const name = str(formData, "name").slice(0, 100);
  const contactName = str(formData, "contactName").slice(0, 100) || null;
  const phone = str(formData, "phone").slice(0, 40) || null;
  const email = str(formData, "email").slice(0, 160) || null;
  const address = str(formData, "address").slice(0, 300) || null;
  const paymentTerms = str(formData, "paymentTerms").slice(0, 80) || null;
  const notes = str(formData, "notes").slice(0, 1000) || null;
  const active = formData.get("active") === "on";

  if (name.length < 2) return { error: "Enter the supplier's name." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address, or leave it blank." };
  }

  const clash = await prisma.supplier.findUnique({ where: { name } });
  if (clash && clash.id !== id) {
    return { error: "A supplier with that name already exists." };
  }

  if (id) {
    const existing = await prisma.supplier.findUnique({ where: { id } });
    if (!existing) return { error: "That supplier no longer exists." };

    await prisma.supplier.update({
      where: { id },
      data: { name, contactName, phone, email, address, paymentTerms, notes, active },
    });

    await logActivity({
      actor,
      action: "supplier.updated",
      entityType: "supplier",
      entityId: id,
      summary: `Supplier updated — ${name}${active ? "" : " (archived)"}`,
    });

    revalidateSuppliers(id);
    redirect(`/admin/suppliers/${id}?ok=updated`);
  }

  const created = await prisma.supplier.create({
    data: { name, contactName, phone, email, address, paymentTerms, notes, active },
  });

  await logActivity({
    actor,
    action: "supplier.created",
    entityType: "supplier",
    entityId: created.id,
    summary: `Supplier added — ${name}`,
  });

  revalidateSuppliers(created.id);
  redirect(`/admin/suppliers/${created.id}?ok=created`);
}

export async function deleteSupplier(formData: FormData): Promise<void> {
  const actor = await requirePermission("purchasing");
  const id = str(formData, "id");
  if (!id) return;

  const supplier = await prisma.supplier.findUnique({ where: { id } });
  if (!supplier) redirect("/admin/suppliers");

  // Purchase orders keep their supplierName snapshot; supplierId becomes null.
  await prisma.supplier.delete({ where: { id } });

  await logActivity({
    actor,
    action: "supplier.deleted",
    entityType: "supplier",
    entityId: id,
    summary: `Supplier deleted — ${supplier.name} (purchase order history kept)`,
  });

  revalidateSuppliers();
  redirect("/admin/suppliers?ok=deleted");
}
