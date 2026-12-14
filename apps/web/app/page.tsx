import { Header } from "@/modules/header/Header";
import { HeroSection } from "@/modules/hero/HeroSection";

export default function Home() {
  return (
    <div className="bg-background flex min-h-full flex-1 flex-col">
      <Header />
      <HeroSection />
    </div>
  );
}
