export type CategoryImage = {
  title: string;
  href: string;
  group: "manufacturing" | "building-construction" | "cladding-mouldings" | "outdoor-landscaping" | "dunnage";
  image: string;
  alt: string;
  source: string;
};

// Curated local category photos used as the first paint and as the fallback when Airtable photos are missing, blocked, or too small.
export const productCategoryImages: CategoryImage[] = [
  { title: "Manufacturing Grades", href: "/products?group=manufacturing", group: "manufacturing", image: "/images/stock-sawn-timber.webp", alt: "Stack of sawn manufacturing timber", source: "Verified local asset /images/stock-sawn-timber.webp" },
  { title: "Structural (Stress Graded)", href: "/products?group=building-construction", group: "building-construction", image: "/images/stock-structural.webp", alt: "Pack of structural framing timber", source: "Verified local asset /images/stock-structural.webp" },
  { title: "Ceiling Batten", href: "/products?group=building-construction", group: "building-construction", image: "/images/product-groups/building-construction/building-battens-stack.png", alt: "Stack of timber battens", source: "Verified local asset /images/product-groups/building-construction/building-battens-stack.png" },
  { title: "Mouldings", href: "/products?group=cladding-mouldings", group: "cladding-mouldings", image: "/images/categories/mouldings.webp", alt: "Profiled white primed and untreated New Zealand radiata pine timber mouldings strapped on bearers in a timber yard", source: "Verified local asset /images/categories/mouldings.webp" },
  { title: "Fascia", href: "/products?group=cladding-mouldings", group: "cladding-mouldings", image: "/images/categories/fascia.webp", alt: "Primed pine fascia pack", source: "Verified local asset /images/categories/fascia.webp" },
  { title: "Weatherboard", href: "/products?group=cladding-mouldings", group: "cladding-mouldings", image: "/images/categories/weatherboard.webp", alt: "House clad in weatherboard", source: "Verified local asset /images/categories/weatherboard.webp" },
  { title: "Scaffolding Timber", href: "/products?group=building-construction", group: "building-construction", image: "/images/categories/scaffolding-timber.webp", alt: "Timber kickboards, scaffold planks, and soleboards fitted on galvanised steel scaffolding beside a timber-framed house", source: "Verified local asset /images/categories/scaffolding-timber.webp" },
  { title: "Retaining", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/categories/retaining.webp", alt: "Stack of retaining timber", source: "Verified local asset /images/categories/retaining.webp" },
  { title: "Posts", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/stock-posts-industrial.webp", alt: "Pack of square timber posts", source: "Verified local asset /images/stock-posts-industrial.webp" },
  { title: "Decking", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/categories/decking.webp", alt: "Stack of decking boards", source: "Verified local asset /images/categories/decking.webp" },
  { title: "Rails", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/categories/rails.webp", alt: "Stack of fence rails", source: "Verified local asset /images/categories/rails.webp" },
  { title: "Palings", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/categories/palings.webp", alt: "Pack of 150x19 palings", source: "Verified local asset /images/categories/palings.webp" },
  { title: "Fencing", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/categories/fencing.webp", alt: "Paling fence", source: "Verified local asset /images/categories/fencing.webp" },
  { title: "Pegs", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/categories/pegs.webp", alt: "Stack of pointed pegs", source: "Verified local asset /images/categories/pegs.webp" },
  { title: "House Piles", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/building-construction/building-house-piles.png", alt: "House raised on timber piles", source: "Verified local asset /images/product-groups/building-construction/building-house-piles.png" },
  { title: "Roundwood", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/categories/roundwood.webp", alt: "Stack of round H4 posts", source: "Verified local asset /images/categories/roundwood.webp" },
  { title: "Sleepers, Squares and Beams", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/Construction4.png", alt: "Stack of square timber sections", source: "Verified local asset /images/Construction4.png" },
  { title: "Balustrades", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/categories/balustrades.webp", alt: "Pack of balustrade timber", source: "Verified local asset /images/categories/balustrades.webp" },
  { title: "Screening", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/categories/screening.webp", alt: "Horizontal timber screening fence", source: "Verified local asset /images/categories/screening.webp" },
  { title: "Trellis Batten", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/categories/trellis-batten.webp", alt: "Strapped pack of slim H3.2 treated radiata pine trellis battens resting on timber gluts in a New Zealand timber yard", source: "Verified local asset /images/categories/trellis-batten.webp" },
  { title: "Dunnage", href: "/products?group=dunnage", group: "dunnage", image: "/images/product-groups/dunnage/dunnage-stamped-stack.png", alt: "Stack of stamped dunnage", source: "Verified local asset /images/product-groups/dunnage/dunnage-stamped-stack.png" },
];

export const categoryFallbackPhoto = Object.fromEntries(productCategoryImages.map((item) => [item.title, item.image])) as Record<string, string>;
categoryFallbackPhoto.Kickboards = categoryFallbackPhoto["Scaffolding Timber"];
