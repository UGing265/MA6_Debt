"use client"

import type { CSSProperties, ReactNode } from "react"
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { useIsMobile } from "@/hooks/useIsMobile"
import { cn } from "@/lib/utils"

const badge = (tone: string, icon: ReactNode) => (
  <span className={cn("grid size-7 place-items-center rounded-full", tone)}>{icon}</span>
)

const neutral = "bg-note-yellow-soft text-amber-ink"

// Sonner asks for !important on its own styled parts. The toast is a white pill that fits its content:
// centered by auto margins on phones (so swipe and stack transforms keep it centered), right aligned on desktop.
const toast = [
  "!min-h-12 !w-fit !max-w-[calc(100%-32px)] md:!max-w-[380px] max-md:!left-0 max-md:!right-0 max-md:!mx-auto",
  "!items-center !gap-3 !rounded-3xl !border-0 !bg-white !py-2 !pl-3 !pr-5",
  "!text-[15px] !font-semibold !text-ink-black !shadow-[0_8px_24px_rgba(31,41,55,0.16)]",
  // Plain toast.message has no icon and no data-type: draw the neutral badge.
  "not-data-[type]:before:grid not-data-[type]:before:size-7 not-data-[type]:before:shrink-0 not-data-[type]:before:place-items-center",
  "not-data-[type]:before:rounded-full not-data-[type]:before:bg-note-yellow-soft not-data-[type]:before:text-amber-ink",
  "not-data-[type]:before:font-bold not-data-[type]:before:content-['i']",
].join(" ")

const Toaster = (props: ToasterProps) => {
  const isMobile = useIsMobile()
  // Phone side offsets stay 0: sonner shifts the full width toaster by them, the 16px margins come from max-w and auto margins.
  const offset = isMobile
    ? { top: "calc(12px + env(safe-area-inset-top, 0px))", left: 0, right: 0 }
    : { top: 64, right: 24 }

  return (
    <Sonner
      theme="light"
      position={isMobile ? "top-center" : "top-right"}
      offset={offset}
      mobileOffset={offset}
      visibleToasts={2}
      // Sonner has no per type duration; one value keeps every call site untouched.
      duration={3500}
      className="toaster group"
      icons={{
        success: badge("bg-mint-soft text-money-green", <CircleCheckIcon className="size-4" />),
        error: badge("bg-support-red/10 text-support-red", <OctagonXIcon className="size-4" />),
        info: badge(neutral, <InfoIcon className="size-4" />),
        warning: badge(neutral, <TriangleAlertIcon className="size-4" />),
        loading: badge(neutral, <Loader2Icon className="size-4 animate-spin" />),
      }}
      toastOptions={{
        classNames: {
          toast,
          title: "!text-[15px] !font-semibold !leading-snug",
          icon: "!m-0 !size-7 !justify-center",
          actionButton:
            "!ml-2 !h-11 !min-w-11 !rounded-full !bg-transparent !px-3 !text-[15px] !font-bold !text-amber-ink hover:!bg-note-yellow-soft focus-visible:!outline-2 focus-visible:!outline-amber-ink",
        },
      }}
      style={{ fontFamily: "inherit", "--width": "380px" } as CSSProperties}
      {...props}
    />
  )
}

export { Toaster }
