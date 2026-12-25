/* eslint-disable @next/next/no-html-link-for-pages */
"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect } from "react";
export const productGroups = [
  ["Manufacturing","Timber feedstock for wood processors and timber manufacturers to remanufacture into finished products.","product-groups/manufacturing/manufacturing-warehouse-bundles.png","manufacturing"],
  ["Building & Construction","Timber products for structural, building and specialist construction applications.","product-groups/building-construction/building-roof-framing.png","building-construction"],
  ["Cladding & Mouldings","Weatherboard, fascia and mouldings for cladding and finishing timber buildings.","categories/weatherboard.webp","cladding-mouldings"],
  ["Outdoor & Landscaping","Treated and purpose-made timber for landscaping, fencing, retaining and outdoor construction.","product-groups/outdoor-landscaping/outdoor-slat-fence.png","outdoor-landscaping"],
  ["Dunnage","Timber dunnage for freight, shipping, load support and industrial transport applications.","product-groups/dunnage/dunnage-stamped-stack.png","dunnage"],
];

export const pageData: Record<string,{eyebrow:string;title:string;intro:string}> = {
  "products": {eyebrow:"PRODUCTS",title:"Timber for the work New Zealand does.",intro:"Explore FPX products, then check current Stock and Offers or create a Request when the exact product, specification or quantity is not listed."},
  "manufacturing": {eyebrow:"PRODUCT GROUP",title:"Manufacturing",intro:"Timber feedstock for New Zealand wood processors and timber manufacturers to remanufacture into finished products."},
  "building-construction": {eyebrow:"PRODUCT GROUP",title:"Building & Construction",intro:"Structural, building and specialist construction timber for commercial projects across New Zealand."},
  "cladding-mouldings": {eyebrow:"PRODUCT GROUP",title:"Cladding & Mouldings",intro:"Weatherboard, fascia and mouldings for cladding and finishing timber buildings across New Zealand."},
  "outdoor-landscaping": {eyebrow:"PRODUCT GROUP",title:"Outdoor & Landscaping",intro:"Treated and purpose-made timber for fencing, retaining, landscaping and outdoor construction across New Zealand."},
  "dunnage": {eyebrow:"PRODUCT GROUP",title:"Dunnage",intro:"Timber dunnage for freight, shipping, load support, storage and industrial transport applications across New Zealand."},
  "source-timber": {eyebrow:"SOURCE TIMBER THROUGH FPX",title:"Find the timber your project needs.",intro:"Explore current Stock and Offers or submit a specific commercial timber requirement before creating an account. If the right timber is not listed, FPX can source wider through suitable New Zealand sawmills, processors and trade supply routes."},
  "how-fpx-works": {eyebrow:"HOW FPX WORKS",title:"Three ways to start. One supported process.",intro:"Send a timber request on this website, then move into the full FPX trade account when you need live stock, pricing and orders."},
  "our-customers": {eyebrow:"OUR CUSTOMERS",title:"Built for businesses that buy timber.",intro:"FPX supports commercial timber buyers across New Zealand, from builders and project teams to timber merchants, procurement teams and wood processors."},
  "saw-point": {eyebrow:"FPX PRESENTS",title:"Saw Point.",intro:"Straight talk on New Zealand timber. No sawdust. Selected industry news, market updates and developments worth paying attention to."},
  "industry-resources": {eyebrow:"FPX INSIGHTS",title:"Practical timber knowledge for New Zealand buyers.",intro:"FPX Insights explains timber characteristics, processing, specifications and sourcing topics for commercial timber buyers in New Zealand."},
  "faq": {eyebrow:"FPX SOURCING FAQ",title:"Questions about sourcing timber through FPX.",intro:"Direct answers about current Stock, Offers, Requests, full customer access, orders and timber sourcing support."},
  "frequently-asked-questions": {eyebrow:"FPX SOURCING FAQ",title:"Questions about sourcing timber through FPX.",intro:"Direct answers about current Stock, Offers, Requests, full customer access, orders and timber sourcing support."},
  "timber-growth-rings": {eyebrow:"FPX INSIGHTS",title:"Radiata Pine Characteristics",intro:"How growth and environment shape timber in New Zealand."},
  "the-science-of-kiln-drying": {eyebrow:"FPX INSIGHTS",title:"The Science of Kiln Drying",intro:"Conventional and continuous kilns, moisture content, and why it matters for Radiata pine."},
  "about-us": {eyebrow:"ABOUT FPX",title:"A better sourcing experience, built around timber.",intro:"Forest Products Exchange Limited operates FPX, a New Zealand commercial timber sourcing service supported by practical industry experience and the Sutcliffe Trading team."},
  "contact-us": {eyebrow:"CONTACT FPX",title:"What timber are you looking for?",intro:"Tell us your commercial timber requirement, ask a sourcing question or get help choosing the right way to start."},
  "terms-and-conditions": {eyebrow:"FPX LEGAL",title:"Terms and Conditions",intro:"Forest Products Exchange Limited"},
  "privacy-policy": {eyebrow:"FPX LEGAL",title:"Privacy Policy",intro:"Forest Products Exchange Limited"},
  "cookie-policy": {eyebrow:"FPX LEGAL",title:"Cookie Policy",intro:"Forest Products Exchange Limited"},
  "cookie-settings": {eyebrow:"FPX PRIVACY",title:"Cookie Settings",intro:"Control optional website preferences."},
};

export const masterPages = Object.keys(pageData);


export function useSiteMotion(pageKey:string){
  useEffect(()=>{
    const root=document.querySelector<HTMLElement>(".master-site");
    if(!root) return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const selector=[
      ":scope > section",
      ":scope > article > header",
      ":scope > article > section",
      ".ph-range-item",
      ".m-source-cards > a",
      ".phw-flow article",
      ".pri-featured",
      ".pri-card",
      ".m-saw-issue-card",
      ".pab5-team article",
      ".ria-intro",
      ".ria-section > header",
      ".ria-section .ria-copy",
      ".ria-section figure",
      ".ria-section blockquote",
      ".kda-benefits",
      ".kda-stats",
      ".kda-study",
      ".kda-comparison",
      ".ria-sourcing > div",
      ".ria-conclusion > div",
      ".ria-sources",
      ".ria-next",
      ".m-cookie-settings > div",
      ".cookie-settings-panel article",
      ".ap-intro",
      ".ap-card",
      ".ap-audience",
      ".ap-request-panel",
      ".ap-steps > div",
      ".ap-note",
      ".ap-final-inner",
      ".pab5-team-head",
      ".pab5-figures",
      ".pab5-bio"
    ].join(",");
    const targets=Array.from(root.querySelectorAll<HTMLElement>(selector))
      .filter((el,index,self)=>self.indexOf(el)===index&&!el.matches(".ap-hero,.ap-section,.ap-final,.pab5-team"));
    targets.forEach((el,index)=>{
      el.classList.add("site-reveal");
      el.style.setProperty("--site-reveal-delay",`${Math.min(index%4,3)*45}ms`);
    });
    root.classList.add("site-motion-ready");
    if(reduced){
      targets.forEach(el=>el.classList.add("is-visible"));
      return()=>root.classList.remove("site-motion-ready");
    }
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){
          (entry.target as HTMLElement).classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },{threshold:.05,rootMargin:"0px 0px -4% 0px"});
    targets.forEach(el=>observer.observe(el));
    return()=>{observer.disconnect();root.classList.remove("site-motion-ready")};
  },[pageKey]);
}

export function useParallax(pageKey:string){
  useEffect(()=>{
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const parallaxNodes=Array.from(document.querySelectorAll<HTMLElement>("[data-master-parallax]"));
    const horizontalTracks=Array.from(document.querySelectorAll<HTMLElement>("[data-horizontal-scroll]"));
    if(!parallaxNodes.length&&!horizontalTracks.length) return;
    let frame = 0;
    const measureTracks=()=>{
      horizontalTracks.forEach(track=>{
        const section=track.closest<HTMLElement>(".m-category-pocket");
        if(!section) return;
        const max=Math.max(0,track.scrollWidth-(track.parentElement?.clientWidth||0)+80);
        const height=window.innerWidth>700?`${window.innerHeight+max+80}px`:"auto";
        if(section.style.height!==height)section.style.height=height;
      });
    };
    const update=()=>{
      parallaxNodes.forEach(el=>{
        const r=el.getBoundingClientRect();
        const speed=Number(el.dataset.speed||.08);
        const y=(window.innerHeight/2-(r.top+r.height/2))*speed;
        el.style.setProperty("--parallax-y",`${Math.max(-90,Math.min(90,y))}px`);
      });
      horizontalTracks.forEach(track=>{
        const section=track.closest<HTMLElement>(".m-category-pocket");
        if(!section) return;
        const windowEl=track.parentElement;
        const max=Math.max(0,track.scrollWidth-(windowEl?.clientWidth||0)+80);
        const r=section.getBoundingClientRect();
        const travel=Math.max(1,r.height-window.innerHeight);
        const progress=Math.max(0,Math.min(1,-r.top/travel));
        track.style.setProperty("--horizontal-x",`${-progress*max}px`);
      });
      frame=0;
    };
    const onScroll=()=>{if(!frame)frame=requestAnimationFrame(update)};
    const onResize=()=>{measureTracks();onScroll()};
    measureTracks();update(); window.addEventListener("scroll",onScroll,{passive:true}); window.addEventListener("resize",onResize,{passive:true});
    return()=>{window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",onResize);if(frame)cancelAnimationFrame(frame)};
  },[pageKey]);
}

export const Eyebrow=({children}:{children:React.ReactNode})=><p className="m-eyebrow">{children}</p>;
export const AppButtons=()=> <div className="m-actions"><a className="m-btn m-btn-primary" href="/open-a-trade-account">Open a trade account</a>{/* eslint-disable-next-line @next/next/no-html-link-for-pages */}<a className="m-btn m-btn-ghost" href="/make-a-request">Make a Request</a></div>;
export const Breadcrumbs=({items}:{items:[string,string][]})=><nav className="m-breadcrumbs" aria-label="Breadcrumb">{items.map(([label,href],i)=><span key={href}>{i>0&&<b>/</b>}{i===items.length-1?<span aria-current="page">{label}</span>:<Link href={href}>{label}</Link>}</span>)}</nav>;
export function LightCTA(){return <section className="m-cta"><div className="m-cta-panel"><div className="m-cta-lines"/><div className="m-cta-content"><Eyebrow>START SOURCING</Eyebrow><h2>Ready to source <span className="headline-accent">smarter?</span></h2><p>Send a timber request without an account, or get FPX access to see Stock and pricing.</p><AppButtons/></div><Image className="m-cta-x" src="/images/fpx-logo-x-original.png" alt="" width={495} height={504} sizes="(max-width: 700px) 45vw, 32vw" quality={80}/></div></section>;}
export function InnerHero({slug}:{slug:string}){const d=pageData[slug] ?? pageData["source-timber"];const image=slug==="our-customers"?"customer-buyers.webp":slug==="source-timber"?"category-manufacturing-grades.webp":slug==="about-us"?"fpx-hero-timber-yard.webp":"category-structural-timber.webp";const imageAlt=slug==="our-customers"?"New Zealand commercial timber buyers":slug==="source-timber"?"Commercial timber stock available for sourcing through FPX":slug==="about-us"?"New Zealand timber stored in a commercial yard":"Structural timber framing in New Zealand";return <section className={`m-inner-hero hero-${slug} m-animate-in`}><div><Eyebrow>{d.eyebrow}</Eyebrow><h1>{d.title}</h1><p>{d.intro}</p>{!["faq","saw-point","industry-resources","terms-and-conditions","privacy-policy","cookie-policy","cookie-settings"].includes(slug)&&<AppButtons/>}</div>{!['terms-and-conditions','privacy-policy','cookie-policy','cookie-settings','faq','saw-point','industry-resources','contact-us'].includes(slug)&&<div className="m-inner-visual"><img src={`/images/${image}`} alt={imageAlt}/>{slug!=="how-fpx-works"&&<span>{d.eyebrow}</span>}</div>}</section>;}
export function PageCTA(){return <LightCTA/>}
export function SourcePageCTA(){return <section className="m-cta m-source-cta"><div className="m-cta-panel"><div className="m-cta-lines"/><div className="m-cta-content"><Eyebrow>START SOURCING</Eyebrow><h2>Ready to source <span className="headline-accent">smarter?</span></h2><p>Send a timber request on this website, or get FPX access to see Stock and pricing.</p><div className="m-source-cta-proof"><span>No account needed to request</span><span>Trade pricing in FPX</span><span>Sutcliffe Trading since 1988</span></div><AppButtons/></div><Image className="m-cta-x" src="/images/fpx-logo-x-original.png" alt="" width={495} height={504} sizes="(max-width: 700px) 45vw, 32vw" quality={80}/></div></section>}
