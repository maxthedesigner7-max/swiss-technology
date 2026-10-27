import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "@/components/icons";
import { StaffEditForm } from "@/components/admin/staff-edit-form";
import { requirePermission } from "@/lib/auth";
import { parseGrants } from "@/lib/roles";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Edit staff — Admin" };

export default async function AdminStaffDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePermission("staff");
  const { id } = await params;

  const member = await prisma.adminUser.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, active: true, grants: true },
  });

  if (!member) notFound();

  const memberWithGrants = {
    ...member,
    grants: parseGrants(member.grants),
  };

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <Link
            href="/admin/staff"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition hover:text-brand"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            All staff
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">{member.name}</h1>
          <p className="mt-1 text-sm text-muted">{member.email}</p>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <StaffEditForm member={memberWithGrants} isSelf={actor.id === member.id} />
      </div>
    </>
  );
}
