const MIT_LINE =
  'Mantis is our licensed technology, developed at the Kellis Lab at MIT CSAIL. Mentix Inc. is an independent company.';

const RINGS = [
  { r: 10, n: 6, cls: 'is-a' },
  { r: 19, n: 11, cls: 'is-b' },
  { r: 28, n: 16, cls: 'is-a' },
  { r: 37, n: 21, cls: 'is-b' },
];

function MatrixDots() {
  const dots: { x: number; y: number; r: number; cls: string }[] = [];
  RINGS.forEach((ring, ri) => {
    const offset = ri * 0.35;
    for (let k = 0; k < ring.n; k++) {
      const a = (k / ring.n) * Math.PI * 2 + offset;
      dots.push({
        x: 240 + Math.cos(a) * ring.r,
        y: 240 + Math.sin(a) * ring.r,
        r: ring.r > 30 ? 1.9 : 1.6,
        cls: ring.cls,
      });
    }
  });
  return (
    <>
      {dots.map((d, i) => (
        <circle key={i} cx={d.x.toFixed(2)} cy={d.y.toFixed(2)} r={d.r} className={`wrDot ${d.cls}`} style={{ animationDelay: `${((i * 137) % 900) / 100} -1.2s` }} />
      ))}
    </>
  );
}

export default function WordRing() {
  return (
    <div className="wr" data-reveal>
      <div className="wrArt" aria-hidden="true">
        <svg viewBox="0 0 480 480" className="wrSvg">
          <defs>
            <path id="wrPathA" d="M240,240 m-190,0 a190,190 0 1,1 380,0 a190,190 0 1,1 -380,0" />
            <path id="wrPathB" d="M240,240 m-124,0 a124,124 0 1,1 248,0 a124,124 0 1,1 -248,0" />
            <path id="wrPathC" d="M240,240 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
          </defs>

          <circle className="wrGuide" cx="240" cy="240" r="190" />
          <circle className="wrGuide wrGuide--dash" cx="240" cy="240" r="154" />
          <circle className="wrGuide" cx="240" cy="240" r="96" />
          <circle className="wrGuide wrGuide--faint" cx="240" cy="240" r="46" />

          <g className="wrSpin wrSpin--a">
            <text className="wrText wrText--outer">
              <textPath href="#wrPathA" startOffset="0">
                DOCUMENTS · DATA · MEDIA · EVIDENCE · PROVENANCE · CONTEXT · DOCUMENTS · DATA · MEDIA · EVIDENCE · PROVENANCE · CONTEXT · 
              </textPath>
            </text>
          </g>

          <g className="wrSpin wrSpin--b">
            <text className="wrText wrText--mid">
              <textPath href="#wrPathB" startOffset="0">
                REPRESENTATION · EVIDENCE · PROVENANCE · REPRESENTATION · EVIDENCE · PROVENANCE · REPRESENTATION ·
              </textPath>
            </text>
          </g>

          <g className="wrSpin wrSpin--c">
            <text className="wrText wrText--inner">
              <textPath href="#wrPathC" startOffset="0">
                SAME MAP · SAME EVIDENCE · SAME MAP · SAME EVIDENCE · ONE MAP
              </textPath>
            </text>
          </g>

          <g className="wrMatrix">
            <MatrixDots />
            <circle className="wrCore" cx="240" cy="240" r="4.6" />
          </g>
        </svg>
        <span className="wrAxis wrAxis--x" />
        <span className="wrAxis wrAxis--y" />
      </div>

      <div className="wrCopy">
        <p className="kEyebrow">One shared map</p>
        <p className="wrLead">
          Every record keeps its place and its source, so people and AI work from the same map.
        </p>
        <p className="wrMit">{MIT_LINE}</p>
      </div>
    </div>
  );
}
