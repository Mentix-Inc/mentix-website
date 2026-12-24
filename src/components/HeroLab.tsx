import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { heroScenes, spaceForScene } from '../data/demos';
import PointMapCanvas from '../mantis/visuals/PointMapCanvas';

type Phase = 'think' | 'answer' | 'hold';

const MIT_LINE =
  'Mantis is our licensed technology, developed at the Kellis Lab at MIT CSAIL. Mentix Inc. is an independent company.';

function clusterColor(spaceName: string, cite: string): string {
  const scene = heroScenes.find((s) => s.spaceName === spaceName);
  const space = scene ? spaceForScene(scene) : null;
  if (!space) return '#8fb0ff';
  const idx = space.preview.labels.findIndex((l) => l.label === cite);
  if (idx < 0) return '#8fb0ff';
  const cluster = (() => {
    const lb = space.preview.labels[idx];
    let best = 0;
    let bestD = Infinity;
    for (const pt of space.preview.points) {
      const dx = pt[0] - lb.x;
      const dy = pt[1] - lb.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = pt[2];
      }
    }
    return best;
  })();
  return space.preview.palette[cluster % space.preview.palette.length];
}

/**
 * The opening of mentix.ai: copy and actions render immediately, beside a
 * live public Space that answers a scripted Composer question. Nothing here
 * gates the page behind an intro animation.
 */
export default function HeroLab() {
  const [scene, setScene] = useState(0);
  const [phase, setPhase] = useState<Phase>('think');
  const [typed, setTyped] = useState(0);
  const [hover, setHover] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hoverCluster, setHoverCluster] = useState<number | null>(null);

  const current = heroScenes[scene];
  const space = useMemo(() => spaceForScene(current), [current]);
  const answer = current.answer;
  const isTyping = phase === 'answer' && typed < answer.length;

  useEffect(() => {
    setTyped(0);
    setPhase('think');
    const t = window.setTimeout(() => setPhase('answer'), 850);
    return () => window.clearTimeout(t);
  }, [scene]);

  useEffect(() => {
    if (phase !== 'answer') return;
    const id = window.setInterval(() => setTyped((n) => Math.min(answer.length, n + 2)), 18);
    return () => window.clearInterval(id);
  }, [phase, answer]);

  useEffect(() => {
    if (phase === 'answer' && typed >= answer.length) setPhase('hold');
  }, [phase, typed, answer.length]);

  useEffect(() => {
    if (phase !== 'hold' || hover || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setTimeout(() => setScene((s) => (s + 1) % heroScenes.length), 4600);
    return () => window.clearTimeout(t);
  }, [phase, hover, paused, scene]);

  const focus = phase === 'think' ? null : current.focus;
  const stateLabel =
    phase === 'think'
      ? 'Reading the map…'
      : phase === 'answer'
        ? 'Writing with evidence…'
        : `${current.cites.length} cluster${current.cites.length === 1 ? '' : 's'} cited`;

  return (
    <section className="hl" id="top" aria-labelledby="opening-title">
      <div className="hlBg" aria-hidden="true">
        <span className="hlGlow hlGlow--a" />
        <span className="hlGlow hlGlow--b" />
        <span className="hlGrid" />
      </div>

      <div className="wrap hlGridWrap">
        <div className="hlCopy">
          <p className="hlEyebrow">Representation intelligence · Mentix Inc.</p>
          <h1 id="opening-title" className="hlTitle">
            Mentix turns your documents, data, and media into shared maps your teams and AI can act on together.
          </h1>
          <p className="hlLede">
            Our clients use Mantis to find the evidence behind an answer, compare options across separate
            systems, and run one private map inside their own cloud. Every result stays linked to the
            record it came from.
          </p>
          <div className="hlCtas">
            <a className="mxBtn mxBtn--lime" href="#demos">
              Explore the live demos <span aria-hidden="true">›</span>
            </a>
            <a className="mxBtn mxBtn--glass" href="#contact">
              Book a working session <span aria-hidden="true">↗</span>
            </a>
          </div>
          <dl className="hlProof">
            <div>
              <dt>2–3 weeks</dt>
              <dd>to your first live Space in a mapping sprint</dd>
            </div>
            <div>
              <dt>7 Spaces</dt>
              <dd>public live previews you can open from this page</dd>
            </div>
            <div>
              <dt>MIT CSAIL</dt>
              <dd>licensed technology from the Kellis Lab, built by Mentix</dd>
            </div>
          </dl>
          <p className="hlMit">{MIT_LINE}</p>
        </div>

        <div
          className="hlStage"
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => {
            setHover(false);
            setHoverCluster(null);
          }}
        >
          <span className="hlOrbit hlOrbit--a" aria-hidden="true">
            <i />
            <i />
          </span>
          <span className="hlOrbit hlOrbit--b" aria-hidden="true">
            <i />
            <i />
          </span>

          <div className="hlStageHead">
            <div className="hlStageCrumb">
              <img src="/brand/mantis-mark.png" alt="" width={22} height={22} />
              <span>Mantis</span>
              <b>/</b>
              <strong>{space.name}</strong>
            </div>
            <div className="hlHeadRight">
              <span className="hlLive">
                <i aria-hidden="true" />
                Live public preview
              </span>
              <button
                type="button"
                className="hlPause"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume the hero demo' : 'Pause the hero demo'}
              >
                {paused ? (
                  <span className="hlPlay" aria-hidden="true" />
                ) : (
                  <span className="hlPauseIcon" aria-hidden="true">
                    <i />
                    <i />
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="hlTabs" role="tablist" aria-label="Live demo Spaces">
            {heroScenes.map((s, i) => (
              <button
                key={s.tab}
                type="button"
                role="tab"
                aria-selected={i === scene}
                className={`hlTab${i === scene ? ' is-on' : ''}`}
                onClick={() => setScene(i)}
              >
                {s.tab}
              </button>
            ))}
          </div>

          <div className="hlCanvasWrap">
            <PointMapCanvas
              space={space}
              focus={focus}
              mode="dark"
              className="hlCanvas"
              label={`Live map of ${space.name}`}
              onHoverCluster={setHoverCluster}
            />
            <span className="hlMapChip">
              {space.points.toLocaleString('en-US')} records · {space.preview.labels.length} named clusters
              {hoverCluster !== null && space.preview.labels[hoverCluster]
                ? ` · ${space.preview.labels[hoverCluster].label}`
                : ''}
            </span>
          </div>

          <div className="hlAsk" aria-live="polite">
            <div className="hlAskHead">
              <span className="hlAskWho">
                <i aria-hidden="true" />
                Composer
              </span>
              <span className={`hlAskState${phase === 'hold' ? ' is-done' : ''}`}>
                {isTyping && <i className="hlDots" aria-hidden="true" />}
                {stateLabel}
              </span>
            </div>
            <p className="hlAskQ">{current.q}</p>
            {phase !== 'think' && (
              <p className="hlAskA">
                {answer.slice(0, typed)}
                {isTyping && <span className="hlCaret" aria-hidden="true" />}
              </p>
            )}
            <div className="hlCites">
              {current.cites.map((c) => (
                <span
                  key={c}
                  className="hlCite"
                  style={{ '--c': clusterColor(current.spaceName, c) } as CSSProperties}
                >
                  <i aria-hidden="true" />
                  {c}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="wrap hlBottom">
        <a className="hlScroll" href="#demos">
          <span>See how teams use it</span>
          <i aria-hidden="true">↓</i>
        </a>
        <span className="hlBottomNote">Real public Spaces · scripted demo questions</span>
      </div>
    </section>
  );
}
