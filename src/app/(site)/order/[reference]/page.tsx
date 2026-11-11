import type { Metadata } from "next";
import { OrderReceipt } from "@/components/order-receipt";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ key?: string | string[] }>;
}) {
  const [{ reference }, { key }] = await Promise.all([params, searchParams]);
  return (
    <OrderReceipt
      reference={reference}
      receiptKey={typeof key === "string" ? key : undefined}
      locale="en"
    />
  );
}
