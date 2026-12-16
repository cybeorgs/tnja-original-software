"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogIn, UserPlus } from "lucide-react";
import { dashboardHref } from "@/lib/dashboardHref";

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

const TAB = "flex flex-1 flex-col items-center justify-center gap-1 min-h-[52px] rounded-2xl text-sm font-bold transition-transform active:scale-95";
const PRIMARY = "bg-gradient-to-b from-brand-orange-light to-brand-orange text-white";

/**
 * Login and Register at the bottom of the screen on phones and tablets, where the header has no room for them.
 * Sticky rather than fixed, so it never covers the end of the page.
 */
const MobileTabBar = () => {
  const pathname = usePathname();
  const loggedIn = useSyncExternalStore(subscribe, () => !!localStorage.getItem("token"), () => false);

  // Not needed once inside the dashboard, or already logging in or registering
  if (["/dashboard", "/login", "/register"].some((path) => pathname?.startsWith(path))) return null;

  return (
    <nav
      aria-label="Account"
      className="lg:hidden sticky bottom-0 z-40 flex gap-2 bg-white border-t border-slate-200 px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(0,0,0,0.08)]"
    >
      {loggedIn ? (
        <Link href={dashboardHref(localStorage.getItem("userRole"), localStorage.getItem("userStatus"))} className={`${TAB} ${PRIMARY}`}>
          <LayoutDashboard size={20} /> My Dashboard
        </Link>
      ) : (
        <>
          <Link href="/login" className={`${TAB} text-slate-800 hover:bg-slate-50`}>
            <LogIn size={20} /> Login
          </Link>
          <Link href="/register" className={`${TAB} ${PRIMARY}`}>
            <UserPlus size={20} /> Register Now
          </Link>
        </>
      )}
    </nav>
  );
};

export default MobileTabBar;
