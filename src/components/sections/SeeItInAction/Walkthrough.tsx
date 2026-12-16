"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { bp, useMediaQuery, useReducedMotion } from "@/lib/motion";
import { ASSETS } from "@/lib/paths";
import { SCREEN_H, SCREEN_W, STEP_MS, stepGeometry, steps } from "./steps";
import styles from "./SeeItInAction.module.css";

const ZOOM_MS = 1200;
/** The ring fades in once the zoom has settled. */
const RING_FADE_MS = 300;
const EASE_IN_OUT = "cubic-bezier(0.42, 0, 0.58, 1)";
const widths = [1200, 2400] as const;
// The screen zooms up to 1.6x, so ask for the larger file a little earlier than its box needs.
const SIZES = "(min-width: 1200px) calc(min(100vw - 160px, 1800px) * 1.6), (min-width: 768px) calc((100vw - 80px) * 1.6), calc(100vw - 40px)";
const geo = steps.map(stepGeometry);

const srcSet = (n: string, ext: "avif" | "webp") =>
  widths.map((w) => `${ASSETS}/see-it-in-action/walkthrough-${n}-${w}.${ext} ${w}w`).join(", ");

function PauseIcon({ paused }: { paused: boolean }) {
  return paused ? (
    <svg viewBox="0 0 12 12" aria-hidden="true" className={styles.icon}>
      <path d="M3 1.5v9l7.5-4.5z" fill="currentColor" />
    </svg>
  ) : (
    <svg viewBox="0 0 12 12" aria-hidden="true" className={styles.icon}>
      <rect x="2" y="1.5" width="2.75" height="9" fill="currentColor" />
      <rect x="7.25" y="1.5" width="2.75" height="9" fill="currentColor" />
    </svg>
  );
}

/**
 * Product walkthrough: a browser frame whose screen zooms onto one focus area per step,
 * six tabs whose top bar times the step, a Pause/Play control.
 * Timing uses the Web Animations API so the zoom, the ring and the bar pause together.
 */
export function Walkthrough() {
  const reduced = useReducedMotion();
  const isTablet = useMediaQuery(bp.tablet);
  const zoomEnabled = isTablet && !reduced;

  const [active, setActive] = useState(0);
  /** Bumped to restart the current step (tab click, Play). */
  const [cycle, setCycle] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  /** Screens are only requested once they are about to be shown (all lazy: the section is below the fold). */
  const [loaded, setLoaded] = useState<boolean[]>(() => steps.map((_, i) => i === 0));

  const running = !paused && inView && !reduced;
  const runningRef = useRef(running);
  const pausedRef = useRef(paused);

  const rootRef = useRef<HTMLDivElement>(null);
  const tablistRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const shotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ringRefs = useRef<(HTMLDivElement | null)[]>([]);
  const fillRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const anims = useRef<Animation[]>([]);

  // Pause while the section is off screen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Load the active screen and the next one, once the section is close.
  useEffect(() => {
    if (!inView) return;
    setLoaded((prev) => {
      const next = (active + 1) % steps.length;
      if (prev[active] && prev[next]) return prev;
      return prev.map((v, i) => v || i === active || i === next);
    });
  }, [active, inView]);

  // Build the animations for the active step.
  useEffect(() => {
    const shot = shotRefs.current[active];
    const ring = ringRefs.current[active];
    const fill = fillRefs.current[active];
    const g = geo[active];
    const list: Animation[] = [];

    if (zoomEnabled && shot && ring) {
      const to = `translate(${g.tx}, ${g.ty}) scale(${g.k})`;
      list.push(
        shot.animate([{ transform: "translate(0, 0) scale(1)" }, { transform: to }], {
          duration: ZOOM_MS,
          easing: EASE_IN_OUT,
          fill: "forwards",
        }),
        ring.animate([{ opacity: 0 }, { opacity: 1 }], {
          delay: ZOOM_MS,
          duration: RING_FADE_MS,
          easing: "ease-out",
          fill: "both",
        }),
      );
    }
    if (!reduced && fill) {
      const bar = fill.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
        duration: STEP_MS,
        easing: "linear",
        fill: "forwards",
      });
      bar.onfinish = () => setActive((a) => (a + 1) % steps.length);
      list.push(bar);
    }

    if (!runningRef.current) {
      for (const a of list) {
        a.pause();
        // Paused by the user: show the step framed, with its timer at the start.
        if (pausedRef.current && a !== list[list.length - 1]) a.currentTime = ZOOM_MS + RING_FADE_MS;
      }
    }
    anims.current = list;

    return () => {
      for (const a of list) {
        a.onfinish = null;
        // Keep the outgoing screen where it was while it cross-fades out.
        if (a.effect && (a.effect as KeyframeEffect).target !== fill) {
          try {
            a.commitStyles();
          } catch {
            /* element no longer rendered */
          }
        }
        a.cancel();
      }
      if (fill) fill.style.transform = "";
      anims.current = [];
    };
  }, [active, cycle, zoomEnabled, reduced]);

  // Clear inline zoom left by commitStyles when zoom is switched off (mobile, reduced motion).
  useEffect(() => {
    if (zoomEnabled) return;
    shotRefs.current.forEach((el) => el && (el.style.transform = ""));
    ringRefs.current.forEach((el) => el && (el.style.opacity = ""));
  }, [zoomEnabled]);

  // Pause / resume every running animation together.
  useEffect(() => {
    runningRef.current = running;
    pausedRef.current = paused;
    for (const a of anims.current) {
      if (running) a.play();
      else a.pause();
    }
  }, [running, paused]);

  // Keep the active tab in view in the mobile scroller (scrolls the strip, never the page).
  useEffect(() => {
    const list = tablistRef.current;
    const tab = tabRefs.current[active];
    if (!list || !tab || list.scrollWidth <= list.clientWidth || !inView) return;
    const left = tab.offsetLeft - list.offsetLeft;
    const right = left + tab.offsetWidth;
    if (left < list.scrollLeft || right > list.scrollLeft + list.clientWidth) {
      list.scrollTo({ left, behavior: reduced ? "auto" : "smooth" });
    }
  }, [active, inView, reduced]);

  const select = useCallback((i: number) => {
    setActive(i);
    setCycle((c) => c + 1);
  }, []);

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const last = steps.length - 1;
    const to =
      e.key === "ArrowRight" ? (i === last ? 0 : i + 1)
      : e.key === "ArrowLeft" ? (i === 0 ? last : i - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : -1;
    if (to < 0) return;
    e.preventDefault();
    select(to);
    tabRefs.current[to]?.focus();
  };

  const togglePause = () => {
    if (paused) {
      setPaused(false);
      setCycle((c) => c + 1); // Play restarts the current step
    } else {
      setPaused(true);
    }
  };

  const pauseButton = (extra: string) =>
    reduced ? null : (
      <button type="button" className={`${styles.pause} ${extra}`} onClick={togglePause}>
        <PauseIcon paused={paused} />
        <span>{paused ? "Play" : "Pause"}</span>
        <span className="sr-only"> walkthrough</span>
      </button>
    );

  return (
    <div ref={rootRef} className={styles.walkthrough} data-reduced={reduced || undefined}>
      <div className={styles.frame}>
        <div className={styles.chrome}>
          <span className={styles.dots} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className={styles.url} aria-hidden="true">
            app.xpansly.ai
          </span>
          {pauseButton(styles.pauseChrome)}
        </div>
        <div
          className={styles.screen}
          role="tabpanel"
          id="walkthrough-panel"
          aria-labelledby={`walkthrough-tab-${steps[active].n}`}
          tabIndex={0}
        >
          {steps.map((s, i) => {
            const g = geo[i];
            return (
              <div
                key={s.n}
                className={styles.layer}
                data-active={active === i || undefined}
                aria-hidden={active === i ? undefined : true}
              >
                <div
                  className={styles.shot}
                  ref={(el) => {
                    shotRefs.current[i] = el;
                  }}
                >
                  {loaded[i] && (
                    <picture>
                      <source type="image/avif" srcSet={srcSet(s.n, "avif")} sizes={SIZES} />
                      <source type="image/webp" srcSet={srcSet(s.n, "webp")} sizes={SIZES} />
                      <img
                        src={`${ASSETS}/see-it-in-action/walkthrough-${s.n}-1200.webp`}
                        alt={s.alt}
                        width={SCREEN_W}
                        height={SCREEN_H}
                        loading="lazy"
                        decoding="async"
                        className={styles.img}
                      />
                    </picture>
                  )}
                </div>
                <div
                  className={styles.ring}
                  aria-hidden="true"
                  ref={(el) => {
                    ringRefs.current[i] = el;
                  }}
                  style={
                    {
                      "--ring-w": g.ringW,
                      "--ring-h": g.ringH,
                      "--ring-l": g.staticL,
                      "--ring-t": g.staticT,
                      "--ring-sw": g.staticW,
                      "--ring-sh": g.staticH,
                    } as CSSProperties
                  }
                />
              </div>
            );
          })}
        </div>
      </div>

      <div ref={tablistRef} className={styles.tabs} role="tablist" aria-label="Walkthrough steps">
        {steps.map((s, i) => {
          const selected = active === i;
          return (
            <button
              key={s.n}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`walkthrough-tab-${s.n}`}
              aria-selected={selected}
              aria-controls="walkthrough-panel"
              tabIndex={selected ? 0 : -1}
              className={styles.tab}
              data-active={selected || undefined}
              onClick={() => select(i)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              <span className={styles.bar} aria-hidden="true">
                <span
                  className={styles.fill}
                  ref={(el) => {
                    fillRefs.current[i] = el;
                  }}
                />
              </span>
              <span className={`t-label-xs ${styles.num}`}>{s.n}</span>
              <span className={styles.title}>{s.title}</span>
              <span className={styles.body}>{s.body}</span>
            </button>
          );
        })}
      </div>

      {pauseButton(styles.pauseBelow)}
    </div>
  );
}
