import Image from "next/image";
import { CategoryScroller } from "./category-scroller";
import "./category-scroller.css";

const browse = "https://app.fpx.nz/sourcing-sign-up";
const request = "/make-a-request";

export function GeorgeTimberPage(){
  return <>
    <section className="ap-hero">
      <Image src="/images/product-groups/manufacturing/manufacturing-hero-pine-stack.png" alt="" fill sizes="100vw" priority className="ap-hero-image"/>
      <div className="ap-container ap-hero-content">
        <p className="ap-eyebrow">TIMBER RANGE</p>
        <h1>New Zealand timber for the job at hand.</h1>
        <p className="ap-hero-lead">Browse the same categories used in the FPX app, or send a request if you already know the timber.</p>
        <div className="ap-actions">
          <a className="ap-button ap-button-light" href={browse}>Sign up for a trade account</a>
          <a className="ap-button ap-button-outline" href={request}>Make a Request</a>
        </div>
      </div>
    </section>

    <section className="gtr-section">
      <div className="ap-container">
        <div className="gtr-head">
          <p className="ap-eyebrow">TIMBER RANGE</p>
          <h2>Browse by category</h2>
          <p>Categories match the FPX app. Open a public page, or make a request.</p>
        </div>
        <CategoryScroller />
      </div>
    </section>

    <section className="ap-section">
      <div className="ap-container ap-request-panel">
        <p className="ap-eyebrow">NEED A SPECIFIC LINE</p>
        <h2>Can&apos;t find the timber you need?</h2>
        <p>Send the grade, dimensions, treatment, and quantity. Domestic loads go direct from the mill.</p>
        <a className="ap-button ap-button-green" href={request}>Make a Request</a>
      </div>
    </section>

    <section className="ap-final"><div className="ap-container ap-final-inner"><div><p className="ap-eyebrow">START WITH FPX</p><h2>Sign up for a trade account.</h2></div><div className="ap-actions"><a className="ap-button ap-button-light" href={browse}>Sign up for a trade account</a><a className="ap-button ap-button-outline" href={request}>Make a Request</a></div></div></section>
  </>;
}
