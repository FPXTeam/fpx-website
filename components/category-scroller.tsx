"use client";

import { useMemo, useState } from "react";

const categories = [
  { title: "Manufacturing Grades", href: "/manufacturing", group: "manufacturing", image: "/images/stock-sawn-timber.webp" },
  { title: "Structural (Stress Graded)", href: "/building-construction", group: "building-construction", image: "/images/category-structural-timber.webp" },
  { title: "Ceiling Batten", href: "/building-construction", group: "building-construction", image: "/images/product-groups/building-construction/building-battens-stack.png" },
  { title: "Mouldings", href: "/building-construction", group: "building-construction", image: "/images/Manufacturing2.png" },
  { title: "Fascia", href: "/building-construction", group: "building-construction", image: "/images/ConstructionUse1.png" },
  { title: "Weatherboard", href: "/building-construction", group: "building-construction", image: "/images/app-manufacturing1.png" },
  { title: "Kickboards", href: "/building-construction", group: "building-construction", image: "/images/product-groups/manufacturing/manufacturing-warehouse-bundles.png" },
  { title: "Retaining", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/outdoor-landscaping/outdoor-steps.png" },
  { title: "Posts", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/outdoor-landscaping/outdoor-driveway-fence.png" },
  { title: "Decking", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/outdoor-landscaping/outdoor-boardwalk.png" },
  { title: "Rails", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/outdoor-landscaping/outdoor-cedar-fence.png" },
  { title: "Palings", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/outdoor-landscaping/outdoor-townhouse-fence.png" },
  { title: "Fencing", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/outdoor-landscaping/outdoor-slat-fence.png" },
  { title: "Pegs", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/outdoor-landscaping/outdoor-pegs-and-stakes.png" },
  { title: "House Piles", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/building-construction/building-house-piles.png" },
  { title: "Roundwood", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/manufacturing/manufacturing-hero-pine-stack.png" },
  { title: "Sleepers, Squares and Beams", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/manufacturing/manufacturing-rollers.png" },
  { title: "Balustrades", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/building-construction/building-deck-construction.png" },
  { title: "Screening", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/outdoor-landscaping/outdoor-lavender-fence.png" },
  { title: "Trellis Batten", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/building-construction/building-battens-stack.png" },
  { title: "Dunnage", href: "/dunnage", group: "dunnage", image: "/images/Dunnage1.png" },
] as const;

const filters = [
  { id: "all", label: "All categories" },
  { id: "manufacturing", label: "Manufacturing" },
  { id: "building-construction", label: "Building & Construction" },
  { id: "outdoor-landscaping", label: "Outdoor & Landscaping" },
  { id: "dunnage", label: "Dunnage" },
] as const;

const groups: Record<string, string[]> = {
  all: categories.map((item) => item.title),
  "building-construction": categories.filter((item) => item.group === "building-construction").map((item) => item.title),
  "outdoor-landscaping": categories.filter((item) => item.group === "outdoor-landscaping").map((item) => item.title),
};

export function CategoryScroller({ group = "all" }: { group?: "all" | "building-construction" | "outdoor-landscaping" }) {
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const shown = useMemo(() => {
    const base = categories.filter((item) => groups[group].includes(item.title));
    if (group !== "all" || filter === "all") return base;
    return base.filter((item) => item.group === filter);
  }, [filter, group]);

  return (
    <div className="fpx-cat-wrap">
      {group === "all" ? (
        <div className="fpx-cat-filters" role="tablist" aria-label="Product groups">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              className="fpx-cat-filter"
              aria-selected={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
      <div className="fpx-cat-scroll" tabIndex={0} aria-label="Product categories">
        {shown.map((item) => (
          <a className="fpx-cat-card" href={item.href} key={item.title}>
            <img src={item.image} alt="" width={700} height={450} loading="lazy" decoding="async" />
            <b>{item.title}</b>
          </a>
        ))}
      </div>
    </div>
  );
}
