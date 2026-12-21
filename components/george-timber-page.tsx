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
        <p className="ap-hero-lead">Explore some of the categories that can be found on FPX, or send your requirements and we will source the timber.</p>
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
          <h2>Timber range</h2>
          <p>Browse the visible FPX categories by product group, or send your specs through.</p>
        </div>
        <CategoryScroller />
      </div>
    </section>

    <section className="ap-section">
      <div className="ap-container ap-request-panel">
        <p className="ap-eyebrow">NEED A SPECIFIC LINE</p>
        <h2>Send your requirements. We will source it.</h2>
        <p>Tell us what you need, even if grade or treatment is still open. Send your specs through and our NZ team will come back to you.</p>
        <a className="ap-button ap-button-green" href={request}>Make a Request</a>
      </div>
    </section>

    <section className="ap-final"><div className="ap-container ap-final-inner"><div><p className="ap-eyebrow">START WITH FPX</p><h2>Sign up for a trade account.</h2></div><div className="ap-actions"><a className="ap-button ap-button-light" href={browse}>Sign up for a trade account</a><a className="ap-button ap-button-outline" href={request}>Make a Request</a></div></div></section>
  </>;
}
