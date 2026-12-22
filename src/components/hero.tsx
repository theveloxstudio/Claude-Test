import { colorShift, hitArea } from "./control-styles";
import styles from "./hero.module.css";

const action = `${hitArea} ${colorShift} flex h-control items-center justify-center whitespace-nowrap rounded-control px-3 text-ui`;

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className={`${styles.hero} px-gutter pt-page-top pb-section`}
    >
      <div className="relative mx-auto max-w-page">
        <div aria-hidden="true" className={styles.grid} />

        <h1
          id="hero-title"
          className={`${styles.title} max-w-head text-balance text-display`}
        >
          Account for every millisecond of a request.
        </h1>
        <p className="mt-head-gap max-w-lede text-balance text-body text-ink-secondary">
          Packetline splits each trace along its critical path, so service times
          add up to the request total and the failing span stands out.
        </p>
        <div className={`${styles.actions} mt-action-top grid gap-action-gap tablet:grid-cols-2`}>
          <a
            href="#product"
            className={`${action} bg-action text-action-label hover:bg-action-hover active:bg-ink-secondary`}
          >
            Explore the platform
          </a>
          <a
            href="#documentation"
            className={`${action} border border-edge text-ink hover:bg-well active:bg-panel`}
          >
            Read the documentation
          </a>
        </div>

        {/* Footprint of the trace inspector. */}
        <div
          aria-hidden="true"
          className={`${styles.object} mt-object-top rounded-panel border border-edge bg-panel shadow-panel`}
        />
      </div>
    </section>
  );
}
