"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { productCategoryImages } from "@/data/product-category-images";

const filters = [
  { id: "all", label: "All product groups" },
  { id: "manufacturing", label: "Manufacturing Grades" },
  { id: "building-construction", label: "Building and Construction" },
  { id: "cladding-mouldings", label: "Cladding and Mouldings" },
  { id: "outdoor-landscaping", label: "Outdoor and Landscaping" },
  { id: "dunnage", label: "Dunnage" },
] as const;

const productGroups = [
  { id: "manufacturing", title: "Manufacturing Grades", image: "/images/product-groups/manufacturing/manufacturing-hero-pine-stack.png", alt: "Stack of manufacturing timber", copy: "Open the manufacturing categories" },
  { id: "building-construction", title: "Building and Construction", image: "/images/stock-structural.webp", alt: "Pack of structural framing timber", copy: "Open the building categories" },
  { id: "cladding-mouldings", title: "Cladding and Mouldings", image: "/images/categories/weatherboard.webp", alt: "House clad in weatherboard", copy: "Open the cladding and moulding categories" },
  { id: "outdoor-landscaping", title: "Outdoor and Landscaping", image: "/images/stock-posts-industrial.webp", alt: "Pack of square timber posts", copy: "Open the outdoor categories, including Posts" },
  { id: "dunnage", title: "Dunnage", image: "/images/product-groups/dunnage/dunnage-stamped-stack.png", alt: "Stack of stamped dunnage", copy: "Open the dunnage category" },
] as const;

function normalise(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/s$/, "");
}

export function CategoryScroller({ group = "all" }: { group?: "all" | "building-construction" | "cladding-mouldings" | "outdoor-landscaping" }) {
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>(group === "all" ? "all" : group);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const filterRow = useRef<HTMLDivElement>(null);
  const shown = useMemo(() => {
    if (group !== "all") return productCategoryImages.filter((item) => item.group === group);
    if (filter === "all") return [];
    return productCategoryImages.filter((item) => item.group === filter);
  }, [filter, group]);

  useEffect(() => {
    let active = true;
    fetch("/api/fpx-category-photos")
      .then((response) => response.json())
      .then((data: { categories?: { category?: string; photo?: string; photoSource?: string }[] }) => {
        if (!active || !Array.isArray(data.categories)) return;
        const next: Record<string, string> = {};
        for (const item of data.categories) {
          if (!item.category || !item.photo || item.category === "Dunnage") continue;
          const category = item.category === "Kickboards" ? "Scaffolding Timber" : item.category;
          next[normalise(category)] = item.photo;
        }
        setPhotos(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const row = filterRow.current;
    const selected = row?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!row || !selected) return;
    const left = selected.offsetLeft - (row.clientWidth - selected.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [filter]);

  return (
    <div className="fpx-cat-wrap">
      {group === "all" ? (
        <div className="fpx-cat-filters" role="tablist" aria-label="Product groups" ref={filterRow}>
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
      {group === "all" && filter === "all" ? (
        <div className="fpx-group-grid">
          {productGroups.map((item) => (
            <button key={item.id} type="button" className="fpx-group-card" onClick={() => setFilter(item.id)}>
              <img src={item.image} alt={item.alt} width={700} height={450} loading="lazy" decoding="async" />
              <b>{item.title}</b>
              <span>{item.copy}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="fpx-cat-scroll" tabIndex={0} aria-label="Product categories">
          {shown.map((item) => {
            const live = item.title === "Dunnage" ? "" : photos[normalise(item.title)];
            const image = live || item.image;
            return (
              <a className="fpx-cat-card" href={item.href} key={item.title}>
                <img src={image} alt={item.alt} width={700} height={450} loading="lazy" decoding="async" />
                <b>{item.title}</b>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
