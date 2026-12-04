/**
 * Numbered heading for a registration form section. The number is a CSS counter, so it
 * follows the order on the page; the form wrapper resets it with [counter-reset:step].
 */
export default function FormSectionHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 bg-orange-100 border-b border-orange-200 px-5 sm:px-8 py-4 mb-6 sm:mb-8 [counter-increment:step]">
      <span
        aria-hidden="true"
        className="w-8 h-8 shrink-0 rounded-full bg-brand-orange text-white text-sm font-bold flex items-center justify-center before:content-[counter(step)]"
      />
      <h2 className="text-[22px] leading-tight font-bold text-slate-900 tracking-tight">{title.trim()}</h2>
    </div>
  );
}
