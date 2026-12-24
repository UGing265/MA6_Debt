import { ChevronLeft } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

/** In-sheet header for sub views: back button and a centred title. */
export function QuickEntryViewHeader({ title, onBack }: { title: string; onBack: () => void }) {
  const { t } = useLanguage();
  return (
    <div className="-mx-2 flex items-center">
      <button
        type="button"
        onClick={onBack}
        aria-label={t.mobile.common.back}
        className="grid size-12 flex-none cursor-pointer place-items-center rounded-full active:bg-note-yellow/30 focus-visible:outline-2 focus-visible:outline-amber-ink"
      >
        <ChevronLeft className="size-6" aria-hidden />
      </button>
      <p className="mr-12 flex-1 truncate text-center text-xl font-bold">{title}</p>
    </div>
  );
}
