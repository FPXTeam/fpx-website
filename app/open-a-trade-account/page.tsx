import type { Metadata } from "next";
import Script from "next/script";
import { Shell } from "@/components/site-shell";
import "../../public/request-list.css";

export const metadata: Metadata = {
  title: "Open a trade account | FPX",
  description: "Request FPX access for your business. Open a trade account to source New Zealand timber.",
  alternates: { canonical: "/open-a-trade-account" },
};

export default function OpenTradeAccountPage() {
  return (
    <Shell>
      <main id="main-content" className="trade-page">
        <div className="trade-wrap">
          <p className="request-eyebrow">TRADE ACCOUNT</p>
          <h1>Open a trade account</h1>
          <p className="lead">Tell us about your business and the timber you buy. FPX will review the application and come back to you.</p>
          <div id="trade-account-form" />
        </div>
      </main>
      <Script src="/trade-account-form.js" strategy="afterInteractive" />
    </Shell>
  );
}
