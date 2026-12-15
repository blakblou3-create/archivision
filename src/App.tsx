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
      <AuthProvider>
        <div className="relative min-h-screen bg-white overflow-hidden">
          <CursorSpotlight />
          <Navbar
            onBookMeeting={navigateToBooking}
            onNavigateHome={navigateToHome}
          />
          <main className="relative z-10">
            {page === 'booking' ? (
              <BookingPage onBack={navigateToHome} />
            ) : (
              <>
                <HeroContent />
                <ImageMarquee />
                <BottomSection onBookMeeting={navigateToBooking} />
              </>
            )}
          </main>
          <SignUpModal />
          <OfflineIndicator />
        </div>
      </AuthProvider>
    </ErrorBoundary>
  );
}
