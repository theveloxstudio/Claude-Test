"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { colorShift } from "./control-styles";
import styles from "./trace-motion.module.css";

/** Runs the object's entrance and product motion, and gives the reader a way to stop it. */
export function TraceMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [offscreen, setOffscreen] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry?.isIntersecting));
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={root} data-paused={paused || offscreen} className={styles.motion}>
      <div className={styles.axis}>
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? "Play motion" : "Pause motion"}
          title={paused ? "Play motion" : "Pause motion"}
          className={`${styles.toggle} group grid size-hit place-items-center text-ink-tertiary focus-visible:outline-0`}
        >
          <span
            className={`${colorShift} grid size-7 place-items-center rounded-control border border-edge bg-panel group-hover:border-edge-control group-hover:text-ink group-active:bg-well group-focus-visible:outline-2 group-focus-visible:outline-offset-3 group-focus-visible:outline-accent`}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
              <path d={paused ? "M2 1l7 4-7 4z" : "M2 1h2v8H2zM6 1h2v8H6z"} />
            </svg>
          </span>
        </button>
      </div>
      <div className={styles.stage}>{children}</div>
    </div>
  );
}
