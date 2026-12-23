import { ProductCatalogue } from "./product-catalogue";

export function GeorgeTimberPage({ group = "", category = "" }: { group?: string; category?: string }) {
  return <ProductCatalogue initialGroup={group} initialCategory={category} />;
}
