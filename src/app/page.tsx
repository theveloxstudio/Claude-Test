import { Hero } from "@/components/hero";
import { SiteNav } from "@/components/site-nav";

export default function Home() {
  return (
    <>
      <SiteNav />
      <main id="product">
        <Hero />
      </main>
    </>
  );
}
