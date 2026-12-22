"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// The site is a single hero, so these are anchors until the pages exist.
const links = [
  { label: "Product", href: "#product" },
  { label: "Documentation", href: "#documentation" },
  { label: "Changelog", href: "#changelog" },
  { label: "Pricing", href: "#pricing" },
];

// Must equal --breakpoint-desktop: media queries cannot read a custom property.
const desktopQuery = "(min-width: 68.8125rem)";

const colorShift =
  "transition-colors duration-(--duration-hover) ease-out motion-reduce:transition-none";
const hitArea =
  "relative after:absolute after:inset-x-0 after:top-1/2 after:h-hit after:-translate-y-1/2";
const button = `${hitArea} ${colorShift} inline-flex h-control-nav items-center whitespace-nowrap rounded-control px-3 text-ui`;
const textLink = `${colorShift} flex h-hit items-center text-ui text-ink-secondary hover:text-ink active:text-ink-tertiary`;

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    () => window.scrollY > 0,
    () => false,
  );
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia(desktopQuery);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    const onWidthChange = () => desktop.matches && setOpen(false);

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    desktop.addEventListener("change", onWidthChange);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      desktop.removeEventListener("change", onWidthChange);
    };
  }, [open]);

  const surface =
    scrolled || open
      ? "border-edge-faint bg-ground/85 backdrop-blur-nav"
      : "border-transparent";

  return (
    <header
      ref={header}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) close();
      }}
      className={`sticky top-0 z-10 border-b px-gutter transition-colors duration-(--duration-focus) motion-reduce:transition-none ${surface}`}
    >
      <nav
        aria-label="Main"
        className="relative mx-auto flex h-nav max-w-page items-center gap-3 tablet:gap-6"
      >
        <Link href="/" className="flex h-hit items-center gap-2 text-ui text-ink">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
            <path d="M0 2h11v3H0zM4 7.5h14v3H4zM9 13h9v3H9z" />
          </svg>
          Packetline
        </Link>

        <ul className="absolute left-1/2 hidden -translate-x-1/2 gap-8 desktop:flex">
          {links.map(({ label, href }) => (
            <li key={href}>
              <a href={href} className={textLink}>
                {label}
              </a>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-3">
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen(!open)}
            className={`${button} text-ink-secondary hover:bg-well hover:text-ink active:bg-panel aria-expanded:bg-well aria-expanded:text-ink desktop:hidden`}
          >
            Menu
          </button>
          <a
            href="#sign-in"
            className={`${button} hidden! text-ink hover:bg-well active:bg-panel tablet:inline-flex!`}
          >
            Sign in
          </a>
          <a
            href="#start"
            className={`${button} bg-action text-action-label hover:bg-action-hover active:bg-ink-secondary`}
          >
            Start building
          </a>
        </div>
      </nav>

      {open && (
        <ul
          id="site-menu"
          className="absolute inset-x-0 top-full border-y border-edge bg-panel px-gutter py-2 shadow-panel desktop:hidden"
        >
          {links.map(({ label, href }) => (
            <li key={href}>
              <a href={href} onClick={close} className={textLink}>
                {label}
              </a>
            </li>
          ))}
          <li className="tablet:hidden">
            <a href="#sign-in" onClick={close} className={textLink}>
              Sign in
            </a>
          </li>
        </ul>
      )}
    </header>
  );
}
