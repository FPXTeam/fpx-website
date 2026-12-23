import Image from "next/image";
import Link from "next/link";

const browse = "https://app.fpx.nz/sourcing-sign-up";
const request = "/make-a-request";
const timberGroups = [
  ["Manufacturing","Timber feedstock for processors and manufacturers.","product-groups/manufacturing/manufacturing-warehouse-bundles.png","manufacturing"],
  ["Building & Construction","Structural, building and finishing products.","product-groups/building-construction/building-roof-framing.png","building-construction"],
  ["Outdoor & Landscaping","Timber for fencing, decking and retaining.","product-groups/outdoor-landscaping/outdoor-slat-fence.png","outdoor-landscaping"],
  ["Dunnage","Timber for load support and industrial transport.","product-groups/dunnage/dunnage-stamped-stack.png","dunnage"]
];

function Actions({light=false}:{light?:boolean}) {
  return <div className="ap-actions">
    <a className={light?"ap-button ap-button-light":"ap-button ap-button-green"} href={browse}>Get FPX Access</a>
    <a className={light?"ap-button ap-button-outline":"ap-button ap-button-line"} href={request}>Submit a Timber Request</a>
  </div>;
}
function Intro({label,title,copy}:{label:string;title:string;copy:string}) {
  return <div className="ap-intro"><p className="ap-eyebrow">{label}</p><h2>{title}</h2><p>{copy}</p></div>;
}
function Hero({label,title,copy,image,children,short=false}:{label:string;title:string;copy:string;image:string;children?:React.ReactNode;short?:boolean}) {
  return <section className={short?"ap-hero ap-hero-short":"ap-hero"}>
    <Image src={image} alt="" fill sizes="100vw" priority className="ap-hero-image"/>
    <div className="ap-container ap-hero-content"><p className="ap-eyebrow">{label}</p><h1>{title}</h1><p className="ap-hero-lead">{copy}</p>{children}</div>
  </section>;
}
function Final({title,copy}:{title:string;copy?:string}) {
  return <section className="ap-final"><div className="ap-container ap-final-inner"><div><p className="ap-eyebrow">START WITH FPX</p><h2>{title}</h2>{copy&&<p>{copy}</p>}</div><div className="ap-actions"><a className="ap-button ap-button-light" href={browse}>Sign up for a trade account</a><a className="ap-button ap-button-outline" href={request}>Make a Request</a></div></div></section>;
}

export function ApprovedSourcing(){
  return <>
    <Hero label="FPX" title="Two ways to source timber." copy="Spend less time finding suitable supply. Check listed stock or send a specific requirement for FPX to investigate." image="/images/fpx-hero-timber-yard.webp"><Actions light/><p className="ap-trust">Supplied by Sutcliffe Trading. Supplying New Zealand timber since 1988.</p></Hero>
    <section className="ap-section ap-warm"><div className="ap-container">
      <Intro label="CHOOSE YOUR STARTING POINT" title="Browse what is available. Request what you need." copy="Browse current listings in one place or send the grade, dimensions and quantity you need. Both routes are available before requesting full account access."/>
      <div className="ap-two">
        <article className="ap-card"><div className="ap-screen"><Image src="/images/fpx-browse-stock-homepage.png" alt="FPX Browse Stock interface" width={1300} height={780}/></div><div className="ap-card-body"><p className="ap-number">01 · FPX STOCK</p><h3>See what is available now.</h3><p>Review current listings, specifications and pricing in one place. Specials and volume pricing appear where available.</p><a className="ap-text-link" href={browse}>Get FPX Access</a></div></article>
        <article className="ap-card"><div className="ap-screen"><Image src="/images/fpx-submit-request-homepage.png" alt="FPX timber request interface" width={1300} height={780}/></div><div className="ap-card-body"><p className="ap-number">02 · TIMBER REQUEST</p><h3>Source a specific requirement.</h3><p>Send the grade, dimensions, treatment, quantity and delivery location you know. FPX can investigate options without you contacting multiple suppliers.</p><a className="ap-text-link" href={request}>Submit a Timber Request</a></div></article>
      </div>
    </div></section>
    <section className="ap-section"><div className="ap-container ap-split"><div><Intro label="AFTER YOU START" title="From requirement to order." copy="With full customer access, FPX brings quotations, orders and order documents into your account so your team can see order status in one login."/></div><div className="ap-steps"><div><b>01</b><span>Browse stock or submit your requirement</span></div><div><b>02</b><span>Review product and commercial details</span></div><div><b>03</b><span>See order status and documents such as heat certs and dispatch dockets in your FPX account</span></div></div></div></section>
    <Final title="Start with the timber you need." copy="Check current stock first, or send a specific requirement."/>
  </>;
}

const stock=[
  ["Rough Sawn Timber","Commercial sawn Radiata pine.","stock-sawn-timber.webp"],
  ["Structural Timber","SG graded framing and structural sections.","category-structural-timber.webp"],
  ["Dressed & Machined","Processed, dressed and machined timber.","Manufacturing2.png"],
  ["Premium & Appearance","Clear and higher-grade timber.","stock-premium-appearance.webp"],
  ["Fencing & Outdoor","Treated timber for fencing and outdoor use.","product-groups/outdoor-landscaping/outdoor-slat-fence.png"],
  ["Posts & Heavy Treated","Posts and heavier treated sections.","Construction3.png"]
];
export function ApprovedTimber(){
  return <>
    <Hero label="TIMBER RANGE" title="New Zealand timber for the requirement at hand." copy="Explore product types, check current listings, or request a specific grade or specification." image="/images/product-groups/manufacturing/manufacturing-hero-pine-stack.png"><Actions light/></Hero>
    <section className="ap-section ap-warm"><div className="ap-container"><Intro label="FPX STOCK" title="Explore common timber product types." copy="These examples show the types of timber you can look for through FPX. Check current listings for individual products, specifications and availability."/><div className="ap-stock-grid">{stock.map(([title,copy,image])=><article className="ap-card ap-stock" key={title}><Image src={`/images/${image}`} alt={title} width={700} height={450}/><div className="ap-card-body"><h3>{title}</h3><p>{copy}</p></div></article>)}</div><a className="ap-button ap-button-green ap-under-grid" href={browse}>Get FPX Access</a></div></section>
    <section className="ap-section"><div className="ap-container"><Intro label="TIMBER RANGE" title="Explore our timber range" copy="Browse timber by category, or submit a request for products you can&apos;t find."/><div className="ap-group-grid">{timberGroups.map(([title,copy,image,slug])=><Link className="ap-card ap-group" href={`/${slug}`} key={slug}><Image src={`/images/${image}`} alt={`${title} timber`} width={700} height={450} sizes="(max-width: 650px) 50vw, 25vw"/><div className="ap-card-body"><h3>{title}</h3><p>{copy}</p><span className="ap-text-link">Explore range</span></div></Link>)}</div></div></section>
    <section className="ap-section"><div className="ap-container ap-request-panel"><p className="ap-eyebrow">BROADER SOURCING</p><h2>Can&apos;t find the timber you need?</h2><p>Whether you need a specific grade, custom dimensions or ongoing supply, send us your requirements and we&apos;ll work with our suppliers to find suitable solutions.</p><a className="ap-button ap-button-green" href={request}>Submit a Timber Request</a></div></section>
  </>;
}

const audiences=[
  ["wood-processors","WOOD PROCESSORS & MANUFACTURERS","Help keep production moving.","Send the grade, dimensions and volume you need for production. See what is available, order on account, and check order status and documents such as heat certs and dispatch dockets in one login.","segment-wood-processors.webp",request,"Make a Request",["Multiple mills","Curtainsiders","Flatdecks"]],
  ["timber-merchants","TIMBER MERCHANTS","Fill supply gaps and find opportunities.","Keep the yard stocked with treated and untreated lines. See what is available, order on account, and check order status and documents such as heat certs and dispatch dockets in one login.","merchants-two-trucks-treated-yard.webp",browse,"Sign up for a trade account",["Multiple mills","Curtainsiders","Flatdecks"]],
  ["commercial-end-users","COMMERCIAL CONTRACTORS & END USERS","Keep project purchasing straightforward.","Send the project specification for construction, civil, fencing, ports and other commercial work. See what is available, order on account, and check order status and documents such as heat certs and dispatch dockets in one login.","segment-commercial-end-users.webp",request,"Make a Request",["Multiple mills","Curtainsiders","Flatdecks","40-foot high-cube containers"]]
] as const;
export function ApprovedCustomers(){
  return <>
    <Hero short label="WHO WE SUPPLY" title="Built for timber businesses." copy="Wood processors, timber merchants, and commercial contractors in New Zealand and for export." image="/images/merchants-two-trucks-treated-yard.webp"/>
    <section className="ap-section"><div className="ap-container"><Intro label="WHO USES FPX" title="Start with the way you buy." copy="FPX supports repeat manufacturing supply, stock top-ups for merchants, and project specifications."/><div className="ap-audiences">{audiences.map(([id,label,title,copy,image,href,cta,supply])=><article className="ap-audience" id={id} key={label}><div className="ap-audience-image"><Image className={id==="timber-merchants"?"ap-merchants-photo":undefined} src={`/images/${image}`} alt={id==="timber-merchants"?"Two white trucks in a timber yard with stacks of treated timber":label.toLowerCase()+" timber setting"} fill sizes="(max-width: 850px) 100vw, 48vw"/></div><div className="ap-audience-copy"><p className="ap-eyebrow">{label}</p><h2>{title}</h2><p>{copy}</p><ul className="ap-supply-badges">{supply.map(item=><li key={item}>{item}</li>)}</ul><div className="ap-audience-actions"><a className="ap-button ap-button-green" href={href}>{cta}</a><a className="ap-text-link" href={href===browse?request:browse}>{href===browse?"Make a Request":"Sign up for a trade account"}</a></div></div></article>)}</div>
    </div></section>
    <Final title="Sign up for a trade account."/>
  </>;
}

export function ApprovedIntelligence(){
  return <>
    <Hero label="INSIGHTS" title="Timber news and market notes." copy="Public timber news and guides sit on this website. Signed-in customers can also see selected market figures in FPX." image="/images/fpx-hero-timber-yard.webp"/>
    <section className="ap-section"><div className="ap-container ap-split"><Intro label="FPX INSIGHTS" title="News, guides, and market figures in FPX." copy="Read public timber news and guides here. Sign in if you already have a trade account and want the market figures inside FPX."/><div className="ap-note"><h3>Looking for timber?</h3><p>Send a request, or sign up for a trade account.</p><Actions/></div></div></section>
  </>;
}

const team=[
  {id:"george-harman",name:"George Harman",role:"Managing Director",image:"/images/team/George.png",copy:"George brings hands-on timber industry experience to FPX, with a focus on practical sourcing, commercial relationships and making the buying process easier to navigate."},
  {id:"gabriela-molloy",name:"Gabriela Molloy",role:"General Manager",image:"/images/team/Gabriela.png",copy:"Gabriela leads the day-to-day delivery of FPX, helping keep the sourcing experience clear, responsive and useful for timber businesses across New Zealand."}
];
export function ApprovedAbout(){
  return <>
    <Hero label="ABOUT FPX" title="A timber partner for the New Zealand trade." copy="Sutcliffe Trading is New Zealand's longest-standing timber broker. FPX is how timber businesses order, with that experience behind the order." image="/images/george-gabriela.png"/>
    <section className="ap-section"><div className="ap-container ap-split"><Intro label="SUTCLIFFE TRADING" title="People, relationships and timber knowledge." copy="Sutcliffe Trading is New Zealand's longest-standing timber broker, with mill relationships rooted in the trade. FPX is how timber businesses buy. It is the people, the long-standing mill relationships, and the practical timber knowledge behind every order, so timber businesses get what they asked for."/ ><div className="ap-note"><h3>Backed by New Zealand timber trading since 1988.</h3><p>If there is ever an issue with a load, you deal with the team in New Zealand.</p><Link className="ap-text-link" href="/how-fpx-works">How FPX works</Link></div></div></section>
    <section className="pab5-team"><div className="pab5-team-head"><p className="ap-eyebrow">THE PEOPLE BEHIND FPX</p><h2>Timber knowledge behind FPX.</h2><p>FPX is digital by design, and the sourcing is still backed by people who know the New Zealand timber trade.</p></div><div className="pab5-team-stage"><article id={team[0].id} className="pab5-bio pab5-bio-left"><small>{team[0].role}</small><h3>{team[0].name}</h3><p>{team[0].copy}</p></article><div className="pab5-figures" aria-label="George Harman and Gabriela Molloy"><Image className="pab5-figure pab5-george" src={team[0].image} alt={`${team[0].name}, ${team[0].role} at FPX`} width={800} height={1200} sizes="(max-width: 700px) 55vw, 28vw"/><Image className="pab5-figure pab5-gabriela" src={team[1].image} alt={`${team[1].name}, ${team[1].role} at FPX`} width={800} height={1200} sizes="(max-width: 700px) 55vw, 28vw"/></div><article id={team[1].id} className="pab5-bio pab5-bio-right"><small>{team[1].role}</small><h3>{team[1].name}</h3><p>{team[1].copy}</p></article></div></section>
    <Final title="Sign up for a trade account." copy="Trade accounts see Stock, requests, and orders. You can also build a request list first."/>
  </>;
}
