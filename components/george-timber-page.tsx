import Link from "next/link";
import { ProductCatalogue } from "./product-catalogue";

export function GeorgeTimberPage({ group = "", category = "" }: { group?: string; category?: string }) {
  return <>
    <ProductCatalogue initialGroup={group} initialCategory={category} />
    <section className="ap-final">
      <div className="ap-container ap-final-inner">
        <div>
          <p className="ap-eyebrow">START WITH FPX</p>
          <h2>Open a trade account.</h2>
        </div>
        <div className="ap-actions">
          <a className="ap-button ap-button-light" href="https://app.fpx.nz/sourcing-sign-up">Open a trade account</a>
          <Link className="ap-button ap-button-outline" href="/make-a-request">Make a Request</Link>
        </div>
      </div>
    </section>
  </>;
}
