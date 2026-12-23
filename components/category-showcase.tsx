"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { productCategoryImages } from "@/data/product-category-images";
import "./category-showcase.css";

type CategoryPhoto = { category?: string; photo?: string; photos?: string[] };

export function CategoryShowcase({ category = "" }: { category?: string }) {
  const [photos, setPhotos] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(category);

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
    if (!selected) return productCategoryImages;
    const match = productCategoryImages.filter((item) => item.title === selected);
    return match.length ? match : productCategoryImages;
  }, [selected]);

  useEffect(() => {
    setSelected(category || new URLSearchParams(window.location.search).get("category") || "");
  }, [category]);

  useEffect(() => {
    if (!selected) return;
    document.getElementById(`category-${selected}`)?.scrollIntoView({ block: "start" });
  }, [selected, loading]);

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
          const images = photos[item.title] || [];
          return (
            <article className="fpx-category-block" id={`category-${item.title}`} key={item.title}>
              <div className="fpx-category-block-head">
                <h2>{item.title}</h2>
                {selected === item.title ? null : <a href={`/products?category=${encodeURIComponent(item.title)}`}>View category</a>}
              </div>
              {images.length ? (
                <CategoryCarousel title={item.title} images={images} />
              ) : (
                loading ? <p className="fpx-categories-status">Loading photos.</p> : (
                  <div className="fpx-category-placeholder">
                    <img src="/images/brand-assets/fpx-logo-x-eggshell-white.png" alt="" width={42} height={42} />
                    <p>Photos coming soon. Ask our NZ team about {item.title}.</p>
                    <a href="/make-a-request">Ask our NZ team</a>
                  </div>
                )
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

function CategoryCarousel({ title, images }: { title: string; images: string[] }) {
  const row = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const node = row.current;
    if (!node) return;
    const update = () => {
      if (images.length <= 1) {
        setOverflows(false);
        return;
      }
      setOverflows(node.scrollWidth > node.clientWidth + 2);
    };
    update();
    const frame = window.requestAnimationFrame(update);
    const observer = new ResizeObserver(update);
    observer.observe(node);
    window.addEventListener("resize", update);
    node.addEventListener("scroll", update);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", update);
      node.removeEventListener("scroll", update);
    };
  }, [images, overflows]);

  return (
    <div className="fpx-category-carousel-wrap">
      {overflows ? <button type="button" className="fpx-scroll-arrow" aria-label={`Scroll ${title} photos left`} onClick={() => row.current?.scrollBy({ left: -320, behavior: "smooth" })}>‹</button> : null}
      <div className="fpx-category-carousel" ref={row} tabIndex={0} aria-label={`${title} photos`}>
        {images.map((src) => (
          <img key={src} src={src} alt="" width={280} height={190} onLoad={() => {
            const node = row.current;
            if (node) setOverflows(images.length > 1 && node.scrollWidth > node.clientWidth + 2);
          }} />
        ))}
      </div>
      {overflows ? <button type="button" className="fpx-scroll-arrow" aria-label={`Scroll ${title} photos right`} onClick={() => row.current?.scrollBy({ left: 320, behavior: "smooth" })}>›</button> : null}
    </div>
  );
}
