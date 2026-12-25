import type { MetadataRoute } from "next";
import industryNews from "../data/industry-news.json";
const base = "https://www.fpx.nz";

const pages = [
  { path:"", modified:"2026-12-18", changeFrequency:"weekly" as const, priority:1 },
  { path:"/how-fpx-works", modified:"2026-12-22", changeFrequency:"weekly" as const, priority:.9 },
  { path:"/products", modified:"2026-12-22", changeFrequency:"weekly" as const, priority:.9 },
  { path:"/timber", modified:"2026-12-23", changeFrequency:"weekly" as const, priority:.9 },
  { path:"/make-a-request", modified:"2026-12-19", changeFrequency:"weekly" as const, priority:.9 },
  { path:"/open-a-trade-account", modified:"2026-12-24", changeFrequency:"weekly" as const, priority:.8 },
  { path:"/manufacturing", modified:"2026-10-29", changeFrequency:"weekly" as const, priority:.8 },
  { path:"/building-construction", modified:"2026-12-25", changeFrequency:"weekly" as const, priority:.8 },
  { path:"/cladding-mouldings", modified:"2026-12-25", changeFrequency:"weekly" as const, priority:.8 },
  { path:"/outdoor-landscaping", modified:"2026-10-29", changeFrequency:"weekly" as const, priority:.8 },
  { path:"/dunnage", modified:"2026-10-29", changeFrequency:"weekly" as const, priority:.8 },
  { path:"/our-customers", modified:"2026-10-29", changeFrequency:"monthly" as const, priority:.7 },
  { path:"/about-us", modified:"2026-10-29", changeFrequency:"monthly" as const, priority:.7 },
  { path:"/contact-us", modified:"2026-10-29", changeFrequency:"monthly" as const, priority:.7 },
  { path:"/saw-point", modified:"2026-10-29", changeFrequency:"monthly" as const, priority:.8 },
  { path:"/industry-insights", modified:"2026-11-23", changeFrequency:"weekly" as const, priority:.8 },

  { path:"/timber-growth-rings", modified:"2026-09-21", changeFrequency:"yearly" as const, priority:.7 },
  { path:"/the-science-of-kiln-drying", modified:"2026-09-21", changeFrequency:"yearly" as const, priority:.8 },
  { path:"/frequently-asked-questions", modified:"2026-10-29", changeFrequency:"monthly" as const, priority:.7 },
  { path:"/terms-and-conditions", modified:"2026-09-16", changeFrequency:"yearly" as const, priority:.4 },
  { path:"/privacy-policy", modified:"2026-09-21", changeFrequency:"yearly" as const, priority:.4 },
  { path:"/cookie-policy", modified:"2026-09-21", changeFrequency:"yearly" as const, priority:.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const allPages = [
    ...pages,
    ...industryNews.map(issue=>({path:"/industry-insights/"+issue.slug,modified:issue.updatedAt||issue.publishedAt,changeFrequency:"monthly" as const,priority:.8}))
  ];
  return allPages.map(({path,modified,changeFrequency,priority})=>({
    url:`${base}${path || "/"}`,
    lastModified:new Date(`${modified}T00:00:00+12:00`),
    changeFrequency,
    priority,
  }));
}
