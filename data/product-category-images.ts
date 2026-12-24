export type CategoryImage = {
  title: string;
  href: string;
  group: "manufacturing" | "building-construction" | "outdoor-landscaping" | "dunnage";
  image: string;
  alt: string;
  source: string;
};

// Local piece and stack photographs only. Application and end-use photos are not used. Airtable piece photos replace these when a unique sharp photo is available.
export const productCategoryImages: CategoryImage[] = [
  { title: "Manufacturing Grades", href: "/products?group=manufacturing", group: "manufacturing", image: "/images/stock-sawn-timber.webp", alt: "Stack of sawn manufacturing timber", source: "Verified local asset /images/stock-sawn-timber.webp" },
  { title: "Structural (Stress Graded)", href: "/products?group=building-construction", group: "building-construction", image: "/images/stock-structural.webp", alt: "Pack of structural framing timber", source: "Verified local asset /images/stock-structural.webp" },
  { title: "Ceiling Batten", href: "/products?group=building-construction", group: "building-construction", image: "/images/product-groups/building-construction/building-battens-stack.png", alt: "Stack of timber battens", source: "Verified local asset /images/product-groups/building-construction/building-battens-stack.png" },
  { title: "Mouldings", href: "/products?group=building-construction", group: "building-construction", image: "/images/stock-processed-remanufactured.webp", alt: "Stack of processed timber profiles", source: "Verified local asset /images/stock-processed-remanufactured.webp" },
  { title: "Fascia", href: "/products?group=building-construction", group: "building-construction", image: "/images/stock-premium-appearance.webp", alt: "Stack of dressed appearance timber", source: "Verified local asset /images/stock-premium-appearance.webp" },
  { title: "Weatherboard", href: "/products?group=building-construction", group: "building-construction", image: "/images/stock-fencing-outdoor.webp", alt: "Stack of profiled weatherboards", source: "Verified local asset /images/stock-fencing-outdoor.webp" },
  { title: "Kickboards", href: "/products?group=building-construction", group: "building-construction", image: "/images/one-timber-stack.png", alt: "Stack of sawn timber boards", source: "Verified local asset /images/one-timber-stack.png" },
  { title: "Retaining", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/cca-h3-stack.png", alt: "Stack of treated timber", source: "Verified local asset /images/cca-h3-stack.png" },
  { title: "Posts", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/stock-posts-industrial.webp", alt: "Pack of square timber posts", source: "Verified local asset /images/stock-posts-industrial.webp" },
  { title: "Decking", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/Outdoor1.png", alt: "Grooved decking boards", source: "Verified local asset /images/Outdoor1.png" },
  { title: "Rails", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/cca-h3-ends.png", alt: "Ends of treated timber lengths", source: "Verified local asset /images/cca-h3-ends.png" },
  { title: "Palings", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/george-cca-h3-timber.png", alt: "Stack of pointed fence palings", source: "Verified local asset /images/george-cca-h3-timber.png" },
  { title: "Fencing", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/cca-h3-close.png", alt: "Close stack of treated timber", source: "Verified local asset /images/cca-h3-close.png" },
  { title: "Pegs", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/george-untreated-timber.png", alt: "Stack of untreated timber lengths", source: "Verified local asset /images/george-untreated-timber.png" },
  { title: "House Piles", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/cca-h3-left.png", alt: "Treated timber stack from the left", source: "Verified local asset /images/cca-h3-left.png" },
  { title: "Roundwood", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/cca-h3-right.png", alt: "Treated timber stack from the right", source: "Verified local asset /images/cca-h3-right.png" },
  { title: "Sleepers, Squares and Beams", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/Construction4.png", alt: "Stack of square timber sections", source: "Verified local asset /images/Construction4.png" },
  { title: "Balustrades", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/george-boron-h12-pink-timber.png", alt: "Stack of H1.2 treated timber", source: "Verified local asset /images/george-boron-h12-pink-timber.png" },
  { title: "Screening", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/cca-h3-mid-ends.png", alt: "Ends of a treated timber stack", source: "Verified local asset /images/cca-h3-mid-ends.png" },
  { title: "Trellis Batten", href: "/products?group=outdoor-landscaping", group: "outdoor-landscaping", image: "/images/cca-h3-lower-left.png", alt: "Lower courses of a treated timber stack", source: "Verified local asset /images/cca-h3-lower-left.png" },
  { title: "Dunnage", href: "/products?group=dunnage", group: "dunnage", image: "/images/product-groups/dunnage/dunnage-stamped-stack.png", alt: "Stack of stamped dunnage", source: "Verified local asset /images/product-groups/dunnage/dunnage-stamped-stack.png" },
];
