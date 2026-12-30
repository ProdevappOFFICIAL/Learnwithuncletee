import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { HomePage } from '@/pages/HomePage';
import { AboutPage } from '@/pages/AboutPage';
import { AcademicsPage } from '@/pages/AcademicsPage';
import { AdmissionsPage } from '@/pages/AdmissionsPage';
import { StudentLifePage } from '@/pages/StudentLifePage';
import { ServicesPage } from '@/pages/ServicesPage';
import { GalleryPage } from '@/pages/GalleryPage';
import { ContactPage } from '@/pages/ContactPage';
import { NewsPage } from '@/pages/NewsPage';
import { NewsDetailPage } from '@/pages/NewsDetailPage';
import { FormPage } from '@/pages/FormPage';
import { UncleTeepediaPage } from '@/pages/UncleTeepediaPage';
import { AssistancePage } from '@/pages/AssistancePage';
import { ElearningApp } from '@/elearning/ElearningApp';

/**
 * A public page linked to a private route (`/login`, `/dashboard`, ...).
 * React Router can't render the app shell, so hand the URL back to Vike with a
 * full document load: the server then serves the correct Vike page.
 */
const AppRouteBridge = () => {
  const location = useLocation();

  useEffect(() => {
    window.location.assign(`${location.pathname}${location.search}${location.hash}`);
  }, [location]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream text-sm font-semibold text-muted">
      Loading portal…
    </div>
  );
};

/** Routes rendered by Vike for the public, indexable part of the site. */
export const PublicRoutes = () => (
  <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="/academics" element={<AcademicsPage />} />
    <Route path="/admissions" element={<AdmissionsPage />} />
    <Route path="/student-life" element={<StudentLifePage />} />
    <Route path="/services" element={<ServicesPage />} />
    <Route path="/gallery" element={<GalleryPage />} />
    <Route path="/contact" element={<ContactPage />} />
    <Route path="/assistance" element={<AssistancePage />} />
    <Route path="/news" element={<NewsPage />} />
    <Route path="/news/:slug" element={<NewsDetailPage />} />
    <Route path="/form/:id" element={<FormPage />} />
    <Route path="/uncle-teepedia" element={<UncleTeepediaPage />} />
    <Route path="/elearning/*" element={<ElearningApp />} />
    <Route path="*" element={<AppRouteBridge />} />
  </Routes>
);
