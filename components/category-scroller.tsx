"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { productCategoryImages } from "@/data/product-category-images";

const filters = [
  { id: "all", label: "All categories" },
  { id: "manufacturing", label: "Manufacturing" },
  { id: "building-construction", label: "Building & Construction" },
  { id: "outdoor-landscaping", label: "Outdoor & Landscaping" },
  { id: "dunnage", label: "Dunnage" },
] as const;

const groups: Record<string, string[]> = {
  all: productCategoryImages.map((item) => item.title),
  "building-construction": productCategoryImages.filter((item) => item.group === "building-construction").map((item) => item.title),
  "outdoor-landscaping": productCategoryImages.filter((item) => item.group === "outdoor-landscaping").map((item) => item.title),
};

function normalise(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/s$/, "");
}

export function CategoryScroller({ group = "all" }: { group?: "all" | "building-construction" | "outdoor-landscaping" }) {
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [photosReady, setPhotosReady] = useState(false);
  const shown = useMemo(() => {
    const base = productCategoryImages.filter((item) => groups[group].includes(item.title));
    const visible = group !== "all" || filter === "all" ? base : base.filter((item) => item.group === filter);
    return visible.filter((item) => item.title !== "Dunnage" || Boolean(photos[normalise(item.title)]));
  }, [filter, group, photos]);
  const dunnageChip = (group === "all" && (filter === "all" || filter === "dunnage") && photosReady && !photos.dunnage);

  useEffect(() => {
    let active = true;
    fetch("/api/fpx-category-photos")
      .then((response) => response.json())
      .then((data: { categories?: { category?: string; photo?: string; photoSource?: string }[] }) => {
        if (!active) return;
        const next: Record<string, string> = {};
        if (Array.isArray(data.categories)) {
          for (const item of data.categories) {
            if (!item.category || !item.photo) continue;
            next[normalise(item.category)] = item.photo;
          }
        }
        setPhotos(next);
        setPhotosReady(true);
      })
      .catch(() => {
        if (active) setPhotosReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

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
        {shown.map((item) => {
          const live = photos[normalise(item.title)];
          const image = live || item.image;
          return (
            <a className="fpx-cat-card" href={item.href} key={item.title}>
              <img src={image} alt={item.alt} width={700} height={450} loading="lazy" decoding="async" />
              <b>{item.title}</b>
            </a>
          );
        })}
      </div>
      {dunnageChip ? (
        <p className="fpx-cat-request">
          Also available to request{" "}
          <Link className="fpx-cat-filter" href="/make-a-request">Dunnage</Link>
        </p>
      ) : null}
    </div>
  );
}
