"use client";

import { useMemo } from "react";
import { MobileGroup, MobileSectionHeader } from "@/components/mobile/MobileGroup";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileHeader } from "@/context/MobileChromeContext";
import { MobileHelpDetails } from "./MobileHelpDetails";
import { MobileHelpGuide } from "./MobileHelpGuide";

export function MobileHelpScreen() {
  const { t } = useLanguage();
  const help = t.mobile.help;
  const header = useMemo(() => ({ title: t.mobile.shell.help }), [t.mobile.shell.help]);
  useMobileHeader(header);

  return (
    <div className="pb-6">
      <MobileSectionHeader title={help.quickTitle} />
      <MobileGroup>
        <MobileHelpDetails title={help.q1}>{help.a1}</MobileHelpDetails>
        <MobileHelpDetails title={help.q2}>{help.a2}</MobileHelpDetails>
        <MobileHelpDetails title={help.q3}>{help.a3}</MobileHelpDetails>
      </MobileGroup>

      <MobileSectionHeader title={help.guideTitle} />
      <MobileGroup>
        <MobileHelpGuide />
      </MobileGroup>
    </div>
  );
}
