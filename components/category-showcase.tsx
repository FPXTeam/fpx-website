"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { productCategoryImages } from "@/data/product-category-images";
import "./category-showcase.css";

type CategoryPhoto = { category?: string; photo?: string; photos?: string[]; labels?: string[] };
type Tile = { src: string; label: string };

function sentenceCase(value: string) {
  const lower = value.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function tidyCaption(value: string) {
  return value.replace(/\buntreated\b/gi, "untreated").replace(/\s+/g, " ").trim();
}

export function CategoryShowcase({ category = "" }: { category?: string }) {
  const [photos, setPhotos] = useState<Record<string, Tile[]>>({});
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(category);

  useEffect(() => {
    let active = true;
    fetch("/api/fpx-category-photos")
      .then((response) => response.json())
      .then((data: { categories?: CategoryPhoto[] }) => {
        if (!active || !Array.isArray(data.categories)) return;
        const next: Record<string, Tile[]> = {};
        for (const item of data.categories) {
          const urls = (item.photos?.length ? item.photos : item.photo ? [item.photo] : []).filter(Boolean);
          if (item.category && urls.length) {
            next[item.category] = urls.map((src, index) => {
              const label = item.labels?.[index] || item.category || "";
              return { src, label: tidyCaption(label) };
            });
          }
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
    const next = category || new URLSearchParams(window.location.search).get("category") || "";
    queueMicrotask(() => setSelected(next));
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
        <p>Explore our timber range by category.</p>
      </div>
      {loading ? <p className="fpx-categories-status">Loading categories.</p> : null}
      <div className="fpx-category-stack">
        {categories.map((item) => {
          const images = photos[item.title] || [];
          return (
            <article className="fpx-category-block" id={`category-${item.title}`} key={item.title}>
              <div className="fpx-category-block-head">
                <h2>{sentenceCase(item.title)}</h2>
                {selected === item.title ? null : <a href={`/products?category=${encodeURIComponent(item.title)}`}>View category</a>}
              </div>
              {images.length ? (
                <CategoryCarousel title={sentenceCase(item.title)} images={images} />
              ) : (
                loading ? <p className="fpx-categories-status">Loading photos.</p> : (
                  <div className="fpx-category-placeholder">
                    <img src="/images/brand-assets/fpx-logo-x-eggshell-white.png" alt="" width={42} height={42} />
                    <p>Photos coming soon. Ask our NZ team about {sentenceCase(item.title)}.</p>
                    <Link href="/make-a-request" prefetch={false}>Ask our NZ team</Link>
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
          <h2>Can&apos;t find what you need?</h2>
          <p>Send your specs through and our NZ team will come back to you.</p>
        </div>
        <Link className="ap-button ap-button-green" href="/make-a-request" prefetch={false}>Make a request</Link>
      </div>
    </section>
  );
}

function CategoryCarousel({ title, images }: { title: string; images: Tile[] }) {
  const row = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const node = row.current;
    if (!node) return;
    const update = () => {
      if (images.length <= 1) {
        setOverflows(false);
        setAtStart(true);
        setAtEnd(true);
        return;
      }
      setOverflows(node.scrollWidth > node.clientWidth + 2);
      setAtStart(node.scrollLeft <= 2);
      setAtEnd(node.scrollLeft + node.clientWidth >= node.scrollWidth - 2);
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
      {overflows ? <button type="button" className="fpx-scroll-arrow" aria-label={`Scroll ${title} photos left`} disabled={atStart} onClick={() => row.current?.scrollBy({ left: -320, behavior: "smooth" })}>‹</button> : null}
      <div className="fpx-category-carousel" ref={row} tabIndex={0} aria-label={`${title} photos`}>
        {images.map((tile) => (
          <figure className="fpx-category-tile" key={tile.src}>
            <img src={tile.src} alt="" width={280} height={190} loading={images.indexOf(tile) < 4 ? "eager" : "lazy"} fetchPriority={images.indexOf(tile) < 2 ? "high" : "auto"} onLoad={() => {
              const node = row.current;
              if (!node) return;
              setOverflows(images.length > 1 && node.scrollWidth > node.clientWidth + 2);
              setAtStart(node.scrollLeft <= 2);
              setAtEnd(node.scrollLeft + node.clientWidth >= node.scrollWidth - 2);
            }} />
            <figcaption>{tile.label}</figcaption>
          </figure>
        ))}
      </div>
      {overflows ? <button type="button" className="fpx-scroll-arrow" aria-label={`Scroll ${title} photos right`} disabled={atEnd} onClick={() => row.current?.scrollBy({ left: 320, behavior: "smooth" })}>›</button> : null}
    </div>
  );
}
