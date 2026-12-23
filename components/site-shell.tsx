/* eslint-disable @next/next/no-html-link-for-pages */
import Image from "next/image";
import Link from "next/link";
import { CookieConsent } from "./cookie-consent";
import { FooterSubscribe } from "./footer-subscribe";
import "./george-site-shell.css";

export function Header(){
  return <header className="george-header">
    <div className="george-wrap george-nav">
      {/* Full HTML documents sit outside the Next layout, so these stay anchors. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className="george-brand" href="/" aria-label="FPX | Forest Products Exchange home">
        <Image src="/images/brand-assets/fpx-logo-x-eggshell-white.png" alt="" width={72} height={72} sizes="40px" priority/>
        <span className="george-brand-lockup"><span>FPX</span><i>|</i><span>Forest Products Exchange</span></span>
      </a>
      <nav className="george-links" aria-label="Primary navigation">
        <Link href="/products">Products</Link>
        <Link href="/our-customers">Who we supply</Link>
        <Link href="/how-fpx-works">How FPX works</Link>
        <Link href="/about-us">About</Link>
      </nav>
      <div className="george-nav-actions">
        <a className="george-login" href="https://app.fpx.nz/sign-in">Sign in</a>
        <a className="george-access" href="https://app.fpx.nz/sourcing-sign-up">Open a trade account</a>
      </div>
      <details className="george-mobile-menu">
        <summary aria-label="Open navigation"><span className="george-hamburger"><i/><i/><i/></span></summary>
        <div className="george-mobile-panel">
          <nav aria-label="Mobile navigation">
            <Link href="/products">Products</Link>
            <Link href="/our-customers">Who we supply</Link>
            <Link href="/how-fpx-works">How FPX works</Link>
            <Link href="/about-us">About</Link>
          </nav>
          <div className="george-mobile-actions">
            <a href="https://app.fpx.nz/sign-in">Sign in</a>
            <a href="https://app.fpx.nz/sourcing-sign-up">Open a trade account</a>
          </div>
        </div>
      </details>
    </div>
  </header>;
}

export function Footer(){
  return <footer className="george-footer">
    <div className="george-wrap">
      <div className="george-footer-grid">
        <div className="george-footer-brand">
          <Image src="/images/brand-assets/fpx-logo-horizontal-green-gradient.png" alt="FPX" width={160} height={72} sizes="140px"/>
          <p>FPX is where timber businesses source and manage New Zealand timber. Timber supplied by Sutcliffe Trading, your New Zealand timber trading partner since 1988.</p>
        </div>
        <div className="george-footer-col"><h2>Buy</h2><Link href="/products">Products</Link>{/* eslint-disable-next-line @next/next/no-html-link-for-pages */}<a href="/make-a-request">Make a Request</a><Link href="/how-fpx-works">How FPX works</Link><Link href="/our-customers">Who we supply</Link></div>
        <div className="george-footer-col"><h2>Resources</h2><Link href="/industry-insights">Insights</Link><Link href="/saw-point">Saw Point</Link><Link href="/frequently-asked-questions">FAQ</Link></div>
        <div className="george-footer-col"><h2>Account</h2><a href="https://app.fpx.nz/sign-in">Sign in</a><a href="https://app.fpx.nz/sourcing-sign-up">Open a trade account</a><Link href="/about-us">About</Link><Link href="/contact-us">Contact</Link></div>
      </div>
      <FooterSubscribe/>
      <div className="george-footer-bottom" data-nosnippet><span>© 2026 Forest Products Exchange Limited</span><nav aria-label="Legal links"><Link href="/terms-and-conditions">Terms &amp; Conditions</Link><Link href="/privacy-policy">Privacy Policy</Link><Link href="/cookie-policy">Cookie Policy</Link><Link href="/cookie-settings">Cookie Settings</Link></nav></div>
    </div>
  </footer>;
}

export function Shell({children}:{children:React.ReactNode}){return <><a className="skip-link" href="#main-content">Skip to main content</a><Header/>{children}<Footer/><CookieConsent/></>}
