import TextField from './TextField';

export default function OpeningHero() {
  return (
    <section className="op" id="top" aria-labelledby="opening-title">
      <div className="opMedia" aria-hidden="true">
        <img
          className="opArt"
          src="/media/opening-parnassus.jpg"
          alt=""
          width={3000}
          height={1965}
          fetchPriority="high"
          decoding="async"
        />
        <div className="opTint" />
        <div className="opField">
          <TextField src="/media/parnassus-grid.json" className="opCanvas" dim={0.36} />
        </div>
        <div className="opShade" />
      </div>

      <div className="opPanel opCopy">
        <p className="opEyebrow">Representation intelligence · Mentix Inc.</p>
        <h1 id="opening-title" className="opTitle">
          See what your organization knows.
        </h1>
        <p className="opDesc">
          Mentix turns documents, data, and media into shared maps where people and AI reason
          together. Every answer stays tied to the evidence behind it.
        </p>
        <div className="opCtas">
          <a className="opCta opCta--primary" href="#platform">
            Explore the platform
          </a>
          <a className="opCta opCta--secondary" href="#contact">
            Talk to us
          </a>
        </div>
      </div>

      <a className="opHint" href="#thesis" aria-label="Scroll to the thesis">
        ↓
      </a>

      <div className="opFoot">
        <a className="opLive" href="#spaces">
          <span className="opLiveDot" aria-hidden="true" />
          <span>
            Now mapping <b>COVID-19 PBMC</b>
          </span>
          <span className="opLiveMeta">59,572 records · open map</span>
        </a>
        <p className="opMit">
          Mantis is our licensed technology, developed at the Kellis Lab at MIT CSAIL. Mentix Inc.
          is an independent company.
        </p>
      </div>
    </section>
  );
}
