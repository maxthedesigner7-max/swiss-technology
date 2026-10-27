import type { Metadata } from "next";
import Image from "@/components/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheckIcon } from "@/components/icons";
import { LoginForm } from "@/components/admin/login-form";
import { getActiveSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin sign in" };

export default async function AdminLoginPage() {
  const session = await getActiveSession();
  if (session) redirect("/admin");

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hero-glow relative hidden flex-col justify-between p-10 text-white lg:flex">
        {/* The wordmark PNG has an opaque white background, so it sits on a white
            tile; a brightness/invert filter turns the whole image into a white box. */}
        {/* width/height match the rendered size (h-12), so Next serves a small image, not the 725px original. */}
        <div className="self-start rounded-2xl bg-white px-5 py-3 shadow-lg">
          <Image src="/logo-wordmark.png" alt="Swiss Technology" width={158} height={48} className="h-12 w-auto" />
        </div>
        <div>
          <h1 className="max-w-sm text-3xl font-bold leading-tight">
            Run the store from one place.
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/60">
            Orders, stock, purchasing and reports for Swiss Technology — in one place.
          </p>
          <div className="mt-8 space-y-2 text-sm text-white/70">
            {["Orders, payments and deliveries", "Stock, serials and purchasing", "Customers, messages and reports"].map(
              (item) => (
                <p key={item} className="flex items-center gap-2">
                  <ShieldCheckIcon className="h-4 w-4 text-brand" />
                  {item}
                </p>
              ),
            )}
          </div>
        </div>
        <p className="text-xs text-white/40">Admin access only.</p>
      </div>

      <div className="flex items-center justify-center bg-surface px-4 py-12">
        <div className="w-full max-w-sm">
          <Link href="/" className="text-xs font-medium text-muted transition hover:text-brand">
            ← Back to store
          </Link>

          <div className="mx-auto mt-8 w-fit rounded-2xl bg-white px-5 py-3 ring-1 ring-line">
            <Image
              src="/logo-wordmark.png"
              alt="Swiss Technology"
              width={185}
              height={56}
              priority
              className="h-12 w-auto sm:h-14"
            />
          </div>

          <h2 className="mt-8 text-center text-2xl font-bold tracking-tight text-ink">Sign in</h2>
          <p className="mt-1 text-center text-sm text-muted">Use your admin credentials to continue.</p>

          <LoginForm />
        </div>
      </div>
    </div>
  );
}
