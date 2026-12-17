import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, CalendarCheck2, Check, Mail } from 'lucide-react';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from './AuthContext';
import { Magnetic } from './Magnetic';

type AppointmentProjectType =
  | 'Villa privée'
  | 'Immeuble / Commercial'
  | 'Rénovation / Sur-mesure';

const APPOINTMENT_PROJECT_TYPES: AppointmentProjectType[] = [
  'Villa privée',
  'Immeuble / Commercial',
  'Rénovation / Sur-mesure',
];

const STUDIO_EMAIL = 'blakblou3@gmail.com';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+()\s\-.]{6,30}$/;

interface BookingPageProps {
  onBack: () => void;
}

interface SubmittedAppointment {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  projectType: AppointmentProjectType;
  notes: string;
  emailDelivered: boolean;
}

function buildMailtoHref(appt: SubmittedAppointment): string {
  const subject = `Nouveau rendez-vous EL AFAK CONSTRUCTION — ${appt.lastName} ${appt.firstName}`;
  const bodyLines = [
    'Demande de rendez-vous — EL AFAK CONSTRUCTION',
    `Nom : ${appt.lastName}`,
    `Prénom : ${appt.firstName}`,
    `Adresse e-mail : ${appt.email}`,
    `Téléphone : ${appt.phone}`,
    `Type de projet : ${appt.projectType}`,
    `Référence : ${appt.id}`,
    ...(appt.notes ? ['', `Message : ${appt.notes}`] : []),
  ];

  return `mailto:${STUDIO_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
}

export function BookingPage({ onBack }: BookingPageProps) {
  const { user, emailVerified, profile } = useAuth();

  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [projectType, setProjectType] =
    useState<AppointmentProjectType>('Villa privée');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedAppointment | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const fullName = (profile?.displayName || user?.displayName || '').trim();
    const parts = fullName.split(/\s+/).filter(Boolean);

    if (parts.length > 0) {
      setFirstName((prev) => prev || parts[0].slice(0, 80));
      if (parts.length > 1) {
        setLastName((prev) => prev || parts.slice(1).join(' ').slice(0, 80));
      }
    }

    const userEmail = (profile?.email || user?.email || '').trim();
    if (userEmail) {
      setEmail((prev) => prev || userEmail.slice(0, 254));
    }
  }, [profile, user]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanLastName = lastName.trim().slice(0, 80);
    const cleanFirstName = firstName.trim().slice(0, 80);
    const cleanEmail = email.trim().slice(0, 254);
    const cleanPhone = phone.trim().slice(0, 30);
    const cleanNotes = notes.trim().slice(0, 1000);

    if (!cleanLastName) {
      setErrorMessage('Veuillez saisir votre nom.');
      return;
    }
    if (!cleanFirstName) {
      setErrorMessage('Veuillez saisir votre prénom.');
      return;
    }
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      setErrorMessage('Veuillez saisir une adresse e-mail valide.');
      return;
    }
    if (!cleanPhone || !PHONE_REGEX.test(cleanPhone)) {
      setErrorMessage(
        'Veuillez saisir un numéro de téléphone valide (minimum 6 chiffres).',
      );
      return;
    }

    const validProjectType: AppointmentProjectType =
      APPOINTMENT_PROJECT_TYPES.includes(projectType)
        ? projectType
        : 'Villa privée';

    setSubmitting(true);
    const appointmentRef = doc(collection(db, 'appointments'));
    const path = `appointments/${appointmentRef.id}`;

    try {
      let verifiedUid: string | null = null;
      if (user && emailVerified) {
        let tokenResult = await user.getIdTokenResult();
        if (!tokenResult.claims.email_verified) {
          tokenResult = await user.getIdTokenResult(true);
        }
        if (tokenResult.claims.email_verified) {
          verifiedUid = user.uid;
        }
      }

      const payload: Record<string, unknown> = {
        firstName: cleanFirstName,
        lastName: cleanLastName,
        email: cleanEmail,
        phone: cleanPhone,
        projectType: validProjectType,
        status: 'pending',
        createdAt: serverTimestamp(),
      };

      if (cleanNotes) {
        payload.notes = cleanNotes;
      }
      if (verifiedUid) {
        payload.uid = verifiedUid;
      }

      try {
        await setDoc(appointmentRef, payload);
      } catch (firestoreErr) {
        handleFirestoreError(firestoreErr, OperationType.CREATE, path);
      }

      let emailDelivered = false;
      try {
        const apiBase = (import.meta.env.VITE_API_BASE_URL || '')
          .trim()
          .replace(/\/+$/, '');
        const response = await fetch(`${apiBase}/api/appointments/notify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            appointmentId: appointmentRef.id,
            firstName: cleanFirstName,
            lastName: cleanLastName,
            email: cleanEmail,
            phone: cleanPhone,
            projectType: validProjectType,
            notes: cleanNotes,
          }),
        });
        if (response.ok) {
          const data = (await response.json()) as { delivered?: boolean };
          emailDelivered = Boolean(data.delivered);
        }
      } catch {
        emailDelivered = false;
      }

      setSubmitted({
        id: appointmentRef.id,
        firstName: cleanFirstName,
        lastName: cleanLastName,
        email: cleanEmail,
        phone: cleanPhone,
        projectType: validProjectType,
        notes: cleanNotes,
        emailDelivered,
      });
    } catch {
      setErrorMessage(
        "Impossible d'enregistrer votre demande pour le moment. Veuillez vérifier vos informations et réessayer.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmitted(null);
    setErrorMessage(null);
    setNotes('');
  };

  return (
    <section className="min-h-screen pt-24 sm:pt-28 pb-16 sm:pb-24 px-4 sm:px-6 max-w-2xl mx-auto">
      <div className="mb-8 sm:mb-10">
        <Magnetic strength={0.25} maxOffset={10}>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-neutral-700 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100 rounded-sm"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Retour à l&apos;accueil</span>
          </button>
        </Magnetic>
      </div>

      <header className="mb-8 sm:mb-10">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">
          EL AFAK CONSTRUCTION — CONSULTATION
        </p>
        <h1 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50 leading-[1.08]">
          Prendre rendez-vous
        </h1>
        <p className="mt-4 text-base sm:text-lg text-neutral-600 dark:text-neutral-400 leading-relaxed">
          Renseignez vos coordonnées afin que notre équipe d&apos;architectes
          vous recontacte rapidement pour planifier votre entretien.
        </p>
      </header>

      {submitted ? (
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 bg-white dark:bg-neutral-900/60 transition-colors duration-300">
          <div className="w-11 h-11 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 flex items-center justify-center mb-5">
            <Check className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
            Demande de rendez-vous confirmée
          </h2>
          <p className="mt-2 text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
            {submitted.emailDelivered
              ? `Merci ${submitted.firstName} ${submitted.lastName}. Votre demande et vos coordonnées ont été enregistrées et transmises par e-mail à EL AFAK CONSTRUCTION.`
              : `Merci ${submitted.firstName} ${submitted.lastName}. Votre demande a bien été enregistrée par EL AFAK CONSTRUCTION.`}
          </p>

          <dl className="mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Nom &amp; Prénom
              </dt>
              <dd className="mt-1 font-medium text-neutral-900 dark:text-neutral-100">
                {submitted.lastName} {submitted.firstName}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Adresse e-mail
              </dt>
              <dd className="mt-1 font-medium text-neutral-900 dark:text-neutral-100 break-all">
                {submitted.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Numéro de téléphone
              </dt>
              <dd className="mt-1 font-medium text-neutral-900 dark:text-neutral-100">
                {submitted.phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Type de projet
              </dt>
              <dd className="mt-1 font-medium text-neutral-900 dark:text-neutral-100">
                {submitted.projectType}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            {!submitted.emailDelivered && (
              <Magnetic strength={0.24} maxOffset={10}>
                <a
                  href={buildMailtoHref(submitted)}
                  className="inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-800 dark:text-neutral-950 dark:bg-white dark:hover:bg-neutral-200 rounded-full px-6 py-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>Envoyer par e-mail</span>
                </a>
              </Magnetic>
            )}
            <Magnetic strength={0.24} maxOffset={10}>
              <button
                type="button"
                onClick={onBack}
                className={
                  submitted.emailDelivered
                    ? 'inline-flex items-center justify-center text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-800 dark:text-neutral-950 dark:bg-white dark:hover:bg-neutral-200 rounded-full px-6 py-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100'
                    : 'inline-flex items-center justify-center text-sm font-medium text-neutral-900 dark:text-neutral-100 border border-neutral-300 dark:border-neutral-700 rounded-full px-6 py-3 hover:border-neutral-900 dark:hover:border-neutral-300 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100'
                }
              >
                Retour à l&apos;accueil
              </button>
            </Magnetic>
            <Magnetic strength={0.24} maxOffset={10}>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center text-sm font-medium text-neutral-900 dark:text-neutral-100 border border-neutral-300 dark:border-neutral-700 rounded-full px-6 py-3 hover:border-neutral-900 dark:hover:border-neutral-300 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100"
              >
                Nouveau rendez-vous
              </button>
            </Magnetic>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 bg-white dark:bg-neutral-900/60 space-y-5 transition-colors duration-300"
        >
          {errorMessage && (
            <div
              role="alert"
              className="px-4 py-3 text-sm text-neutral-900 dark:text-neutral-100 bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl"
            >
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            <div>
              <label
                htmlFor="booking-lastname"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Nom *
              </label>
              <input
                id="booking-lastname"
                name="lastName"
                type="text"
                required
                maxLength={80}
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                disabled={submitting}
                placeholder="Votre nom"
                className="w-full px-3.5 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="booking-firstname"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Prénom *
              </label>
              <input
                id="booking-firstname"
                name="firstName"
                type="text"
                required
                maxLength={80}
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                disabled={submitting}
                placeholder="Votre prénom"
                className="w-full px-3.5 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            <div>
              <label
                htmlFor="booking-email"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Adresse e-mail *
              </label>
              <input
                id="booking-email"
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                placeholder="nom@exemple.com"
                className="w-full px-3.5 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="booking-phone"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Numéro de téléphone *
              </label>
              <input
                id="booking-phone"
                name="phone"
                type="tel"
                required
                maxLength={30}
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={submitting}
                placeholder="+213 555 00 00 00"
                className="w-full px-3.5 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
              Type de projet
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {APPOINTMENT_PROJECT_TYPES.map((type) => {
                const selected = projectType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setProjectType(type)}
                    disabled={submitting}
                    className={`px-3.5 py-2.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950 dark:border-white'
                        : 'bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border-neutral-300 dark:border-neutral-700 hover:border-neutral-900 dark:hover:border-neutral-300'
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
              htmlFor="booking-notes"
              className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
            >
              Message ou disponibilités (optionnel)
            </label>
            <textarea
              id="booking-notes"
              name="notes"
              rows={3}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={submitting}
              placeholder="Décrivez brièvement votre projet ou vos créneaux préférés..."
              className="w-full px-3.5 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors resize-none"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <Magnetic strength={0.22} maxOffset={10}>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-800 dark:text-neutral-950 dark:bg-white dark:hover:bg-neutral-200 rounded-full px-7 py-3 disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100"
              >
                <CalendarCheck2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {submitting ? 'Enregistrement...' : 'Confirmer le rendez-vous'}
                </span>
              </button>
            </Magnetic>

            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              * Champs obligatoires
            </span>
          </div>
        </form>
      )}
    </section>
  );
}
