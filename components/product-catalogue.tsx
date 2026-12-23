"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { productCategoryImages } from "@/data/product-category-images";
import "./product-catalogue.css";

type CatalogueProduct = {
  id: string;
  title: string;
  size: string;
  grade: string;
  treatment: string;
  category: string;
  group: string;
  photo: string;
};

function normalise(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function requestHref(product: CatalogueProduct) {
  const params = new URLSearchParams({
    request: "1",
    productId: product.id,
    product: product.title,
    size: product.size || product.title,
    grade: product.grade || "",
    treatment: product.treatment || "",
  });
  return `/?${params.toString()}`;
}

function rememberRequest(product: CatalogueProduct) {
  try {
    const raw = window.localStorage.getItem("fpx-make-a-request");
    const existing = raw ? JSON.parse(raw) as { items?: Array<Record<string, string>> } : {};
    const items = Array.isArray(existing.items) ? existing.items : [];
    const item = {
      productId: product.id,
      productType: product.title,
      profile: product.size || product.title,
      grade: product.grade || "",
      treatment: product.treatment || "",
      lengths: "",
      quantity: "To confirm",
      notes: product.title,
    };
    const already = items.some((entry) => entry.productId === product.id || (entry.productType === item.productType && entry.profile === item.profile && entry.grade === item.grade && entry.treatment === item.treatment));
    if (!already) items.push(item);
    window.localStorage.setItem("fpx-make-a-request", JSON.stringify({ ...existing, items, step: "products" }));
  } catch {
    // The request list still opens if storage is unavailable.
  }
}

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
  }, [group, category]);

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

  const visible = useMemo(() => {
    const tokens = normalise(query).split(/\s+/).filter(Boolean);
    if (!tokens.length) return products;
    return products.filter((product) => {
      const hay = normalise([product.title, product.size, product.grade, product.treatment, product.category].join(" "));
      const compact = hay.replace(/\s+/g, "");
      return tokens.every((token) => hay.includes(token) || compact.includes(token));
    });
  }, [products, query]);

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
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by product, grade or treatment" />
      </label>
      {loading ? <p className="fpx-catalogue-status">Loading products.</p> : null}
      {!loading && !visible.length ? <p className="fpx-catalogue-status">{configured ? "No products match these filters." : "Products are unavailable right now. Send a request and the NZ team will come back to you."}</p> : null}
      <div className="fpx-catalogue-list">
        {visible.map((product) => (
          <article className="fpx-catalogue-row" key={product.id || `${product.title}-${product.category}-${product.grade}-${product.treatment}`}>
            <div className="fpx-catalogue-photos">
              {product.photo ? <img src={product.photo} alt={product.title} width={96} height={96} /> : <span className="fpx-catalogue-blank" aria-hidden="true" />}
            </div>
            <div className="fpx-catalogue-copy">
              <h2>{product.title}</h2>
              <p>{[product.category, product.size, product.grade, product.treatment].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="fpx-catalogue-actions">
              <Link className="ap-button ap-button-green" href={requestHref(product)} onClick={() => rememberRequest(product)}>Make a request</Link>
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
