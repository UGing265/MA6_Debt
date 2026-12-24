"use client";

import { useLanguage } from "@/context/LanguageContext";
import { MobileHelpDetails } from "./MobileHelpDetails";
import { MobileHelpScenarios } from "./MobileHelpScenarios";

export function MobileHelpGuide() {
  const { t } = useLanguage();
  const help = t.dashboard.help;
  const page = help.page;
  const sections = help.sections;

  return (
    <>
      <div className="px-4 py-3 text-sm leading-relaxed text-pencil-gray">
        <p className="font-bold text-ink-black">{page.welcomeTitle}</p>
        <p>{page.welcomeBody}</p>
      </div>

      <MobileHelpDetails title={sections.wallets.title}>
        <p className="text-sm font-semibold">{sections.wallets.subtitle}</p>
        <p>{sections.wallets.body}</p>
        <ul className="space-y-1">
          <li>{sections.wallets.parentWallets}</li>
          <li>{sections.wallets.childWallets}</li>
        </ul>
        <p>
          <strong className="text-ink-black">{sections.wallets.netWorthRule}</strong>{" "}
          {sections.wallets.netWorthRuleBody}
        </p>
      </MobileHelpDetails>

      <MobileHelpDetails title={sections.partners.title}>
        <p className="text-sm font-semibold">{sections.partners.subtitle}</p>
        <p>{sections.partners.body}</p>
        <div className="rounded-2xl border border-green-100 bg-green-50 p-3">
          <p className="font-bold text-green-700">{sections.partners.positiveLabel}</p>
          <p className="text-sm text-green-800">{sections.partners.positiveBody}</p>
        </div>
        <div className="rounded-2xl border border-red-100 bg-red-50 p-3">
          <p className="font-bold text-red-700">{sections.partners.negativeLabel}</p>
          <p className="text-sm text-red-800">{sections.partners.negativeBody}</p>
        </div>
      </MobileHelpDetails>

      <MobileHelpDetails title={sections.quickDeduct.title}>
        <p className="text-sm font-semibold">{sections.quickDeduct.subtitle}</p>
        <p>{sections.quickDeduct.body.replace("Who Paid?", sections.quickDeduct.whoPaid)}</p>
        <div className="rounded-2xl border border-paper-line p-3">
          <p className="font-bold text-ink-black">
            {sections.quickDeduct.caseATitle}{" "}
            <span className="rounded-full bg-neutral-gray-100 px-2 py-0.5 text-xs font-normal text-pencil-gray">
              {sections.quickDeduct.caseASubtitle}
            </span>
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li>{sections.quickDeduct.caseAItem1}</li>
            <li>{sections.quickDeduct.caseAItem2}</li>
            <li>{sections.quickDeduct.caseAItem3}</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-paper-line p-3">
          <p className="font-bold text-ink-black">
            {sections.quickDeduct.caseBTitle}{" "}
            <span className="rounded-full bg-neutral-gray-100 px-2 py-0.5 text-xs font-normal text-pencil-gray">
              {sections.quickDeduct.caseBSubtitle}
            </span>
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li>{sections.quickDeduct.caseBItem1}</li>
            <li>{sections.quickDeduct.caseBItem2}</li>
            <li>{sections.quickDeduct.caseBItem3}</li>
          </ul>
        </div>
        <div className="rounded-2xl bg-neutral-gray-50 p-3">
          <p className="font-bold text-ink-black">{sections.quickDeduct.adjustmentTitle}</p>
          <p className="text-sm">
            {sections.quickDeduct.adjustmentBody}
            {sections.quickDeduct.adjustmentBody2}
          </p>
        </div>
      </MobileHelpDetails>

      <MobileHelpDetails title={sections.transfer.title}>
        <p className="text-sm font-semibold">{sections.transfer.subtitle}</p>
        <p>{sections.transfer.body}</p>
        <p className="text-sm">
          <strong className="text-ink-black">{sections.transfer.importantRule}</strong>{" "}
          {sections.transfer.importantRuleBody}
        </p>
      </MobileHelpDetails>

      <MobileHelpDetails title={sections.scenarios.title}>
        <p className="text-sm font-semibold">{sections.scenarios.subtitle}</p>
        <MobileHelpScenarios />
      </MobileHelpDetails>
    </>
  );
}
