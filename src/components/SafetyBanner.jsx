export default function SafetyBanner({ siteSettings, onOpenCrisisModal }) {
  const safetyNotice =
    siteSettings?.safetyNotice ||
    'This website is a resource directory, not a crisis line. If you are experiencing a mental health emergency, please dial 988 immediately or view our emergency directory.';

  return (
    <div
      className="w-full bg-black py-2.5 px-4 text-center z-50 relative"
      role="alert"
    >
      <p className="text-xs sm:text-sm font-normal tracking-wide text-white leading-snug">
        This website is a resource directory, not a crisis line. In immediate danger, call <strong>911</strong>. For suicide or emotional crisis support, call or text{' '}
        {onOpenCrisisModal ? (
          <button
            type="button"
            onClick={onOpenCrisisModal}
            className="underline decoration-1 underline-offset-2 font-bold text-white hover:text-amber-200 transition-colors inline-block"
          >
            988
          </button>
        ) : (
          <a
            href="tel:988"
            className="underline decoration-1 underline-offset-2 font-bold text-white hover:text-amber-200 transition-colors"
          >
            988
          </a>
        )}{' '}
        or{' '}
        {onOpenCrisisModal && (
          <button
            type="button"
            onClick={onOpenCrisisModal}
            className="underline decoration-1 underline-offset-2 font-semibold text-amber-300 hover:text-white transition-colors"
          >
            view Canadian crisis numbers →
          </button>
        )}
      </p>
    </div>
  );
}
