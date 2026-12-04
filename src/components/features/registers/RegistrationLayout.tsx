"use client";

import React from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { GiTempleGate, GiWhistle, GiBlackBelt } from "react-icons/gi";
import { FaUsers } from "react-icons/fa";

const ROLES: {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  formTitle: string;
}[] = [
  { label: "Player", href: "/register/player", icon: GiBlackBelt, formTitle: "Player Registration" },
  { label: "Coach", href: "/register/coach", icon: GiWhistle, formTitle: "Coach Registration" },
  { label: "Administrative Member", href: "/register/member", icon: FaUsers, formTitle: "Administrative Member Registration" },
  { label: "Club", href: "/register/club", icon: GiTempleGate, formTitle: "Club Registration" },
];

interface RegistrationLayoutProps {
  children: React.ReactNode;
}

/**
 * Shared shell for the registration pages, rendered from register/layout.tsx so it stays
 * mounted while switching types.
 */
export default function RegistrationLayout({ children }: RegistrationLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const active = ROLES.find((r) => pathname?.startsWith(r.href)) ?? ROLES[0];
  const ActiveIcon = active.icon;

  return (
    <main className="bg-orange-50 min-h-screen pb-20">
      {/* Banner: the title names the form that is open */}
      <section className="relative overflow-hidden bg-[#05080B] text-white">
        <div className="absolute inset-y-0 right-0 w-full md:w-3/5">
          <Image
            src="/images/gallery/gallery-hero.png"
            alt=""
            fill
            priority
            sizes="(min-width: 768px) 60vw, 100vw"
            className="object-cover object-[50%_68%]"
          />
          {/* Fades the photo into the dark background so the title stays readable */}
          <div className="absolute inset-0 bg-[#05080B]/65 md:bg-transparent md:bg-gradient-to-r md:from-[#05080B] md:via-[#05080B]/40 md:to-transparent" />
        </div>
        <div className="relative max-w-[1000px] mx-auto px-4 pt-14 pb-28 md:pt-20 md:pb-32">
          <h1 className="text-3xl md:text-[42px] font-bold tracking-tight leading-tight md:max-w-lg">{active.formTitle}</h1>
          <p className="mt-3 text-base font-medium md:max-w-md">
            Fill in each section below. Fields marked <span className="font-bold">*</span> are required.
          </p>
        </div>
      </section>

      {/* Registration type, overlapping the banner */}
      <div className="max-w-[1000px] mx-auto px-4 -mt-14 mb-8 relative z-10">
        <div className="bg-white border border-orange-200 rounded-2xl shadow-md p-5 sm:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-center gap-3 sm:gap-5">
          <label htmlFor="registration-type" className="text-[19px] font-semibold text-slate-800">
            I am registering as a
          </label>
          <div className="relative w-full sm:w-80">
            <ActiveIcon size={22} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-orange pointer-events-none" />
            <select
              id="registration-type"
              value={active.href}
              onChange={(e) => router.push(e.target.value, { scroll: false })}
              className="w-full pl-12 py-3 bg-orange-50 border-2 border-brand-orange text-[20px] font-semibold text-slate-900 cursor-pointer focus:outline-none focus:ring-4 focus:ring-brand-orange/15"
            >
              {ROLES.map((r) => (
                <option key={r.href} value={r.href}>{r.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* The form fades in whenever the type changes. Every field label in it is 19px. */}
      <motion.div
        key={active.href}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="[&_label]:text-[19px] [&_input]:text-ellipsis"
      >
        {children}
      </motion.div>
    </main>
  );
}
