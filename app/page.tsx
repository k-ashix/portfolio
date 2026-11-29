import { Hero } from "@/app/components/Hero";
import { About } from "@/app/components/About";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero />
      <About />
    </main>
  );
}
