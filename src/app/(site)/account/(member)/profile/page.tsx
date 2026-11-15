import type { Metadata } from "next";
import { ProfileView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My profile",
  robots: { index: false, follow: false },
};

export default function AccountProfilePage() {
  return <ProfileView locale="en" />;
}
