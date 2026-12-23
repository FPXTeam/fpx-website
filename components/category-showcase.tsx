"use client";

import { useEffect, useMemo, useState } from "react";
import { productCategoryImages } from "@/data/product-category-images";
import "./category-showcase.css";

type CategoryPhoto = { category?: string; photo?: string; photos?: string[] };

export function CategoryShowcase({ category = "" }: { category?: string }) {
  const [photos, setPhotos] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/fpx-category-photos")
      .then((response) => response.json())
      .then((data: { categories?: CategoryPhoto[] }) => {
        if (!active || !Array.isArray(data.categories)) return;
        const next: Record<string, string[]> = {};
        for (const item of data.categories) {
          const urls = (item.photos?.length ? item.photos : item.photo ? [item.photo] : []).filter(Boolean);
          if (item.category && urls.length) next[item.category] = urls;
        }
        setPhotos(next);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    if (!category) return productCategoryImages;
    const match = productCategoryImages.filter((item) => item.title === category);
    return match.length ? match : productCategoryImages;
  }, [category]);

  useEffect(() => {
    if (!category) return;
    document.getElementById(`category-${category}`)?.scrollIntoView({ block: "start" });
  }, [category, loading]);

  return (
    <section className="fpx-categories" aria-labelledby="catalogue-title">
      <div className="fpx-categories-head">
        <p className="ap-eyebrow">PRODUCTS</p>
        <h1 id="catalogue-title">New Zealand radiata pine.</h1>
        <p>Browse by category. Each row shows the timber in that category.</p>
      </div>
      {loading ? <p className="fpx-categories-status">Loading categories.</p> : null}
      <div className="fpx-category-stack">
        {categories.map((item) => {
          const images = photos[item.title]?.length ? photos[item.title] : [item.image];
          return (
            <article className="fpx-category-block" id={`category-${item.title}`} key={item.title}>
              <div className="fpx-category-block-head">
                <h2>{item.title}</h2>
                <a href={`/products?category=${encodeURIComponent(item.title)}`}>View category</a>
              </div>
              {images.length ? (
                <div className="fpx-category-carousel" tabIndex={0} aria-label={`${item.title} photos`}>
                  {images.map((src) => (
                    <img key={src} src={src} alt="" width={320} height={220} />
                  ))}
                </div>
              ) : (
                <p className="fpx-categories-status">{loading ? "Loading photos." : "Photos for this category are unavailable right now."}</p>
              )}
            </article>
          );
        })}
      </div>
      <div className="fpx-categories-request">
        <div>
          <p className="ap-eyebrow">NOT LISTED?</p>
          <h2>Need a specific spec?</h2>
          <p>Send your specs through and our NZ team will come back to you.</p>
        </div>
        <a className="ap-button ap-button-green" href="/make-a-request">Make a request</a>
      </div>
    </section>
  );
}
