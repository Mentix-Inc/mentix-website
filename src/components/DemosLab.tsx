import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { demoVerticals, spaceForVertical, type DemoQuery } from '../data/demos';
import { mantisSpaceUrl } from '../data/showcase';
import type { PreviewLabel, PreviewPoint } from '../data/types';
import PointMapCanvas from '../mantis/visuals/PointMapCanvas';

type Phase = 'idle' | 'thinking' | 'answering' | 'done';

const EMAIL = 'manoli@mentix.ai';

function clusterOfLabel(points: PreviewPoint[], lb: PreviewLabel): number {
  let best = 0;
  let bestD = Infinity;
  for (const pt of points) {
    const dx = pt[0] - lb.x;
    const dy = pt[1] - lb.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = pt[2];
    }
  }
  return best;
}

/**
 * The B2B demo workbench: choose a team, open the real public Mantis Space
 * that matches it, ask a scripted Composer question, and inspect the clusters
 * and records the answer cites.
 */
export default function DemosLab() {
  const [vi, setVi] = useState(0);
  const [qi, setQi] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [typed, setTyped] = useState(0);
  const [manualCluster, setManualCluster] = useState<number | null>(null);
  const [hoverCluster, setHoverCluster] = useState<number | null>(null);

  const vertical = demoVerticals[vi];
  const space = useMemo(() => spaceForVertical(vertical), [vertical]);
  const labelClusters = useMemo(
    () => space.preview.labels.map((lb) => clusterOfLabel(space.preview.points, lb)),
    [space],
  );

  const query: DemoQuery | null = qi !== null ? (vertical.queries[qi] ?? null) : null;
  const focus = manualCluster !== null ? [manualCluster] : query ? query.focus : null;
  const focusClusters = useMemo(
    () => new Set((focus ?? []).map((idx) => labelClusters[idx]).filter((c) => c !== undefined)),
    [focus, labelClusters],
  );
  const answer = query?.answer ?? '';
  const isTyping = phase === 'answering' && typed < answer.length;

  const labelColor = (labelIndex: number) => {
    const cluster = labelClusters[labelIndex] ?? 0;
    return space.preview.palette[cluster % space.preview.palette.length];
  };

  const colorForCite = (cite: string) => {
    const idx = space.preview.labels.findIndex((l) => l.label === cite);
    return idx >= 0 ? labelColor(idx) : space.preview.palette[0];
  };

  useEffect(() => {
    setQi(null);
    setManualCluster(null);
    setPhase('idle');
    setTyped(0);
    setHoverCluster(null);
  }, [vi]);

  useEffect(() => {
    if (qi === null) return;
    setTyped(0);
    setPhase('thinking');
    const t = window.setTimeout(() => setPhase('answering'), 760);
    return () => window.clearTimeout(t);
  }, [qi, vi, tick]);

  useEffect(() => {
    if (phase !== 'answering' || qi === null) return;
    const len = vertical.queries[qi].answer.length;
    const id = window.setInterval(() => setTyped((n) => Math.min(len, n + 2)), 16);
    return () => window.clearInterval(id);
  }, [phase, qi, vi, vertical]);

  useEffect(() => {
    if (phase === 'answering' && qi !== null && typed >= answer.length) setPhase('done');
  }, [phase, qi, typed, answer.length]);

  const ask = (idx: number) => {
    if (qi === idx) {
      setTick((t) => t + 1);
    } else {
      setQi(idx);
    }
    setManualCluster(null);
  };

  const showAll = () => {
    setQi(null);
    setPhase('idle');
    setTyped(0);
    setManualCluster(null);
  };

  const pickCluster = (labelIndex: number) => {
    if (manualCluster === labelIndex) {
      setManualCluster(null);
    } else {
      setManualCluster(labelIndex);
    }
  };

  const mailto = `mailto:${EMAIL}?subject=${encodeURIComponent(`${vertical.subject}: working session`)}&body=${encodeURIComponent(
    `Hello Mentix team,\n\nWe would like to see Mantis work on our material in a working session.\n\nTeam: ${vertical.team}\nUse case: ${vertical.title}\n\nThank you.`,
  )}`;

  const stateLabel =
    phase === 'thinking'
      ? 'Reading the map…'
      : phase === 'answering'
        ? 'Writing with evidence…'
        : phase === 'done'
          ? `${query?.cites.length ?? 0} cluster${(query?.cites.length ?? 0) === 1 ? '' : 's'} cited`
          : manualCluster !== null
            ? 'Cluster selected'
            : 'Ready';

  return (
    <div className="dl">
      <div className="dlRail" role="tablist" aria-label="Solutions by team" aria-orientation="vertical">
        <span className="dlRailLabel">Choose your team</span>
        <div className="dlTabs">
          {demoVerticals.map((v, i) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={i === vi}
              className={`dlTab${i === vi ? ' is-on' : ''}`}
              onClick={() => setVi(i)}
            >
              <span className="dlTabNum">{v.num}</span>
              <span className="dlTabName">{v.tab}</span>
              <span className="dlTabArrow" aria-hidden="true">
                ›
              </span>
            </button>
          ))}
        </div>

        <div className="dlCopy" key={vertical.id}>
          <p className="dlTeam">{vertical.team}</p>
          <h3 className="dlTitle">{vertical.title}</h3>
          <p className="dlLede">{vertical.lede}</p>
          <ul className="dlOutcomes">
            {vertical.outcomes.map((o) => (
              <li key={o}>
                <i aria-hidden="true" />
                {o}
              </li>
            ))}
          </ul>
          <a className="pillBtn dlCta" href={mailto}>
            Discuss this use case <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      <div className="dlWork">
        <div className="dlWin">
          <div className="dlBar">
            <div className="dlBarLeft">
              <img src="/brand/mantis-mark.png" alt="" width={22} height={22} />
              <span className="dlCrumb">Spaces</span>
              <b>/</b>
              <strong>{space.name}</strong>
            </div>
            <div className="dlBarRight">
              <span className="dlPill">{space.points.toLocaleString('en-US')} records</span>
              <span className="dlPill dlPill--tag">Public preview · scripted demo</span>
            </div>
          </div>

          <div className="dlAskRow">
            <span className="dlAskLabel">
              <i aria-hidden="true" />
              Ask Composer
            </span>
            <div className="dlQueries">
              {vertical.queries.map((q, i) => (
                <button
                  key={q.q}
                  type="button"
                  className={`dlQuery${qi === i ? ' is-on' : ''}`}
                  aria-pressed={qi === i}
                  onClick={() => ask(i)}
                >
                  {q.q}
                </button>
              ))}
            </div>
          </div>

          <div className="dlBody">
            <div className="dlMapCol">
              <div className="dlMap">
                <PointMapCanvas
                  space={space}
                  focus={focus}
                  mode="paper"
                  className="dlCanvas"
                  label={`Interactive map of ${space.name}`}
                  onPickCluster={pickCluster}
                  onHoverCluster={setHoverCluster}
                />
                <span className="dlMapTip">
                  {hoverCluster !== null && space.preview.labels[hoverCluster]
                    ? `${space.preview.labels[hoverCluster].label} · click to focus`
                    : 'Move over the map to read it. Click a cluster to focus it.'}
                </span>
                <button type="button" className="dlReset" onClick={showAll}>
                  Show all clusters
                </button>
              </div>

              <div className="dlClusters" role="group" aria-label="Clusters on this map">
                {space.preview.labels.map((lb, i) => {
                  const on = focusClusters.has(labelClusters[i] ?? -1);
                  return (
                    <button
                      key={lb.label}
                      type="button"
                      className={`dlCluster${on ? ' is-on' : ''}`}
                      aria-pressed={manualCluster === i}
                      onClick={() => pickCluster(i)}
                    >
                      <i style={{ background: labelColor(i) }} aria-hidden="true" />
                      <span>{lb.label}</span>
                      <em>{lb.sampled_point_count.toLocaleString('en-US')}</em>
                    </button>
                  );
                })}
              </div>
            </div>

            <aside className="dlSide" aria-live="polite">
              <div className="dlSideHead">
                <span className="dlSideLabel">Composer</span>
                <span className={`dlSideState${phase === 'done' ? ' is-done' : ''}`}>
                  {isTyping && <i className="hlDots" aria-hidden="true" />}
                  {stateLabel}
                </span>
              </div>

              {query ? (
                <>
                  <p className="dlSideQ">{query.q}</p>
                  {phase !== 'thinking' ? (
                    <div className="dlSideA">
                      <p>
                        {answer.slice(0, typed)}
                        {isTyping && <span className="hlCaret" aria-hidden="true" />}
                      </p>
                    </div>
                  ) : (
                    <div className="dlSideThinking" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </div>
                  )}
                  <div className="dlCiteWrap">
                    <span className="dlSideLabel">Evidence</span>
                    <div className="dlCites">
                      {query.cites.map((c) => (
                        <span key={c} className="dlCite" style={{ '--c': colorForCite(c) } as CSSProperties}>
                          <i aria-hidden="true" />
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="dlSideEmpty">
                  <p>
                    Pick a question above, or click a cluster on the map to see what sits inside it. Composer
                    answers from the map and cites the clusters behind the answer.
                  </p>
                  <div className="dlSteps">
                    <span>
                      <b>01</b> Ask
                    </span>
                    <span>
                      <b>02</b> Focus
                    </span>
                    <span>
                      <b>03</b> Cite
                    </span>
                  </div>
                </div>
              )}

              <div className="dlRecord">
                <span className="dlSideLabel">
                  {manualCluster !== null || !query ? 'Selected cluster' : 'Cited clusters'}
                </span>
                <strong>
                  {manualCluster !== null
                    ? space.preview.labels[manualCluster]?.label
                    : query
                      ? `${query.cites.length} cited cluster${query.cites.length > 1 ? 's' : ''}`
                      : 'All clusters'}
                </strong>
                <span className="dlRecordMeta">
                  {manualCluster !== null
                    ? `${(space.preview.labels[manualCluster]?.sampled_point_count ?? 0).toLocaleString('en-US')} sampled points · ${space.points.toLocaleString('en-US')} records in the Space`
                    : `${space.preview.labels.length} named clusters · ${space.preview.points.length.toLocaleString('en-US')} sampled points`}
                </span>
              </div>

              <div className="dlSideFoot">
                <span className="dlSource">
                  <b>Source</b> {space.source}
                </span>
                <a
                  className="dlOpen"
                  href={mantisSpaceUrl(space.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open this Space in Mantis <span aria-hidden="true">↗</span>
                </a>
              </div>
            </aside>
          </div>
        </div>
        <p className="dlNote">
          Every demo runs on a real public Mantis Space preview. The questions and answers are scripted to
          show the workflow your team uses on private data.
        </p>
      </div>
    </div>
  );
}
