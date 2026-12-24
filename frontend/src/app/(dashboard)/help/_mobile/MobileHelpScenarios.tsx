"use client";

import { useLanguage } from "@/context/LanguageContext";

export function MobileHelpScenarios() {
  const { t } = useLanguage();
  const help = t.dashboard.help;
  const sc = help.scenarios;
  const sec = help.sections.scenarios;

  const scenarios = [
    {
      number: 1,
      title: sc.one,
      body: sec.oneBody,
      rows: [
        [sc.total, "500,000"],
        [sc.wallet, sec.walletSelection],
        [sc.partner, "John"],
        [sc.whoPaid, sec.iPay],
        [sc.debtAmount, "250,000"],
      ],
      result: sec.oneResult,
    },
    {
      number: 2,
      title: sc.two,
      body: sec.twoBody,
      rows: [
        [sc.total, "50,000"],
        [sc.wallet, sec.walletSelection],
        [sc.partner, "John"],
        [sc.whoPaid, sec.iPay],
        [sc.debtAmount, "50,000"],
      ],
      result: sec.twoResult,
    },
    {
      number: 3,
      title: sc.three,
      body: sec.threeBody,
      rows: [
        [sc.total, "100,000"],
        [sc.wallet, sec.doesNotMatterWallet],
        [sc.partner, "John"],
        [sc.whoPaid, sec.partnerPays],
        [sc.debtAmount, "50,000"],
      ],
      result: sec.threeResult,
    },
    {
      number: 4,
      title: sc.four,
      body: sec.fourBody,
      rows: [
        [sc.tool, sec.goToAdjustmentTab],
        [sc.partner, "John"],
        [sc.amount, "250,000"],
        [sc.action, sec.clickAdjustDown],
      ],
      result: sec.fourResult,
    },
  ];

  return (
    <div className="space-y-4">
      {scenarios.map((item) => (
        <div key={item.number} className="not-first:border-t not-first:border-neutral-gray-200 not-first:pt-4">
          <p className="mb-1 font-bold text-ink-black">
            <span className="mr-2 inline-flex size-5 items-center justify-center rounded-full bg-rose-100 text-xs text-rose-700">
              {item.number}
            </span>
            {item.title}
          </p>
          <p className="mb-2 text-sm">{item.body}</p>
          <div className="space-y-1 rounded-lg border border-neutral-gray-200 bg-white p-3 text-sm">
            {item.rows.map(([label, value]) => (
              <p key={label}>
                <strong>{label}:</strong> {value}
              </p>
            ))}
          </div>
          <p className="mt-2 text-sm text-pencil-gray">
            <strong>{sc.result}:</strong> {item.result}
          </p>
        </div>
      ))}
    </div>
  );
}
