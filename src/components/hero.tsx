import { colorShift, hitArea } from "./control-styles";
import styles from "./hero.module.css";
import { TraceInspector } from "./trace-inspector";
import { TraceMotion } from "./trace-motion";

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className={`${styles.hero} px-gutter pt-page-top pb-section`}
    >
      <div className="relative mx-auto flex max-w-page flex-col">
        <div aria-hidden="true" className={styles.grid} />

        <div className="flex flex-col gap-action-top">
          <div className="flex flex-col gap-head-gap">
            <h1
              id="hero-title"
              className={`${styles.title} max-w-head text-balance text-display`}
            >
              Account for every millisecond of a request.
            </h1>
            <p className="max-w-lede text-balance text-body text-ink-secondary">
              Packetline splits each trace along its critical path, so service
              times add up to the request total and the failing span stands out.
            </p>
          </div>
          <a
            href="#product"
            className={`${hitArea} ${colorShift} flex h-control w-full max-w-100 items-center justify-center whitespace-nowrap rounded-control bg-action px-3 text-ui text-action-label hover:bg-action-hover active:bg-ink-secondary tablet:max-w-50`}
          >
            Explore the platform
          </a>
        </div>

        <TraceMotion>
          <TraceInspector />
        </TraceMotion>
      </div>
    </section>
  );
}
