import { Hero } from "@/app/components/Hero";
import { About } from "@/app/components/About";
import { Engineering } from "@/app/components/Engineering";
import { Footer } from "@/app/components/Footer";
import { PostFooter } from "@/app/components/PostFooter";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero />
      <About />
      <Engineering />
      <Footer />
      <PostFooter />
    </main>
  );
}
