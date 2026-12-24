import type { ReactNode } from "react";

interface MobileHeroItem {
  label: string;
  value: ReactNode;
  /** Small icon shown before the label. */
  icon?: ReactNode;
}

interface MobileHeroProps {
  label: string;
  value: ReactNode;
  /** Icon shown in a round badge before the label. */
  icon?: ReactNode;
  items?: MobileHeroItem[];
  children?: ReactNode;
}

const badge = "grid flex-none place-items-center rounded-full bg-white/55 text-amber-ink";

export function MobileHero({ label, value, icon, items, children }: MobileHeroProps) {
  return (
    <section className="mb-3 rounded-3xl bg-note-yellow p-5">
      <p className="flex items-center gap-2 text-[15px] font-semibold">
        {icon && <span className={`${badge} size-8 [&_svg]:size-[18px]`}>{icon}</span>}
        {label}
      </p>
      <p className="mt-1 mb-4 text-4xl leading-[1.2] font-bold tabular-nums">{value}</p>
      {items && items.length > 0 && (
        <div className="grid grid-cols-2 gap-3 border-t border-ink-black/10 pt-3.5">
          {items.map((item) => (
            <div key={item.label} className="min-w-0">
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                {item.icon && <span className={`${badge} size-6 [&_svg]:size-3.5`}>{item.icon}</span>}
                {item.label}
              </span>
              <b className="mt-0.5 block text-lg tabular-nums">{item.value}</b>
            </div>
          ))}
        </div>
      )}
      {children}
    </section>
  );
}
