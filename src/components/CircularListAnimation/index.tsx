import React, {useEffect, useId, useMemo, useRef, useState} from 'react';
import clsx from 'clsx';
import styles from './styles.module.css';
import {SCENARIOS, type ScenarioId, type Step} from './scenarios';

interface Props {
  scenario: ScenarioId;
  /** Ganti judul bawaan skenario. */
  title?: string;
}

type Pt = {x: number; y: number};

const W = 470;
const H = 420;
const CX = 235;
const CY = 212;
const R = 128;
const NR = 26;
const PLAY_DELAY = 1900;
const MOVE_MS = 550;

function targetPositions(step: Step): Record<string, Pt> {
  const pos: Record<string, Pt> = {};
  const n = step.ring.length;
  step.ring.forEach((id, i) => {
    if (n === 1) {
      // Lingkaran berisi satu node digambar di tengah.
      pos[id] = {x: CX, y: CY};
      return;
    }
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    pos[id] = {x: CX + R * Math.cos(a), y: CY + R * Math.sin(a)};
  });
  const f = step.floating.length;
  step.floating.forEach((id, i) => {
    pos[id] = {x: CX + (i - (f - 1) / 2) * 70, y: CY};
  });
  return pos;
}

/** Menganimasikan posisi node dari layout lama ke layout baru. */
function useAnimatedPositions(target: Record<string, Pt>, reduceMotion: boolean) {
  const [pos, setPos] = useState(target);
  const posRef = useRef(target);
  const key = JSON.stringify(target);

  useEffect(() => {
    if (reduceMotion) {
      posRef.current = target;
      setPos(target);
      return undefined;
    }
    const from = {...posRef.current};
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / MOVE_MS);
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const next: Record<string, Pt> = {};
      for (const id of Object.keys(target)) {
        const a = from[id] ?? target[id];
        const b = target[id];
        next[id] = {x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e};
      }
      posRef.current = next;
      setPos(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduceMotion]);

  return pos;
}

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduce(mq.matches);
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduce;
}

type EdgeKind = 'next' | 'prev';
interface Edge {
  key: string;
  from: string;
  to: string;
  kind: EdgeKind;
}

function edgesOf(step: Step, doubly: boolean): Edge[] {
  const shown = new Set([...step.ring, ...step.floating]);
  const list: Edge[] = [];
  const add = (map: Record<string, string>, kind: EdgeKind) => {
    for (const from of Object.keys(map)) {
      const to = map[from];
      if (shown.has(from) && shown.has(to)) list.push({key: `${kind}:${from}>${to}`, from, to, kind});
    }
  };
  add(step.next, 'next');
  if (doubly) add(step.prev, 'prev');
  return list;
}

function edgePath(a: Pt, b: Pt, offset: number, selfDir: Pt): string {
  if (a.x === b.x && a.y === b.y) {
    // Self-loop: lengkungan kecil ke arah selfDir.
    const ang = Math.atan2(selfDir.y, selfDir.x);
    const at = (t: number, r: number) => ({x: a.x + r * Math.cos(ang + t), y: a.y + r * Math.sin(ang + t)});
    const s = at(-0.5, NR);
    const e = at(0.5, NR + 3);
    const c1 = at(-0.75, NR + 44);
    const c2 = at(0.75, NR + 44);
    return `M${s.x},${s.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${e.x},${e.y}`;
  }
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy * offset;
  const ny = ux * offset;
  const sx = a.x + ux * NR + nx;
  const sy = a.y + uy * NR + ny;
  const ex = b.x - ux * (NR + 3) + nx;
  const ey = b.y - uy * (NR + 3) + ny;
  return `M${sx},${sy} L${ex},${ey}`;
}

function renderCode(line: string) {
  const idx = line.indexOf('//');
  if (idx === -1) return line || ' ';
  return (
    <>
      {line.slice(0, idx)}
      <span className={styles.comment}>{line.slice(idx)}</span>
    </>
  );
}

export default function CircularListAnimation({scenario, title}: Props): React.ReactElement {
  const sc = SCENARIOS[scenario];
  const doubly = sc.kind === 'doubly';
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reduceMotion = useReducedMotion();
  const codeRef = useRef<HTMLDivElement>(null);

  const total = sc.steps.length;
  const step = sc.steps[index];
  const prevStep = index > 0 ? sc.steps[index - 1] : step;

  const target = useMemo(() => targetPositions(step), [step]);
  const pos = useAnimatedPositions(target, reduceMotion);
  const P = (id: string) => pos[id] ?? target[id];

  // Autoplay
  useEffect(() => {
    if (!playing) return undefined;
    if (index >= total - 1) {
      setPlaying(false);
      return undefined;
    }
    const t = setTimeout(() => setIndex((i) => Math.min(i + 1, total - 1)), PLAY_DELAY);
    return () => clearTimeout(t);
  }, [playing, index, total]);

  // Jaga baris aktif tetap terlihat di panel kode (tanpa menggulir halaman).
  useEffect(() => {
    const box = codeRef.current;
    const el = box?.querySelector<HTMLElement>('[data-active="true"]');
    if (!box || !el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < box.scrollTop + 24 || bottom > box.scrollTop + box.clientHeight - 24) {
      box.scrollTo({top: Math.max(0, top - box.clientHeight / 2), behavior: reduceMotion ? 'auto' : 'smooth'});
    }
  }, [index, reduceMotion]);

  const edges = edgesOf(step, doubly);
  const prevEdgeKeys = new Set(edgesOf(prevStep, doubly).map((e) => e.key));
  const edgeKeys = new Set(edges.map((e) => e.key));

  const ptrEntries = Object.entries(step.ptr).filter(([, v]) => v !== undefined) as [string, string | null][];
  const labelsByNode: Record<string, string[]> = {};
  for (const [name, id] of ptrEntries) {
    if (id) (labelsByNode[id] ??= []).push(name);
  }
  const prevPtr = prevStep.ptr;

  const shownNodes = [...step.ring, ...step.floating];
  const codeLines = sc.code.split('\n');
  const active = new Set(step.line);

  // Node di tengah (belum masuk lingkaran, atau lingkaran berisi satu node):
  // label diletakkan di kiri, self-loop next di atas dan prev di bawah.
  const centered = (id: string) =>
    step.floating.includes(id) || (step.ring.length === 1 && step.ring[0] === id);

  const outward = (id: string): Pt => {
    const p = P(id);
    if (centered(id)) return {x: 0, y: -1};
    const dx = p.x - CX;
    const dy = p.y - CY;
    const l = Math.hypot(dx, dy) || 1;
    return {x: dx / l, y: dy / l};
  };

  const go = (i: number) => {
    setPlaying(false);
    setIndex(Math.max(0, Math.min(total - 1, i)));
  };

  const onPlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (index >= total - 1) setIndex(0);
    setPlaying(true);
  };

  return (
    <figure className={styles.wrap}>
      <figcaption className={styles.header}>
        <span className={styles.title}>{title ?? sc.title}</span>
        <span className={clsx(styles.badge, doubly && styles.badgeDoubly)}>
          {doubly ? 'Doubly Circular' : 'Singly Circular'}
        </span>
      </figcaption>

      <div className={styles.body}>
        <div className={styles.stage}>
          <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-label={step.desc}>
            <defs>
              {(['next', 'prev', 'fresh'] as const).map((k) => (
                <marker
                  key={k}
                  id={`${uid}-${k}`}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse">
                  <path d="M0,1 L9,5 L0,9 z" className={styles[`head_${k}`]} />
                </marker>
              ))}
            </defs>

            {shownNodes.length === 0 && (
              <text x={CX} y={CY} className={styles.emptyText} textAnchor="middle" dominantBaseline="central">
                List kosong (head == NULL)
              </text>
            )}

            {edges.map((e) => {
              const a = P(e.from);
              const b = P(e.to);
              const fresh = index > 0 && !prevEdgeKeys.has(e.key);
              const reverseKey = `${e.kind}:${e.to}>${e.from}`;
              const needsOffset = doubly || edgeKeys.has(reverseKey);
              const selfDir = centered(e.from)
                ? {x: 0, y: e.kind === 'next' ? -1 : 1}
                : outward(e.from);
              return (
                <path
                  key={e.key}
                  d={edgePath(a, b, needsOffset ? 6 : 0, selfDir)}
                  pathLength={1}
                  className={clsx(
                    styles.edge,
                    e.kind === 'prev' ? styles.edgePrev : styles.edgeNext,
                    fresh && styles.edgeFresh,
                    step.removed.includes(e.from) && styles.edgeFaded,
                  )}
                  markerEnd={`url(#${uid}-${fresh ? 'fresh' : e.kind})`}
                />
              );
            })}

            {shownNodes.map((id) => {
              const p = P(id);
              const pointed = (labelsByNode[id] ?? []).some((l) => l !== 'head');
              return (
                <g key={id} transform={`translate(${p.x},${p.y})`} className={styles.nodeG}>
                  <circle
                    r={NR}
                    className={clsx(
                      styles.node,
                      step.visited.includes(id) && styles.nodeVisited,
                      step.floating.includes(id) && styles.nodeNew,
                      pointed && styles.nodeActive,
                      step.removed.includes(id) && styles.nodeRemoved,
                    )}
                  />
                  <text className={styles.nodeText} textAnchor="middle" dominantBaseline="central">
                    {sc.values[id]}
                  </text>
                </g>
              );
            })}

            {shownNodes.map((id) => {
              const names = labelsByNode[id];
              if (!names) return null;
              const p = P(id);
              const floating = centered(id);
              const dir = outward(id);
              return names.map((name, k) => {
                const w = name.length * 8 + 14;
                let x: number;
                let y: number;
                if (floating) {
                  x = p.x - NR - 12 - w / 2;
                  y = p.y + (k - (names.length - 1) / 2) * 22;
                } else {
                  const d = NR + 20 + k * 22;
                  x = p.x + dir.x * (d + Math.abs(dir.x) * (w / 2 - 8));
                  y = p.y + dir.y * d;
                }
                const moved = index > 0 && prevPtr[name] !== step.ptr[name];
                return (
                  <g key={name} transform={`translate(${x},${y})`}>
                    <rect
                      x={-w / 2}
                      y={-10}
                      width={w}
                      height={20}
                      rx={5}
                      className={clsx(styles.ptr, name === 'head' && styles.ptrHead, moved && styles.ptrMoved)}
                    />
                    <text
                      className={clsx(styles.ptrText, name === 'head' && styles.ptrTextHead)}
                      textAnchor="middle"
                      dominantBaseline="central">
                      {name}
                    </text>
                  </g>
                );
              });
            })}
          </svg>

          <div className={styles.legend}>
            <span>
              <i className={clsx(styles.swatch, styles.swatchNext)} /> next
            </span>
            {doubly && (
              <span>
                <i className={clsx(styles.swatch, styles.swatchPrev)} /> prev
              </span>
            )}
            <span>
              <i className={clsx(styles.swatch, styles.swatchFresh)} /> pointer baru diubah
            </span>
          </div>
        </div>

        <div className={styles.side}>
          <div className={styles.code} ref={codeRef}>
            {codeLines.map((l, i) => (
              <div
                key={i}
                data-active={active.has(i + 1)}
                className={clsx(styles.codeLine, active.has(i + 1) && styles.codeLineActive)}>
                <span className={styles.lineNo}>{i + 1}</span>
                <span className={styles.lineText}>{renderCode(l)}</span>
              </div>
            ))}
          </div>

          <div className={styles.vars}>
            {ptrEntries.map(([name, id]) => (
              <span key={name} className={styles.var}>
                <code>{name}</code> →{' '}
                {id === null ? (
                  <b>NULL</b>
                ) : shownNodes.includes(id) ? (
                  <b>{sc.values[id]}</b>
                ) : (
                  <b className={styles.freed}>memori sudah di-free</b>
                )}
              </span>
            ))}
            {Object.entries(step.vars).map(([name, val]) => (
              <span key={name} className={styles.var}>
                <code>{name}</code> = <b>{val}</b>
              </span>
            ))}
            {step.output !== undefined && (
              <span className={styles.var}>
                output: <b className={styles.output}>{step.output}</b>
              </span>
            )}
          </div>
        </div>
      </div>

      <p className={styles.desc} aria-live="polite">
        <span className={styles.stepNo}>
          Langkah {index + 1}/{total}
        </span>
        {step.desc}
      </p>

      <div className={styles.controls}>
        <button type="button" className={styles.btn} onClick={() => go(0)} disabled={index === 0}>
          ⟲ Ulang
        </button>
        <button type="button" className={styles.btn} onClick={() => go(index - 1)} disabled={index === 0}>
          ‹ Sebelumnya
        </button>
        <button type="button" className={clsx(styles.btn, styles.btnPrimary)} onClick={onPlay}>
          {playing ? '❚❚ Jeda' : index >= total - 1 ? '▶ Putar lagi' : '▶ Putar'}
        </button>
        <button
          type="button"
          className={styles.btn}
          onClick={() => go(index + 1)}
          disabled={index >= total - 1}>
          Berikutnya ›
        </button>
        <input
          type="range"
          min={0}
          max={total - 1}
          value={index}
          onChange={(e) => go(Number(e.target.value))}
          className={styles.range}
          aria-label="Pilih langkah"
        />
      </div>
    </figure>
  );
}
