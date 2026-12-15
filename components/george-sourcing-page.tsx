const browse = "https://app.fpx.nz/explore-fpx-sourcing";
const request = `${browse}?request=1`;
const access = "https://app.fpx.nz/sourcing-sign-up";

const browseCategories = [
  "Manufacturing",
  "Building & Construction",
  "Outdoor & Landscaping",
  "Dunnage",
];

export function GeorgeSourcingPage() {
  return (
    <>
      <section className="ap-hero gsp-hero">
        <img
          src="/images/fpx-hero-timber-yard.webp"
          alt=""
          className="ap-hero-image"
          width="1774"
          height="887"
        />
        <div className="ap-container ap-hero-content">
          <p className="ap-eyebrow">FPX SOURCING</p>
          <h1>Browse timber. Request a quote.</h1>
          <p className="ap-hero-lead">
            Explore timber by category, grade and size, or send us your requirements.
            You can browse and request a quote without an account.
          </p>
          <div className="ap-actions">
            <a className="ap-button ap-button-light" href={browse}>Browse Timber</a>
            <a className="ap-button ap-button-outline" href={request}>Request a Quote</a>
          </div>
          <p className="ap-trust">
            FPX Sourcing by Sutcliffe Trading. Supplying New Zealand timber since 1988.
          </p>
        </div>
      </section>

      <section className="ap-section ap-warm">
        <div className="ap-container">
          <div className="ap-intro">
            <p className="ap-eyebrow">PRODUCTS &amp; STOCK</p>
            <h2>Find the right timber for your job.</h2>
          </div>
          <div className="gsp-choices">
            <article className="gsp-option">
              <div className="gsp-copy">
                <h3>Browse the catalogue</h3>
                <p>Explore timber specifications, dimensions and catalogue lengths.</p>
                <ul className="gsp-categories" aria-label="Timber categories">
                  {browseCategories.map((category) => <li key={category}>{category}</li>)}
                </ul>
                <a className="ap-button ap-button-green" href={browse}>Browse Timber</a>
              </div>
            </article>
            <article className="gsp-option">
              <div className="gsp-copy">
                <h3>Request a quote</h3>
                <p>
                  Specify the grade, dimensions, treatment and quantity you need.
                  Add your delivery details and FPX will confirm supply and pricing.
                  For export requests, include your destination.
                </p>
                <a className="ap-button ap-button-green" href={request}>Request a Quote</a>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="ap-final">
        <div className="ap-container ap-final-inner">
          <div>
            <h2>Get access to live stock</h2>
            <p>
              Request an account to see current stock and eligible pricing.
              Sign in to track quotes and orders, and check out where your account allows it.
            </p>
          </div>
          <div className="ap-actions">
            <a className="ap-button ap-button-light" href={access}>Get FPX Access</a>
          </div>
        </div>
      </section>
    </>
  );
}
