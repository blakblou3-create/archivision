import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { Magnetic } from './Magnetic';
import { PWAInstallButton } from './PWAInstallButton';

const LOGO_PATH =
  'M 144 256 L 27.598 256 L 144 139.598 Z M 256 207.5 L 200 256 L 200 56 L 0 56 L 48 0 L 256 0 Z M 0 204.402 L 0 112 L 92.402 112 Z';

const MENU_LINKS = ['Work', 'Index', 'Events', 'Projects'] as const;

function BrandLogo() {
  return (
    <svg
      width={28}
      height={28}
      viewBox="0 0 256 256"
      fill="#1a1a1a"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d={LOGO_PATH} />
    </svg>
  );
}

interface NavbarProps {
  onBookMeeting: () => void;
  onNavigateHome: () => void;
}

export function Navbar({ onBookMeeting, onNavigateHome }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { user, profile, openSignUp } = useAuth();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 sm:px-6 md:px-10 py-4 sm:py-5">
        <Magnetic strength={0.28}>
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            aria-label="EL AFAK CONSTRUCTION"
            className="inline-flex items-center justify-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900 rounded-sm"
          >
            <BrandLogo />
          </a>
        </Magnetic>

        <div className="absolute left-1/2 -translate-x-1/2">
          <Magnetic strength={0.35}>
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              aria-label="Open menu"
              aria-expanded={isOpen}
              className="group flex flex-col items-center justify-center gap-[5px] w-10 h-10 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 rounded-full"
            >
              <span className="block w-6 h-[1.5px] bg-neutral-900 rounded-full group-hover:w-5 transition-all duration-300" />
              <span className="block w-6 h-[1.5px] bg-neutral-900 rounded-full group-hover:w-5 transition-all duration-300" />
            </button>
          </Magnetic>
        </div>

        <div className="hidden sm:flex items-center gap-4 shrink-0">
          <Magnetic strength={0.28}>
            <PWAInstallButton variant="header" />
          </Magnetic>

          <Magnetic strength={0.28}>
            <button
              type="button"
              onClick={openSignUp}
              className="text-sm font-medium text-neutral-900 hover:text-neutral-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900 rounded-sm"
            >
              {user ? profile?.displayName?.split(' ')[0] || 'Account' : 'Sign up'}
            </button>
          </Magnetic>

          <Magnetic strength={0.32}>
            <a
              href="#/rendez-vous"
              onClick={(e) => {
                e.preventDefault();
                onBookMeeting();
              }}
              className="inline-flex items-center justify-center text-sm font-medium text-white bg-neutral-900 rounded-full px-5 py-2.5 hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
            >
              Book a meeting
            </a>
          </Magnetic>
        </div>

        <div className="w-7 sm:hidden" aria-hidden="true" />
      </header>

      {/* Backdrop overlay */}
      <div
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Full-screen mobile menu / right desktop drawer */}
      <aside
        aria-label="Primary navigation"
        aria-hidden={!isOpen}
        className={`fixed inset-0 sm:inset-auto sm:top-0 sm:right-0 sm:h-full sm:w-full sm:max-w-sm bg-white z-[70] flex flex-col px-4 sm:px-8 py-4 sm:py-5 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen
            ? 'opacity-100 translate-y-0 sm:translate-x-0 sm:translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-full sm:translate-x-full sm:translate-y-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center justify-between">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              setIsOpen(false);
              onNavigateHome();
            }}
            aria-label="EL AFAK CONSTRUCTION"
            tabIndex={isOpen ? 0 : -1}
            className="inline-flex items-center justify-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900 rounded-sm"
          >
            <BrandLogo />
          </a>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close menu"
            tabIndex={isOpen ? 0 : -1}
            className="relative w-10 h-10 rounded-full hover:bg-neutral-100 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
          >
            <span
              className={`absolute w-5 h-[1.5px] bg-neutral-900 rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isOpen ? 'rotate-45 translate-y-0' : 'rotate-0 -translate-y-[3px]'
              }`}
            />
            <span
              className={`absolute w-5 h-[1.5px] bg-neutral-900 rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isOpen ? '-rotate-45 translate-y-0' : 'rotate-0 translate-y-[3px]'
              }`}
            />
          </button>
        </div>

        <nav className="mt-12 flex flex-col items-start">
          {MENU_LINKS.map((label, i) => (
            <a
              key={label}
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                setIsOpen(false);
                onNavigateHome();
              }}
              tabIndex={isOpen ? 0 : -1}
              style={{
                transitionDelay: isOpen ? `${150 + i * 60}ms` : '0ms',
              }}
              className={`text-3xl font-medium text-neutral-900 py-3 hover:text-neutral-500 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900 rounded-sm ${
                isOpen
                  ? 'opacity-100 translate-x-0'
                  : 'opacity-0 translate-x-8'
              }`}
            >
              {label}
            </a>
          ))}

          <div className="pt-12 flex flex-wrap items-center gap-4">
            <Magnetic strength={0.3}>
              <a
                href="#/rendez-vous"
                onClick={(e) => {
                  e.preventDefault();
                  setIsOpen(false);
                  onBookMeeting();
                }}
                tabIndex={isOpen ? 0 : -1}
                style={{
                  transitionDelay: isOpen ? '400ms' : '0ms',
                }}
                className={`inline-flex items-center justify-center text-sm font-medium text-white bg-neutral-900 rounded-full px-6 py-3 hover:bg-neutral-800 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 ${
                  isOpen
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-4'
                }`}
              >
                Book a meeting
              </a>
            </Magnetic>

            <Magnetic strength={0.3}>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  openSignUp();
                }}
                tabIndex={isOpen ? 0 : -1}
                style={{
                  transitionDelay: isOpen ? '440ms' : '0ms',
                }}
                className={`inline-flex items-center justify-center text-sm font-medium text-neutral-900 border border-neutral-300 rounded-full px-6 py-3 hover:border-neutral-900 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 ${
                  isOpen
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-4'
                }`}
              >
                {user ? 'Account' : 'Sign up'}
              </button>
            </Magnetic>

            <div
              style={{
                transitionDelay: isOpen ? '480ms' : '0ms',
              }}
              className={`transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isOpen
                  ? 'opacity-100 translate-y-0'
                  : 'opacity-0 translate-y-4'
              }`}
            >
              <PWAInstallButton
                variant="drawer"
                onAction={() => setIsOpen(false)}
              />
            </div>
          </div>
        </nav>
      </aside>
    </>
  );
}
