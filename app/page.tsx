import { Hero } from "@/app/components/Hero";
import { About } from "@/app/components/About";
import { Engineering } from "@/app/components/Engineering";
import { SphereShowcase } from "@/app/components/SphereShowcase";
import { Footer } from "@/app/components/Footer";
import { PostFooter } from "@/app/components/PostFooter";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero />
      <About />
      <Engineering />
      <SphereShowcase />
      <Footer />
      <PostFooter />
    </main>
  );
}
