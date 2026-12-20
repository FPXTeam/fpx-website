const categories = [
  { title: "Manufacturing Grades", href: "/manufacturing", image: "/images/stock-sawn-timber.webp" },
  { title: "Structural (Stress Graded)", href: "/building-construction", image: "/images/category-structural-timber.webp" },
  { title: "Decking", href: "/outdoor-landscaping", image: "/images/category-outdoor-timber.webp" },
  { title: "Fencing", href: "/outdoor-landscaping", image: "/images/product-groups/outdoor-landscaping/outdoor-slat-fence.png" },
  { title: "Retaining", href: "/outdoor-landscaping", image: "/images/Outdoor and landscaping3.png" },
  { title: "Weatherboard", href: "/building-construction", image: "/images/app-manufacturing1.png" },
  { title: "Posts", href: "/outdoor-landscaping", image: "/images/product-groups/building-construction/building-house-piles.png" },
  { title: "House Piles", href: "/building-construction", image: "/images/product-groups/building-construction/building-house-piles.png" },
  { title: "Mouldings", href: "/building-construction", image: "/images/Manufacturing2.png" },
  { title: "Balustrades", href: "/building-construction", image: "/images/stock-premium-appearance.webp" },
  { title: "Dunnage", href: "/dunnage", image: "/images/Dunnage1.png" },
] as const;

const groups: Record<string, string[]> = {
  all: categories.map((item) => item.title),
  "building-construction": ["Structural (Stress Graded)", "Weatherboard", "House Piles", "Mouldings", "Balustrades"],
  "outdoor-landscaping": ["Decking", "Fencing", "Retaining", "Posts"],
};

export function CategoryScroller({ group = "all" }: { group?: "all" | "building-construction" | "outdoor-landscaping" }) {
  const shown = categories.filter((item) => groups[group].includes(item.title));
  return (
    <div className="fpx-cat-scroll" tabIndex={0} aria-label="Timber categories">
      {shown.map((item) => (
        <a className="fpx-cat-card" href={item.href} key={item.title}>
          <img src={item.image} alt="" width={700} height={450} loading="lazy" decoding="async" />
          <b>{item.title}</b>
        </a>
      ))}
    </div>
  );
}
