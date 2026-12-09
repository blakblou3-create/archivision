/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AuthProvider } from './components/AuthContext';
import { BottomSection } from './components/BottomSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroContent } from './components/HeroContent';
import { ImageMarquee } from './components/ImageMarquee';
import { Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SignUpModal } from './components/SignUpModal';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <div className="min-h-screen bg-white overflow-hidden">
          <Navbar />
          <main>
            <HeroContent />
            <ImageMarquee />
            <BottomSection />
          </main>
          <SignUpModal />
          <OfflineIndicator />
        </div>
      </AuthProvider>
    </ErrorBoundary>
  );
}
