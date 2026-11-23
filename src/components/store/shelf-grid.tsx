import { ProductCard } from "@/components/product-card";
import type { Copy } from "@/i18n/copy";
import type { ProductView } from "@/lib/queries";

/**
 * One tab of the home page's product shelf: a 3 × 2 grid on phones (cards
 * past the sixth are hidden), three across on tablets, two rows of six on
 * laptops. Drawn on the server for the first tab and in the browser for the
 * others (see shelf-tabs.tsx), so it takes the copy as a prop.
 */
export function ShelfGrid({ copy, products }: { copy: Copy; products: ProductView[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-6 max-sm:[&>li:nth-child(n+7)]:hidden">
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <ProductCard product={product} copy={copy} />
        </li>
      ))}
    </ul>
  );
}
