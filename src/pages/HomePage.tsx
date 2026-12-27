import { Layout } from '@/components/layout/Layout';
import { Hero } from '@/components/home/Hero';
import { AskBar } from '@/components/home/AskBar';
import {
  FacilitiesSection,
  GalleryPreviewSection,
  NewsSection,
  ProgrammesSection,
  ServicesSection,
  StatsStrip,
  StudentLifeSection,
  StudentUnionSection,
  TestimonialsSection,
  WelcomeSection,
  WhyChooseUsSection,
} from '@/components/home/HomeSections';

export const HomePage = () => (
  <Layout>
    <Hero />
    <StatsStrip />
    <WelcomeSection />
    <ProgrammesSection />
    <WhyChooseUsSection />
    <ServicesSection />
    <FacilitiesSection />
    <StudentLifeSection />
    <StudentUnionSection />
    <NewsSection />
    <GalleryPreviewSection />
    <TestimonialsSection />
    <AskBar />
  </Layout>
);
