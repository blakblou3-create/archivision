export function BottomSection() {
  return (
    <section className="text-center px-4 sm:px-6 pt-2 pb-12 sm:pb-16 max-w-2xl mx-auto">
      <p className="text-base sm:text-lg md:text-xl text-neutral-900 leading-relaxed">
        We design private residences and commercial spaces from a blank page. No
        templates, no repeated floorplans, no shortcuts.
      </p>

      <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8">
        <a
          href="#"
          className="text-neutral-900 font-semibold underline underline-offset-4 decoration-neutral-400 hover:decoration-neutral-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900 rounded-sm"
        >
          Book a meeting
        </a>
        <a
          href="#"
          className="text-neutral-900 font-semibold underline underline-offset-4 decoration-neutral-400 hover:decoration-neutral-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900 rounded-sm"
        >
          See Projects
        </a>
      </div>
    </section>
  );
}
