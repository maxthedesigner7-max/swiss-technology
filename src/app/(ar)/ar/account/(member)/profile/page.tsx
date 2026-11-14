import type { Metadata } from "next";
import { ProfileView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "الملف الشخصي والأمان",
  robots: { index: false, follow: false },
};

export default function ArabicAccountProfilePage() {
  return <ProfileView locale="ar" />;
}
