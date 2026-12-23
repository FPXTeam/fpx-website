import Link from "next/link";
import { CategoryShowcase } from "./category-showcase";

export function GeorgeTimberPage({ category = "" }: { group?: string; category?: string }) {
  return <>
    <CategoryShowcase category={category} />
    <section className="ap-final">
      <div className="ap-container ap-final-inner">
        <div>
          <p className="ap-eyebrow">START WITH FPX</p>
          <h2>Open a trade account.</h2>
        </div>
        <div className="ap-actions">
          <a className="ap-button ap-button-light" href="https://app.fpx.nz/sourcing-sign-up">Open a trade account</a>
          <Link className="ap-button ap-button-outline" href="/make-a-request" prefetch={false}>Make a request</Link>
        </div>
      </div>
    </section>
  </>;
}
