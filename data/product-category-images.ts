export type CategoryImage = {
  title: string;
  href: string;
  group: "manufacturing" | "building-construction" | "outdoor-landscaping" | "dunnage";
  image: string;
  alt: string;
  source: string;
};

// Verified local product photographs only. Categories without an accurate piece or product photo use an empty image and render a uniform placeholder until Airtable returns a Pieces Photo or Lengthless Product Photo.
export const productCategoryImages: CategoryImage[] = [
  { title: "Manufacturing Grades", href: "/manufacturing", group: "manufacturing", image: "/images/stock-sawn-timber.webp", alt: "Stack of sawn manufacturing timber", source: "Verified local asset /images/stock-sawn-timber.webp" },
  { title: "Structural (Stress Graded)", href: "/building-construction", group: "building-construction", image: "/images/stock-structural.webp", alt: "Pack of structural framing timber", source: "Verified local asset /images/stock-structural.webp" },
  { title: "Ceiling Batten", href: "/building-construction", group: "building-construction", image: "/images/product-groups/building-construction/building-battens-stack.png", alt: "Stack of timber battens", source: "Verified local asset /images/product-groups/building-construction/building-battens-stack.png" },
  { title: "Mouldings", href: "/building-construction", group: "building-construction", image: "", alt: "Mouldings", source: "Clean placeholder until an Airtable Pieces Photo or Lengthless Product Photo is available" },
  { title: "Fascia", href: "/building-construction", group: "building-construction", image: "", alt: "Fascia", source: "Clean placeholder until an Airtable Pieces Photo or Lengthless Product Photo is available" },
  { title: "Weatherboard", href: "/building-construction", group: "building-construction", image: "/images/stock-fencing-outdoor.webp", alt: "Stack of profiled weatherboards", source: "Verified local asset /images/stock-fencing-outdoor.webp" },
  { title: "Kickboards", href: "/building-construction", group: "building-construction", image: "", alt: "Kickboards", source: "Clean placeholder until an Airtable Pieces Photo or Lengthless Product Photo is available" },
  { title: "Retaining", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "", alt: "Retaining", source: "Clean placeholder until an Airtable Pieces Photo or Lengthless Product Photo is available" },
  { title: "Posts", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/stock-posts-industrial.webp", alt: "Pack of square timber posts", source: "Verified local asset /images/stock-posts-industrial.webp" },
  { title: "Decking", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/Outdoor1.png", alt: "Grooved decking boards", source: "Verified local asset /images/Outdoor1.png" },
  { title: "Rails", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "", alt: "Rails", source: "Clean placeholder until an Airtable Pieces Photo or Lengthless Product Photo is available" },
  { title: "Palings", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/george-cca-h3-timber.png", alt: "Stack of pointed fence palings", source: "Verified local asset /images/george-cca-h3-timber.png" },
  { title: "Fencing", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "", alt: "Fencing", source: "Clean placeholder until an Airtable Pieces Photo or Lengthless Product Photo is available" },
  { title: "Pegs", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/outdoor-landscaping/outdoor-pegs-and-stakes.png", alt: "Bundles of pointed timber pegs", source: "Verified local asset /images/product-groups/outdoor-landscaping/outdoor-pegs-and-stakes.png" },
  { title: "House Piles", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "", alt: "House Piles", source: "Clean placeholder until an Airtable Pieces Photo or Lengthless Product Photo is available" },
  { title: "Roundwood", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "", alt: "Roundwood", source: "Clean placeholder until an Airtable Pieces Photo or Lengthless Product Photo is available" },
  { title: "Sleepers, Squares and Beams", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/Construction4.png", alt: "Stack of square timber sections", source: "Verified local asset /images/Construction4.png" },
  { title: "Balustrades", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "", alt: "Balustrades", source: "Clean placeholder until an Airtable Pieces Photo or Lengthless Product Photo is available" },
  { title: "Screening", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "", alt: "Screening", source: "Clean placeholder until an Airtable Pieces Photo or Lengthless Product Photo is available" },
  { title: "Trellis Batten", href: "/outdoor-landscaping", group: "outdoor-landscaping", image: "/images/product-groups/building-construction/building-battens-stack.png", alt: "Stack of timber battens", source: "Verified local asset /images/product-groups/building-construction/building-battens-stack.png" },
  { title: "Dunnage", href: "/dunnage", group: "dunnage", image: "/images/product-groups/dunnage/dunnage-stamped-stack.png", alt: "Stack of stamped dunnage", source: "Verified local asset /images/product-groups/dunnage/dunnage-stamped-stack.png" },
];
