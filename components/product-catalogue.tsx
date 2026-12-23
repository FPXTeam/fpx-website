"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { productCategoryImages } from "@/data/product-category-images";
import "./product-catalogue.css";

type CatalogueProduct = {
  title: string;
  size: string;
  grade: string;
  treatment: string;
  category: string;
  group: string;
  piecePhoto: string;
  lengthlessPhoto: string;
};

const groups = [
  { id: "", label: "All product groups" },
  { id: "manufacturing", label: "Manufacturing Grades" },
  { id: "building-construction", label: "Building and Construction" },
  { id: "outdoor-landscaping", label: "Outdoor and Landscaping" },
  { id: "dunnage", label: "Dunnage" },
] as const;

export function ProductCatalogue({ initialGroup = "", initialCategory = "" }: { initialGroup?: string; initialCategory?: string }) {
  const [group, setGroup] = useState(initialGroup);
  const [category, setCategory] = useState(initialCategory);
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<CatalogueProduct[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [categoryPhotos, setCategoryPhotos] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ list: "1" });
    if (group) params.set("group", group);
    if (category) params.set("category", category);
    if (query.trim()) params.set("q", query.trim());
    fetch(`/api/fpx-catalogue?${params.toString()}`)
      .then((response) => response.json())
      .then((data: { configured?: boolean; products?: CatalogueProduct[] }) => {
        if (!active) return;
        setConfigured(data.configured !== false);
        setProducts(Array.isArray(data.products) ? data.products : []);
      })
      .catch(() => {
        if (!active) return;
        setConfigured(false);
        setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [group, category, query]);

  useEffect(() => {
    let active = true;
    fetch("/api/fpx-category-photos")
      .then((response) => response.json())
      .then((data: { categories?: { category?: string; photo?: string }[] }) => {
        if (!active || !Array.isArray(data.categories)) return;
        const next: Record<string, string> = {};
        for (const item of data.categories) {
          if (item.category && item.photo) next[item.category] = item.photo;
        }
        setCategoryPhotos(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    return productCategoryImages.filter((item) => !group || item.group === group);
  }, [group]);

  return (
    <section className="fpx-catalogue" aria-labelledby="catalogue-title">
      <div className="fpx-catalogue-head">
        <p className="ap-eyebrow">PRODUCTS</p>
        <h1 id="catalogue-title">New Zealand radiata pine.</h1>
        <p>Browse our range, or send your specs and our team can source the timber. Prices stay on your trade account.</p>
      </div>
      <div className="fpx-catalogue-filters" role="tablist" aria-label="Product groups">
        {groups.map((item) => (
          <button key={item.id || "all"} type="button" role="tab" aria-selected={group === item.id} onClick={() => { setLoading(true); setGroup(item.id); setCategory(""); }}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="fpx-catalogue-filters" aria-label="Product categories">
        <button type="button" aria-pressed={!category} onClick={() => { setLoading(true); setCategory(""); }}>All categories</button>
        {categories.map((item) => (
          <button key={item.title} type="button" aria-pressed={category === item.title} onClick={() => { setLoading(true); setCategory(item.title); }}>
            {categoryPhotos[item.title] ? <img src={categoryPhotos[item.title]} alt="" width={28} height={28} /> : null}
            {item.title}
          </button>
        ))}
      </div>
      <label className="fpx-catalogue-search">
        <span>Search products</span>
        <input value={query} onChange={(event) => { setLoading(true); setQuery(event.target.value); }} placeholder="Search by product, grade or treatment" />
      </label>
      {loading ? <p className="fpx-catalogue-status">Loading products.</p> : null}
      {!loading && !products.length ? <p className="fpx-catalogue-status">{configured ? "No products match these filters." : "Products are unavailable right now. Send a request and the NZ team will come back to you."}</p> : null}
      <div className="fpx-catalogue-list">
        {products.map((product) => (
          <article className="fpx-catalogue-row" key={`${product.title}-${product.category}-${product.grade}-${product.treatment}`}>
            <div className="fpx-catalogue-photos">
              {product.piecePhoto ? <img src={product.piecePhoto} alt={`${product.title} piece`} width={96} height={96} /> : <span className="fpx-catalogue-blank" aria-hidden="true" />}
              {product.lengthlessPhoto ? <img src={product.lengthlessPhoto} alt={`${product.title} lengthless product`} width={96} height={96} /> : null}
            </div>
            <div className="fpx-catalogue-copy">
              <h2>{product.title}</h2>
              <p>{[product.category, product.size, product.grade, product.treatment].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="fpx-catalogue-actions">
              <Link className="ap-button ap-button-green" href="/make-a-request">Make a request</Link>
              <a className="ap-button ap-button-line" href="https://app.fpx.nz/sign-in">Sign in for account pricing</a>
            </div>
          </article>
        ))}
      </div>
      <div className="fpx-catalogue-request">
        <div>
          <h2>Need a specific spec? Make a request</h2>
          <p>Send the grade, size, treatment and quantity you need.</p>
        </div>
        <Link className="ap-button ap-button-green" href="/make-a-request">Make a request</Link>
      </div>
    </section>
  );
}
