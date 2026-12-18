import { Hero } from "@/app/components/Hero";
import { About } from "@/app/components/About";
import { Engineering } from "@/app/components/Engineering";
import { SphereShowcase } from "@/app/components/SphereShowcase/section";
import { Footer } from "@/app/components/Footer";
import { PostFooter } from "@/app/components/PostFooter";
import { buildStructuredData } from "@/app/lib/site-seo";

export default function Home() {
  const structuredData = buildStructuredData();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <main className="flex flex-1 flex-col">
        <Hero />
        <About />
        <Engineering />
        <SphereShowcase />
      </main>
      <Footer />
      <PostFooter />
    </>
  );
}
