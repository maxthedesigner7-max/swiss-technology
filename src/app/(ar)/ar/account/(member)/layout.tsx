import { AccountShell } from "@/components/account/account-shell";
import { getCustomer } from "@/lib/customer-auth";

/** Greeting and tabs around the signed-in account pages (each page checks the session itself). */
export default async function ArabicAccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <AccountShell customer={await getCustomer()} locale="ar">
      {children}
    </AccountShell>
  );
}
