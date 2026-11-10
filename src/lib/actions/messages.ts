"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function toggleMessageRead(formData: FormData): Promise<void> {
  await requirePermission("messages");
  const id = str(formData, "id");
  if (!id) return;

  const message = await prisma.message.findUnique({ where: { id } });
  if (!message) return;

  await prisma.message.update({ where: { id }, data: { read: !message.read } });
  revalidatePath("/admin/messages");
  revalidatePath("/admin");
}

export async function deleteMessage(formData: FormData): Promise<void> {
  await requirePermission("messages");
  const id = str(formData, "id");
  if (!id) return;

  await prisma.message.delete({ where: { id } });
  revalidatePath("/admin/messages");
  revalidatePath("/admin");
}
