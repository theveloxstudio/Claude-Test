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
      <div className={styles.control}>
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          className={`${colorShift} h-hit rounded-control px-3 text-data text-ink-tertiary hover:text-ink active:text-ink-secondary`}
        >
          {paused ? "Play motion" : "Pause motion"}
        </button>
      </div>
      <div className={styles.stage}>{children}</div>
    </div>
  );
}
