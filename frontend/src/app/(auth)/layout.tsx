"use client";

import React from 'react';
import Link from 'next/link';
import { Toaster } from '@/components/ui/sonner';
import { useLanguage } from '@/context/LanguageContext';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useLanguage();

  return (
    <div
      className="flex min-h-dvh flex-col font-quicksand md:relative md:min-h-screen md:items-center md:justify-center md:p-4"
      style={{ backgroundColor: '#FFFBEB' }}
    >
      {/* Brand Logo & Slogan Header pushed higher up (md+ only; phones render their own brand block) */}
      <div className="hidden md:absolute md:top-10 md:flex md:flex-col md:items-center">
        <Link href="/" className="flex flex-col items-center group cursor-pointer">
          <img
            src="/MA6.png"
            alt="MA6 Debt Logo"
            className="h-30 w-30 sm:h-30 sm:w-30 object-contain transition-transform duration-200 group-hover:scale-105"
          />
          <span className="text-xs sm:text-sm font-semibold text-pencil-gray tracking-wide font-quicksand group-hover:text-ink-black transition-colors">
            {t.auth.layout.tagline}
          </span>
        </Link>
      </div>

      {/* Centered Auth Form Card */}
      <div className="w-full md:z-10 md:mt-16 md:max-w-md md:rounded-2xl md:border md:border-[rgba(31,41,55,0.12)] md:bg-[#FFFDF5] md:p-8 md:shadow-lg">
        {children}
      </div>
      <Toaster />
    </div>
  );
}
