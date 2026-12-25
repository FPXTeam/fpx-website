import Image from "next/image";
import Link from "next/link";

const categories = [
  {
    title: "Manufacturing",
    href: "/manufacturing",
    images: ["Manufacturing1.png", "Manufacturing2.png", "Manufacturing3.png", "Manufacturing4.png"],
  },
  {
    title: "Building & Construction",
    href: "/building-construction",
    images: ["Construction1.png", "Construction2.png", "Construction3.png", "Construction4.png", "Construction5.png", "Construction6.png"],
  },
  {
    title: "Cladding & Mouldings",
    href: "/cladding-mouldings",
    images: ["categories/weatherboard.webp", "categories/fascia.webp", "categories/mouldings.webp"],
  },
  {
    title: "Outdoor & Landscaping",
    href: "/outdoor-landscaping",
    images: ["Outdoor1.png", "Outdoor2.png", "Outdoor3.png", "Outdoor4.png"],
  },
  {
    title: "Dunnage",
    href: "/dunnage",
    images: ["Dunnage1.png"],
  },
] as const;

export function GeorgeTimberPage({ group = "", category = "" }: { group?: string; category?: string }) {
  void group;
  void category;
  return <>
    <section className="ap-hero ap-hero-timber">
      <Image src="/images/product-groups/manufacturing/manufacturing-hero-pine-stack.png" alt="" fill sizes="100vw" priority className="ap-hero-image"/>
      <div className="ap-container ap-hero-content">
        <p className="ap-eyebrow">TIMBER RANGE</p>
        <h1>New Zealand timber for the requirement at hand.</h1>
        <p className="ap-hero-lead">Explore product categories, check current listings, or request a specific grade or specification.</p>
        <div className="ap-actions">
          <Link className="ap-button ap-button-light" href="/open-a-trade-account">Open a trade account</Link>
          <Link className="ap-button ap-button-outline" href="/make-a-request" prefetch={false}>Make a request</Link>
        </div>
      </div>
    </section>

    <section className="gtr-section">
      <div className="ap-container">
        <div className="gtr-head">
          <p className="ap-eyebrow">TIMBER PRODUCT GROUPS</p>
          <h2>Explore our timber range</h2>
          <p>Browse timber by category, or submit a request for products you can&apos;t find.</p>
        </div>
        <div className="gtr-grid">
          {categories.map((item, index) => <article className="gtr-card" key={item.title}>
            <Link className={`gtr-media ${item.images.length > 1 ? `gtr-carousel gtr-count-${item.images.length}` : ""}`} href={item.href} aria-label={`Explore ${item.title}`}>
              {item.images.map((image, imageIndex) => <img key={image} className={imageIndex === 0 ? "gtr-active" : ""} src={`/images/${image}`} alt={`${item.title} timber`} loading={index === 0 && imageIndex === 0 ? "eager" : "lazy"}/>)}
              <span className="gtr-number">{String(index + 1).padStart(2, "0")}</span>
            </Link>
            <div className="gtr-copy"><h3>{item.title}</h3><Link href={item.href}>Explore category</Link></div>
          </article>)}
        </div>
      </div>
    </section>

    <section className="ap-section">
      <div className="ap-container ap-request-panel">
        <p className="ap-eyebrow">BROADER SOURCING</p>
        <h2>Can&apos;t find the timber you need?</h2>
        <p>Whether you need a specific grade, custom dimensions or ongoing supply, send us your requirements and we&apos;ll work with New Zealand sawmills to find suitable solutions.</p>
        <Link className="ap-button ap-button-green" href="/make-a-request" prefetch={false}>Make a request</Link>
      </div>
    </section>

    <section className="ap-final">
      <div className="ap-container ap-final-inner">
        <div>
          <p className="ap-eyebrow">START WITH FPX</p>
          <h2>Browse timber or tell us what you need.</h2>
        </div>
        <div className="ap-actions">
          <Link className="ap-button ap-button-light" href="/open-a-trade-account">Open a trade account</Link>
          <Link className="ap-button ap-button-outline" href="/make-a-request" prefetch={false}>Make a request</Link>
        </div>
      </div>
    </section>
  </>;
}
