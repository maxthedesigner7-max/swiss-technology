"use client"; // Error boundaries must be Client Components.

import { StorefrontError } from "@/components/storefront-error";

export default function Error(props: { error: unknown; retry: () => void }) {
  return <StorefrontError {...props} />;
}
