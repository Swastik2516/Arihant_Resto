import HomeNav from '@/components/HomeNav';
import HeroSection from '@/components/HeroSection';
import AboutSection from '@/components/AboutSection';
import ContactSection from '@/components/ContactSection';
import HomeFooter from '@/components/HomeFooter';

export default function HomePage() {
  return (
    <>
      <HomeNav />
      <main>
        <HeroSection />
        <AboutSection />
        <ContactSection />
      </main>
      <HomeFooter />
    </>
  );
}
