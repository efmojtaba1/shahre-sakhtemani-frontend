import { ProductCardSkeleton } from "@/components/ui/EmptyState";

/** Loading skeleton — products grid navigation */
export default function ProductsLoading() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:pr-[306px]">
      {Array.from({ length: 6 }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
