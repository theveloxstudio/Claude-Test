"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { colorShift } from "./control-styles";

const navLink = `${colorShift} flex h-hit items-center text-ui`;

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

export function SiteNav() {
  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    () => window.scrollY > 0,
    () => false,
  );
  const surface = scrolled ? "border-edge-faint bg-ground/85 backdrop-blur-nav" : "border-transparent";

  return (
    <header
      className={`sticky top-0 z-10 border-b px-gutter transition-colors duration-(--duration-focus) motion-reduce:transition-none ${surface}`}
    >
      <nav aria-label="Main" className="mx-auto flex h-nav max-w-page items-center gap-8">
        {/* The router keeps the scroll position on a link to the current page. */}
        <Link
          href="/"
          onClick={() => window.scrollTo({ top: 0 })}
          className={`${navLink} gap-2 text-ink hover:text-ink-secondary active:text-ink-tertiary`}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
            <path d="M0 2h11v3H0zM4 7.5h14v3H4zM9 13h9v3H9z" />
          </svg>
          Packetline
        </Link>
        <a href="#product" className={`${navLink} text-ink-secondary hover:text-ink active:text-ink-tertiary`}>
          Product
        </a>
      </nav>
    </header>
  );
}
