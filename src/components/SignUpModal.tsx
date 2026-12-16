import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from './AuthContext';
import type { ProjectType } from './AuthContext';
import { Magnetic } from './Magnetic';

const PROJECT_TYPES: ProjectType[] = [
  'Private Residence',
  'Commercial Space',
  'Both',
];

function mapAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-up is not enabled yet in Firebase Console (Authentication → Sign-in method).';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/popup-closed-by-user':
      return 'Sign up was cancelled before completion.';
    case 'auth/popup-blocked':
      return 'Please allow popups in your browser to continue with Google.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return error instanceof Error
        ? error.message
        : 'Unable to complete request right now. Please try again.';
  }
}

export function SignUpModal() {
  const {
    user,
    emailVerified,
    profile,
    profileLoading,
    profileError,
    isSignUpOpen,
    closeSignUp,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    resendVerificationEmail,
    refreshVerificationStatus,
    saveProfile,
    logout,
  } = useAuth();

  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');
  const [accountName, setAccountName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [displayName, setDisplayName] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('Private Residence');
  const [city, setCity] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setProjectType(profile.projectType);
      setCity(profile.city || '');
    } else if (user) {
      setDisplayName(user.displayName || user.email?.split('@')[0] || '');
      setProjectType('Private Residence');
      setCity('');
    }
  }, [profile, user]);

  useEffect(() => {
    if (!isSignUpOpen) {
      setErrorMessage(null);
      setNoticeMessage(null);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeSignUp();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSignUpOpen, closeSignUp]);

  const handlePasswordAuth = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setNoticeMessage(null);
    setSubmitting(true);
    try {
      if (authMode === 'signup') {
        await signUpWithEmail({
          name: accountName,
          email,
          password,
        });
        setPassword('');
      } else {
        await signInWithEmail({ email, password });
        setPassword('');
      }
    } catch (error) {
      setErrorMessage(mapAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setErrorMessage(null);
    setNoticeMessage(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      setErrorMessage(mapAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    setErrorMessage(null);
    setNoticeMessage(null);
    setSubmitting(true);
    try {
      const verified = await refreshVerificationStatus();
      if (!verified) {
        setNoticeMessage('Email is not verified yet. Please click the link in your inbox.');
      }
    } catch (error) {
      setErrorMessage(mapAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setErrorMessage(null);
    setNoticeMessage(null);
    setSubmitting(true);
    try {
      await resendVerificationEmail();
      setNoticeMessage('Verification email sent again.');
    } catch (error) {
      setErrorMessage(mapAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setNoticeMessage(null);
    setSubmitting(true);
    try {
      await saveProfile({ displayName, projectType, city });
      setNoticeMessage('Profile saved.');
    } catch (error) {
      setErrorMessage(mapAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMessage(null);
    setNoticeMessage(null);
    setSubmitting(true);
    try {
      await logout();
      closeSignUp();
    } catch {
      setErrorMessage('Unable to sign out right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isSignUpOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signup-modal-title"
    >
      <div
        onClick={closeSignUp}
        aria-hidden="true"
        className="fixed inset-0 bg-black/50 dark:bg-black/75 backdrop-blur-sm transition-opacity duration-300"
      />

      <div className="relative z-10 w-full max-w-md bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto transition-colors duration-300">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="signup-modal-title"
              className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50"
            >
              {user
                ? emailVerified
                  ? 'Your account'
                  : 'Verify your email'
                : authMode === 'signup'
                  ? 'Sign up'
                  : 'Sign in'}
            </h2>
            <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              {user
                ? emailVerified
                  ? 'Manage your EL AFAK CONSTRUCTION client profile.'
                  : 'Confirm your email address to activate your EL AFAK CONSTRUCTION profile.'
                : authMode === 'signup'
                  ? 'Create your EL AFAK CONSTRUCTION account to save project briefs and book consultations.'
                  : 'Sign in to access your EL AFAK CONSTRUCTION client profile.'}
            </p>
          </div>

          <button
            type="button"
            onClick={closeSignUp}
            aria-label="Close dialog"
            className="relative w-10 h-10 -mt-1 -mr-1 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center justify-center transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100"
          >
            <span className="absolute w-4 h-[1.5px] bg-neutral-900 dark:bg-neutral-100 rounded-full rotate-45" />
            <span className="absolute w-4 h-[1.5px] bg-neutral-900 dark:bg-neutral-100 rounded-full -rotate-45" />
          </button>
        </div>

        {(errorMessage || profileError) && (
          <div
            role="alert"
            className="mt-5 px-4 py-3 text-sm text-neutral-900 dark:text-neutral-100 bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl"
          >
            {errorMessage || profileError}
          </div>
        )}

        {noticeMessage && (
          <p className="mt-4 text-xs font-medium text-neutral-900 dark:text-neutral-100">
            {noticeMessage}
          </p>
        )}

        {!user ? (
          <div className="mt-6">
            <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 dark:bg-neutral-900 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setErrorMessage(null);
                }}
                className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-50 shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                Create account
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setErrorMessage(null);
                }}
                className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  authMode === 'signin'
                    ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-50 shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                Sign in
              </button>
            </div>

            <form onSubmit={handlePasswordAuth} className="space-y-4">
              {authMode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                  >
                    Account name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    maxLength={100}
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    disabled={submitting}
                    className="w-full px-3.5 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
                    placeholder="Your name"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                >
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  className="w-full px-3.5 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
                  placeholder="name@domain.com"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  className="w-full px-3.5 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
                  placeholder="Minimum 6 characters"
                />
              </div>

              <Magnetic strength={0.18} maxOffset={8} className="w-full">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-800 dark:text-neutral-950 dark:bg-white dark:hover:bg-neutral-200 rounded-full px-6 py-3 disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100"
                >
                  {submitting
                    ? 'Please wait...'
                    : authMode === 'signup'
                      ? 'Create account'
                      : 'Sign in'}
                </button>
              </Magnetic>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                or
              </span>
              <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
            </div>

            <Magnetic strength={0.18} maxOffset={8} className="w-full">
              <button
                type="button"
                onClick={handleGoogleSignUp}
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-3 text-sm font-medium text-neutral-900 dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-full px-6 py-3 hover:border-neutral-900 dark:hover:border-neutral-300 disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M21.805 10.023H12.2v3.955h5.512c-.237 1.27-.956 2.346-2.036 3.067v2.548h3.292c1.926-1.773 3.037-4.384 3.037-7.482 0-.695-.062-1.367-.2-2.088Z"
                    className="fill-[#171717] dark:fill-neutral-100"
                  />
                  <path
                    d="M12.2 22c2.753 0 5.06-.912 6.747-2.467l-3.292-2.548c-.912.611-2.078.972-3.455.972-2.656 0-4.906-1.793-5.71-4.203H3.092v2.63C4.77 19.718 8.215 22 12.2 22Z"
                    className="fill-[#404040] dark:fill-neutral-300"
                  />
                  <path
                    d="M6.49 13.754A5.995 5.995 0 0 1 6.176 11.8c0-.678.117-1.336.314-1.954V7.216H3.092A9.97 9.97 0 0 0 2 11.8c0 1.613.386 3.139 1.092 4.584l3.398-2.63Z"
                    className="fill-[#737373] dark:fill-neutral-400"
                  />
                  <path
                    d="M12.2 5.643c1.497 0 2.84.515 3.897 1.525l2.922-2.922C17.255 2.603 14.948 1.6 12.2 1.6 8.215 1.6 4.77 3.882 3.092 7.216l3.398 2.63c.804-2.41 3.054-4.203 5.71-4.203Z"
                    className="fill-[#171717] dark:fill-neutral-100"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </Magnetic>
          </div>
        ) : !emailVerified ? (
          <div className="mt-6 space-y-4">
            <div className="p-4 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
              A verification link has been sent to{' '}
              <span className="font-medium text-neutral-900 dark:text-neutral-100">
                {user.email}
              </span>
              . Open the link in your inbox, then confirm below.
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleCheckVerification}
                disabled={submitting}
                className="w-full inline-flex items-center justify-center text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-800 dark:text-neutral-950 dark:bg-white dark:hover:bg-neutral-200 rounded-full px-6 py-3 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Checking...' : "I've verified my email"}
              </button>

              <div className="pt-1 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={submitting}
                  className="text-xs font-medium text-neutral-700 dark:text-neutral-300 underline underline-offset-4 decoration-neutral-400 dark:decoration-neutral-600 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                >
                  Resend verification email
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={submitting}
                  className="text-xs font-medium text-neutral-700 dark:text-neutral-300 underline underline-offset-4 decoration-neutral-400 dark:decoration-neutral-600 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
            <div className="pb-3 border-b border-neutral-200 dark:border-neutral-800 text-sm text-neutral-600 dark:text-neutral-400">
              Signed in as{' '}
              <span className="font-medium text-neutral-900 dark:text-neutral-100">
                {user.email}
              </span>
            </div>

            <div>
              <label
                htmlFor="signup-name"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Full name
              </label>
              <input
                id="signup-name"
                type="text"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setNoticeMessage(null);
                }}
                disabled={profileLoading || submitting}
                className="w-full px-3.5 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
                placeholder="Your name"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Project focus
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {PROJECT_TYPES.map((type) => {
                  const selected = projectType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setProjectType(type);
                        setNoticeMessage(null);
                      }}
                      disabled={profileLoading || submitting}
                      className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950 dark:border-white'
                          : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-300 dark:border-neutral-700 hover:border-neutral-900 dark:hover:border-neutral-300'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="signup-city"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                City (optional)
              </label>
              <input
                id="signup-city"
                type="text"
                maxLength={100}
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setNoticeMessage(null);
                }}
                disabled={profileLoading || submitting}
                className="w-full px-3.5 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
                placeholder="Paris, London, New York..."
              />
            </div>

            <div className="pt-2 flex items-center justify-between gap-4">
              <Magnetic strength={0.25}>
                <button
                  type="submit"
                  disabled={profileLoading || submitting}
                  className="inline-flex items-center justify-center text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-800 dark:text-neutral-950 dark:bg-white dark:hover:bg-neutral-200 rounded-full px-6 py-2.5 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Save profile'}
                </button>
              </Magnetic>

              <button
                type="button"
                onClick={handleSignOut}
                disabled={submitting}
                className="text-sm font-medium text-neutral-700 dark:text-neutral-300 underline underline-offset-4 decoration-neutral-400 dark:decoration-neutral-600 hover:text-neutral-900 dark:hover:text-white hover:decoration-neutral-900 dark:hover:decoration-white transition-colors cursor-pointer"
              >
                Sign out
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
