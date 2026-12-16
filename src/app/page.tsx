import { Nav } from "@/components/sections/Nav/Nav";
import { Hero } from "@/components/sections/Hero/Hero";
import { Problem } from "@/components/sections/Problem/Problem";
import { HowItWorks } from "@/components/sections/HowItWorks/HowItWorks";
import { SeeItInAction } from "@/components/sections/SeeItInAction/SeeItInAction";
import { MeetMira } from "@/components/sections/MeetMira/MeetMira";
import { Outcome } from "@/components/sections/Outcome/Outcome";
import { WhoItsFor } from "@/components/sections/WhoItsFor/WhoItsFor";
import { DitherBackdrop } from "@/components/ui/DitherField/DitherField";
import { CtaSection, SiteFooter } from "@/components/sections/CtaFooter/CtaFooter";

export default function Home() {
  return (
    <>
      <Nav />
      <main id="main" tabIndex={-1}>
        <Hero />
        <DitherBackdrop>
          <Problem />
          <HowItWorks />
          <SeeItInAction />
          <MeetMira />
          <Outcome />
          <WhoItsFor />
        </DitherBackdrop>
        <CtaSection />
      </main>
      <SiteFooter />
    </>
  );
}
