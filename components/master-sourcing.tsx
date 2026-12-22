/* eslint-disable @next/next/no-html-link-for-pages */
"use client";
import Image from "next/image";
import { Eyebrow, AppButtons } from "./master-shared";

const requestSteps=[
  ["01","Submit request","Add the product, specification, quantity and delivery requirements you know."],
  ["02","Requirement reviewed","The requirement is reviewed and suitable sourcing options are identified."],
  ["03","Review quotation","Review the product, pricing and relevant supply details."],
  ["04","Confirm order","Confirm the option that works for the requirement."]
];
const shopSteps=[
  ["01","Browse Stock","Explore available timber, specifications and pricing."],
  ["02","Review fit","Check product details, specials and tier-volume pricing where available."],
  ["03","Continue in FPX","Eligible customers can move into the ordering experience through their FPX account."]
];

export function SourceTimberPage(){return <>
  <section className="pst-hero">
    <Image src="/images/product-groups/manufacturing/manufacturing-warehouse-bundles.png" alt="Commercial timber bundles in New Zealand" width={1920} height={1200} sizes="100vw" priority/>
    <div className="pst-hero-shade"/>
    <div className="pst-hero-copy">
      <Eyebrow>FPX SOURCING</Eyebrow>
      <h1>Source timber with<br/><span className="headline-accent">a clear way in.</span></h1>
      <p>Browse timber already available through FPX, or submit a timber requirement when the product, specification or quantity you need is not listed.</p>
      <AppButtons/>
    </div>
  </section>

  <section className="pst-positioning" aria-labelledby="what-is-fpx-sourcing">
    <div className="pst-positioning-main">
      <Eyebrow>WHAT IS FPX SOURCING?</Eyebrow>
      <h2 id="what-is-fpx-sourcing">A digital way to source commercial timber.</h2>
      <p>FPX is the customer-facing portal for browsing available timber and pricing, submitting requirements, reviewing quotations and managing orders. Sutcliffe Trading sells and invoices the timber supplied through FPX.</p>
    </div>
    <aside className="pst-access-note" aria-label="Explore FPX before signing up">
      <span className="pst-access-kicker">EXPLORE BEFORE YOU SIGN UP</span>
      <h3>No account needed to start.</h3>
      <p>Browse available timber or submit a timber requirement first. Full FPX access adds the customer account experience for quotations, orders and account tools.</p>
      <a className="pst-access-primary" href="https://app.fpx.nz/sourcing-sign-up">Get FPX Access</a>
    </aside>
  </section>

  <section className="pst-intro">
    <Eyebrow>TWO SOURCING ROUTES</Eyebrow>
    <h2>Choose the route that matches the requirement.</h2>
    <p>Start with available Stock when the timber is already listed. Use a Request when the product, specification or quantity you need is not currently available.</p>
    <nav aria-label="FPX sourcing routes">
      <a href="#source-stock"><span>01</span>Stock</a>
      <a href="#source-request"><span>02</span>Request</a>
    </nav>
  </section>

  <section className="pst-routes pst-routes-no-app">
    <article id="source-stock" className="pst-route">
      <div className="pst-route-copy">
        <span className="pst-route-number">01</span>
        <Eyebrow>BROWSE STOCK</Eyebrow>
        <h2>See what is available.</h2>
        <p>Browse timber currently available through FPX and review the information provided for each listing.</p>
        <div className="pst-route-points">
          <div><h3>Product information</h3><p>Review available timber, specifications and pricing through FPX.</p></div>
          <div><h3>Commercial pricing</h3><p>Specials and tier-volume pricing can be shown where available. Merchants and commercial end users can order available timber subject to account access.</p></div>
        </div>
      </div>
      <details className="pst-route-path">
        <summary><span>STOCK PATH</span><small>3 steps</small><b aria-hidden="true">+</b></summary>
        <div>{shopSteps.map(([num,title,copy])=><div key={num}><span>{num}</span><h3>{title}</h3><p>{copy}</p></div>)}</div>
      </details>
      <a className="pst-route-cta" href="https://app.fpx.nz/sourcing-sign-up">Get FPX Access</a>
    </article>

    <article id="source-request" className="pst-route is-reverse">
      <div className="pst-route-copy">
        <span className="pst-route-number">02</span>
        <Eyebrow>REQUEST TIMBER</Eyebrow>
        <h2>Tell us what you need.</h2>
        <p>Submit a specific timber requirement when the product, specification or quantity you need is not listed or currently available.</p>
        <div className="pst-route-points">
          <div><h3>From the product list</h3><p>Start with a known product and provide the specification and quantity required.</p></div>
          <div><h3>Specific requirement</h3><p>Submit the detail you know, including delivery requirements and timing where relevant.</p></div>
        </div>
      </div>
      <details className="pst-route-path">
        <summary><span>REQUEST PATH</span><small>4 steps</small><b aria-hidden="true">+</b></summary>
        <div>{requestSteps.map(([num,title,copy])=><div key={num}><span>{num}</span><h3>{title}</h3><p>{copy}</p></div>)}</div>
      </details>
      <a className="pst-route-cta" href="/make-a-request">Submit a timber request</a>
    </article>
  </section>

  <section className="pst-close">
    <div><Eyebrow>ONE PLACE TO START</Eyebrow><h2>Browse what is available.<br/><span className="headline-accent">Request what is not.</span></h2><p>Start through FPX. Existing customers can continue through quotations and order management in their account.</p></div>
    <AppButtons/>
  </section>
</>}

const howIcons = [
  "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zm0 2.2L6 8.4v7.2l6 3.4 6-3.4V8.4l-6-3.2z",
  "M4 6h16v3H4V6zm0 5h16v3H4v-3zm0 5h10v3H4v-3z",
  "M7 4h10v3H7V4zm-2 5h14v11H5V9zm3 3v2h8v-2H8zm0 4v2h5v-2H8z",
  "M3 13h11V7H3v6zm12-4h3l3 3v4h-2.2a2.2 2.2 0 01-4.1 0H10a2.2 2.2 0 01-4.1 0H3v-2h12V9z",
  "M12 5V2L8 6l4 4V7a5 5 0 11-5 5H5a7 7 0 107-7z",
  "M12 3a4 4 0 014 4v1h1a3 3 0 010 6h-1v1a4 4 0 01-8 0v-1H7a3 3 0 010-6h1V7a4 4 0 014-4z",
];

export function HowPage(){const steps=[["01","Verified New Zealand Supply","Timber is checked against the specification before it is offered, for domestic and export buyers."],["02","Live Stock or Request List","Order priced timber from live stock, or send a request when the line is not listed."],["03","Order in FPX","See volume pricing, then check out or approve the quote."],["04","Delivery to yard or site","Freight is coordinated to your yard or site, in New Zealand or by export."],["05","Fast Reorder","Order history, deliveries, and saved specs stay in one place."],["06","Trade Support","The NZ team stays with the order after it is placed, through delivery and any follow-up."]];return <>
<section className="phw-hero phw-hero-flow">
  <div className="phw-hero-copy">
    <Eyebrow>HOW FPX WORKS</Eyebrow>
    <h1>From live stock<br/><span className="headline-accent">to delivery.</span></h1>
    <p>Order what is available, or request what is not. FPX keeps the quote, the order, the delivery and the paperwork together.</p>
    <AppButtons/>
  </div>
  <div className="phw-diagram" aria-label="FPX supply chain">
    <svg className="phw-diagram-lines phw-diagram-lines-desktop" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <line x1="50" y1="50" x2="20" y2="12"/>
      <line x1="50" y1="50" x2="80" y2="12"/>
      <line x1="50" y1="50" x2="18" y2="42"/>
      <line x1="50" y1="50" x2="82" y2="42"/>
      <line x1="50" y1="50" x2="20" y2="82"/>
      <line x1="50" y1="50" x2="80" y2="82"/>
    </svg>
    <svg className="phw-diagram-lines phw-diagram-lines-mobile" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <line x1="50" y1="50" x2="24" y2="12"/>
      <line x1="50" y1="50" x2="76" y2="12"/>
      <line x1="50" y1="50" x2="24" y2="30"/>
      <line x1="50" y1="50" x2="76" y2="30"/>
      <line x1="50" y1="50" x2="24" y2="86"/>
      <line x1="50" y1="50" x2="76" y2="86"/>
    </svg>
    <div className="phw-diagram-core"><span>FPX</span></div>
    <ol>
      {steps.map(([num,title,copy], index)=>(
        <li key={num} className={`phw-node phw-node-${index + 1}`}>
          <span className="phw-node-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d={howIcons[index]}/></svg>
          </span>
          <b>{title}</b>
          <small>{copy}</small>
        </li>
      ))}
    </ol>
  </div>
</section>
</>}
