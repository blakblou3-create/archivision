import { Magnetic } from './Magnetic';

interface BottomSectionProps {
  onBookMeeting: () => void;
}

export function BottomSection({ onBookMeeting }: BottomSectionProps) {
  return (
    <section className="text-center px-4 sm:px-6 pb-8 sm:pb-12 max-w-2xl mx-auto pointer-events-none">
      <p className="text-base sm:text-lg md:text-xl text-neutral-900 dark:text-neutral-100 leading-relaxed transition-colors duration-300">
        We design private residences and commercial spaces from a blank page. No
        templates, no repeated floorplans, no shortcuts.
      </p>

      <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 pointer-events-auto">
        <Magnetic strength={0.32}>
          <a
            href="#/rendez-vous"
            onClick={(e) => {
              e.preventDefault();
              onBookMeeting();
            }}
            className="text-neutral-900 dark:text-neutral-100 font-semibold underline underline-offset-4 decoration-neutral-500 dark:decoration-neutral-400 hover:decoration-neutral-900 dark:hover:decoration-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100 rounded-sm"
          >
            Book a meeting
          </a>
        </Magnetic>
        <Magnetic strength={0.32}>
          <a
            href="#"
            className="text-neutral-900 dark:text-neutral-100 font-semibold underline underline-offset-4 decoration-neutral-500 dark:decoration-neutral-400 hover:decoration-neutral-900 dark:hover:decoration-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100 rounded-sm"
          >
            See Projects
          </a>
        </Magnetic>
      </div>
    </section>
  );
}
