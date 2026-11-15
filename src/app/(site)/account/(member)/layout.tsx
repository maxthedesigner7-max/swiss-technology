import { AccountShell } from "@/components/account/account-shell";
import { requireCustomerInLayout } from "@/lib/customer-auth";

/**
 * Greeting and tabs around the signed-in account pages. Signed out, this sends
 * the visitor to sign in before the loading screen streams (pages still check
 * the session too, for tab switches after it expires).
 */
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <AccountShell customer={await requireCustomerInLayout("en")} locale="en">
      {children}
    </AccountShell>
  );
}
