/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AuthProvider } from './components/AuthContext';
import { BookingPage } from './components/BookingPage';
import { BottomSection } from './components/BottomSection';
import { CursorSpotlight } from './components/CursorSpotlight';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroContent } from './components/HeroContent';
import { ImageMarquee } from './components/ImageMarquee';
import { Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SignUpModal } from './components/SignUpModal';
import { ThemeProvider } from './components/ThemeContext';

type AppPage = 'home' | 'booking';

function getPageFromLocation(): AppPage {
  if (typeof window === 'undefined') return 'home';
  return window.location.hash === '#/rendez-vous' ? 'booking' : 'home';
}

export default function App() {
  const [page, setPage] = useState<AppPage>(getPageFromLocation);

  useEffect(() => {
    const handleHashChange = () => {
      setPage(getPageFromLocation());
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateToBooking = useCallback(() => {
    if (window.location.hash !== '#/rendez-vous') {
      window.location.hash = '#/rendez-vous';
    }
    setPage('booking');
  }, []);

  const navigateToHome = useCallback(() => {
    if (window.location.hash && window.location.hash !== '#/') {
      window.location.hash = '#/';
    }
    setPage('home');
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <div className="relative min-h-screen bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 overflow-hidden transition-colors duration-300">
            <CursorSpotlight />
            <Navbar
              onBookMeeting={navigateToBooking}
              onNavigateHome={navigateToHome}
            />
            <main className="relative z-10">
              {page === 'booking' ? (
                <BookingPage onBack={navigateToHome} />
              ) : (
                <div className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between">
                  <ImageMarquee />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-white/88 via-white/38 to-white/90 dark:from-neutral-950/90 dark:via-neutral-950/42 dark:to-neutral-950/92 transition-colors duration-300"
                  />
                  <div className="relative z-20 flex-1 flex flex-col justify-between pointer-events-none">
                    <HeroContent />
                    <BottomSection onBookMeeting={navigateToBooking} />
                  </div>
                </div>
              )}
            </main>
            <SignUpModal />
            <OfflineIndicator />
          </div>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
