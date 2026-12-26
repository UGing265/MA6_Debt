"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Toaster } from "@/components/ui/sonner";
import { logout } from "@/features/auth/api/auth";
import { getProfile } from "@/features/user/api/userApi";
import {
  ArrowLeftRight,
  Clock3,
  LayoutDashboard,
  LogOut,
  PanelLeft,
  Settings,
  Users,
  Wallet2,
  Zap,
  HelpCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { PrivacyProvider, usePrivacy } from "@/context/PrivacyContext";
import { useLanguage } from "@/context/LanguageContext";
import { MobileChromeProvider } from "@/context/MobileChromeContext";
import { usePresence } from "@/features/presence/hooks/usePresence";
import { MobileTopBar } from "./_mobile/MobileTopBar";
import { MobileBottomNav } from "./_mobile/MobileBottomNav";
import { MobileMoreSheet } from "./_mobile/MobileMoreSheet";
import { QuickEntrySheet } from "./_mobile/quick-entry/QuickEntrySheet";

type NavItem = {
  key: keyof typeof navTextMap;
  href: string;
  icon: React.ReactNode;
  testId?: string;
  isImportant?: boolean;
};

const navTextMap = {
  dashboard: true,
  wallets: true,
  quickDeduct: true,
  partners: true,
  history: true,
  transfer: true,
  help: true,
  profile: true,
} as const;

const SESSION_REFRESH_INTERVAL_MS = 60_000 as const;

const PrivacyQuickToggle = () => {
  const { hideAmount, tempShow, setTempShow } = usePrivacy();
  const { t } = useLanguage();
  const pathname = usePathname();

  // Condition 1: Must be turned on in settings
  if (!hideAmount) return null;

  // Condition 2: Route must be one of the pages containing money
  const moneyRoutes = [
    "/dashboard",
    "/wallets",
    "/partners",
    "/history",
    "/transfer",
    "/quick-deduct",
  ];
  
  const isMoneyPage = moneyRoutes.some(
    (route) => pathname === route || pathname.startsWith(route + "/")
  );

  if (!isMoneyPage) return null;

  const handlePress = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setTempShow(true);
  };

  const handleRelease = () => {
    setTempShow(false);
  };

  return (
      <button
      type="button"
      onMouseDown={handlePress}
      onMouseUp={handleRelease}
      onMouseLeave={handleRelease}
      onTouchStart={handlePress}
      onTouchEnd={handleRelease}
      aria-label={t.a11y.holdToRevealAmounts}
      title={t.a11y.holdToRevealAmounts}
      className="ml-auto flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-note-yellow/40 bg-white hover:bg-note-yellow/10 text-ink-black transition-colors cursor-pointer select-none active:scale-95 duration-100"
    >
      {tempShow ? (
        <>
          <Eye className="h-4 w-4 text-note-yellow" />
          <span className="hidden sm:inline">{t.dashboard.shell.amountsVisible}</span>
        </>
      ) : (
        <>
          <EyeOff className="h-4 w-4 text-pencil-gray" />
          <span className="hidden sm:inline">{t.dashboard.shell.amountsHidden}</span>
        </>
      )}
    </button>
  );
};

const navItems: NavItem[] = [
  {
    key: "dashboard",
    href: "/dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
    testId: "nav-wallet-dashboard",
    isImportant: true,
  },
  {
    key: "quickDeduct",
    href: "/quick-deduct",
    icon: <Zap className="h-4 w-4" />,
    testId: "nav-quick-deduct",
    isImportant: true,
  },
  {
    key: "wallets",
    href: "/wallets",
    icon: <Wallet2 className="h-4 w-4" />,
    testId: "nav-wallets",
    isImportant: true,
  },
  {
    key: "history",
    href: "/history",
    icon: <Clock3 className="h-4 w-4" />,
    testId: "nav-history",
    isImportant: true,
  },
  {
    key: "partners",
    href: "/partners",
    icon: <Users className="h-4 w-4" />,
    testId: "nav-partners",
  },
  {
    key: "transfer",
    href: "/transfer",
    icon: <ArrowLeftRight className="h-4 w-4" />,
    testId: "nav-transfer",
  },
  {
    key: "help",
    href: "/help",
    icon: <HelpCircle className="h-4 w-4" />,
    testId: "nav-help",
  },
  {
    key: "profile",
    href: "/profile",
    icon: <Settings className="h-4 w-4" />,
    testId: "nav-profile",
  },
];

const placeholderTabs = new Set(["quick-deduct"]);

function isPlaceholderNav(href: string) {
  if (!href.includes("/workspace?tab=")) return false;
  const tab = new URLSearchParams(href.split("?")[1]).get("tab");
  return tab ? placeholderTabs.has(tab) : false;
}

function isActive(pathname: string, searchTab: string | null, href: string) {
  const cleanHref = href.split("?")[0];
  const targetTab = href.includes("?") ? new URLSearchParams(href.split("?")[1]).get("tab") : null;

  if (cleanHref === "/workspace" && targetTab) {
    return pathname === "/workspace" && searchTab === targetTab;
  }
  if (cleanHref === "/dashboard") {
    return pathname === "/dashboard" || pathname === "/wallets/dashboard";
  }
  if (cleanHref === "/wallets") {
    if (
      pathname === "/dashboard" ||
      pathname.startsWith("/dashboard/") ||
      pathname === "/wallets/dashboard" ||
      pathname.startsWith("/wallets/dashboard/")
    ) {
      return false;
    }
    return pathname === "/wallets" || pathname.startsWith("/wallets/");
  }
  if (cleanHref === "/partners") {
    return pathname === "/partners";
  }
  return pathname === cleanHref;
}

const DashboardLayoutContent = ({
  children,
  isSidebarOpen,
  setIsSidebarOpen,
  displayName,
  pathname,
  onSignOut,
  t,
}: {
  children: React.ReactNode;
  isSidebarOpen: boolean;
  setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  displayName: string;
  pathname: string;
  onSignOut: () => void;
  t: ReturnType<typeof useLanguage>["t"];
}) => {
  const { hideAmount, tempShow } = usePrivacy();


  // Clone element to pass a prop. This updates the element reference, which forces React to re-render in-place without remounting!
  const renderedChildren = React.useMemo(() => {
    return React.Children.map(children, child => {
      if (React.isValidElement(child)) {
        return React.cloneElement(child as React.ReactElement<Record<string, unknown>>, { hideAmount, tempShow });
      }
      return child;
    });
  }, [children, hideAmount, tempShow]);

  return (
    <div className="min-h-screen bg-[#FFFBEB]">
      <aside
        className={`hidden md:flex fixed inset-y-0 left-0 z-30 w-[225px] border-r border-note-yellow/20 bg-white/90 flex-col overflow-y-auto transition-transform duration-300 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-4 py-5 border-b border-note-yellow/20">
          <div className="flex items-center gap-3">
            <Image
              src="/MA6.png"
              alt={t.dashboard.shell.logoAlt}
              width={56}
              height={56}
              className="h-14 w-14 object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="text-2xl font-bold text-ink-black truncate">{t.dashboard.shell.appName}</p>
              <p className="text-sm text-pencil-gray truncate">{t.dashboard.shell.hello.replace("{name}", displayName)}</p>
            </div>
          </div>
        </div>

        <nav className="px-2 py-4 space-y-1">
          {navItems.map((item) => {
            const active = isActive(pathname, null, item.href);
            const placeholder = isPlaceholderNav(item.href);

            let itemClass = "";
            let iconClass = "";

            if (item.isImportant) {
              if (active) {
                itemClass = "bg-amber-100/90 text-[#B45309] font-bold shadow-xs border-l-4 border-[#D97706]";
                iconClass = "text-[#D97706]";
              } else {
                itemClass = "text-amber-950 font-semibold bg-amber-50/60 hover:bg-amber-100/80 hover:text-[#B45309]";
                iconClass = "text-[#D97706]";
              }
            } else {
              if (active) {
                itemClass = "bg-slate-100 text-slate-900 font-semibold border-l-4 border-slate-400";
                iconClass = "text-slate-700";
              } else if (placeholder) {
                itemClass = "text-pencil-gray/40 cursor-default";
                iconClass = "text-pencil-gray/30";
              } else {
                itemClass = "text-pencil-gray font-normal hover:bg-slate-100/60 hover:text-ink-black";
                iconClass = "text-pencil-gray/70";
              }
            }

            return (
              <Link
                key={String(item.key)}
                href={item.href}
                scroll={false}
                data-testid={item.testId}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${itemClass}`}
              >
                <span className={iconClass}>{item.icon}</span>
                <span className="flex-1">{t.nav[item.key]}</span>
                {placeholder ? (
                  <span className="ml-auto text-[10px] rounded-full bg-pencil-gray/10 px-1.5 py-0.5 text-pencil-gray/60">{t.common.soon}</span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto p-3">
          <button
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-ink-black hover:bg-note-yellow/10"
          >
            <LogOut className="h-4 w-4" />
            {t.dashboard.shell.signOut}
          </button>
        </div>
      </aside>

      <div className={`min-h-screen transition-all duration-300 ${isSidebarOpen ? "md:ml-[225px]" : "ml-0"}`}>
        <header className="sticky top-0 z-20 h-14 border-b border-note-yellow/20 bg-[#FFFBEB]/95 backdrop-blur hidden md:flex items-center px-4 md:px-6 justify-between md:justify-start">
          <button
            type="button"
            aria-label={isSidebarOpen ? t.a11y.closeSidebar : t.a11y.openSidebar}
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            className="hidden md:block rounded-md p-1.5 text-ink-black transition-colors hover:bg-note-yellow/20 cursor-pointer"
          >
            <PanelLeft className="h-5 w-5" />
          </button>

          <PrivacyQuickToggle />
        </header>
        <MobileTopBar />
        <main className="px-4 pt-1 pb-[calc(96px+env(safe-area-inset-bottom))] md:p-6 md:pb-6">{renderedChildren}</main>
      </div>

      <MobileBottomNav />
      <MobileMoreSheet />
      <QuickEntrySheet />

      {/* On phones, keep toasts above the fixed bottom nav (64px + border + home bar). */}
      <Toaster />
    </div>
  );
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [displayName, setDisplayName] = React.useState("User");
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const { t } = useLanguage();
  usePresence();
  const handleSignOut = React.useCallback(() => {
    logout()
      .catch(() => undefined)
      .then(() => {
        router.replace("/login");
      });
  }, [router]);

  React.useEffect(() => {
    getProfile().then(data => {
      if (data.isAdmin) {
        router.replace("/admin");
        return;
      }
      setDisplayName(data.name || data.username || "User");
    }).catch(() => {
      setDisplayName("User");
    });

    const handleProfileUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail?.username) {
        setDisplayName(customEvent.detail.username);
      }
    };

    window.addEventListener('profileUpdated', handleProfileUpdate);
    return () => window.removeEventListener('profileUpdated', handleProfileUpdate);
  }, [router]);

  React.useEffect(() => {
    let isMounted = true;
    let isRefreshing = false;
    let hasRedirected = false;

    const handleExpiredSession = () => {
      if (!isMounted || hasRedirected) return;

      hasRedirected = true;
      logout()
        .catch(() => undefined)
        .then(() => {
          if (isMounted) {
            router.replace("/login");
          }
        });
    };

    const renewSession = () => {
      if (isRefreshing || hasRedirected) return;

      isRefreshing = true;
      getProfile()
        .then(data => {
          if (data.isAdmin) {
            router.replace("/admin");
          }
        })
        .catch(() => {
          handleExpiredSession();
        })
        .finally(() => {
          isRefreshing = false;
        });
    };

    const intervalId = window.setInterval(renewSession, SESSION_REFRESH_INTERVAL_MS);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, [router]);

  return (
    <PrivacyProvider>
      <MobileChromeProvider>
        <DashboardLayoutContent
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          displayName={displayName}
          pathname={pathname}
          onSignOut={handleSignOut}
          t={t}
        >
          {children}
        </DashboardLayoutContent>
      </MobileChromeProvider>
    </PrivacyProvider>
  );
}
