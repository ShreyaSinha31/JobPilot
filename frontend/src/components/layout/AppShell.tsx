"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Settings,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import NotificationBell from "./NotificationBell";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/applications", label: "My Applications", icon: BriefcaseBusiness },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/resumes", label: "Resumes", icon: FileText },
  { href: "/interview-prep", label: "Interview Prep", icon: MessageSquareText },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const initials = (user?.name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 px-3 py-4 space-y-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive =
          pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
              isActive
                ? "bg-[#E8EFED] text-[#2B524C]"
                : "text-[#526174] hover:text-[#172B4D] hover:bg-[#F7F8FA]"
            }`}
          >
            <Icon
              size={17}
              className={isActive ? "text-[#3F6F68]" : "text-[#8793A3]"}
              strokeWidth={1.9}
            />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] text-[#172B4D]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-white border-r border-[#DCE3EB] sticky top-0 h-screen">
        <div className="h-14 flex items-center gap-2.5 px-5 border-b border-[#DCE3EB]">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="bg-[#3F6F68] text-white p-1.5 rounded-lg">
              <BriefcaseBusiness size={17} strokeWidth={2} />
            </div>
            <span className="text-base font-semibold tracking-tight text-[#172B4D]">
              JobPilot
            </span>
          </Link>
        </div>

        {renderNavLinks()}

        <div className="p-3 border-t border-[#DCE3EB]">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-[#526174] hover:text-red-700 hover:bg-red-50 transition cursor-pointer"
          >
            <LogOut size={17} className="text-[#8793A3]" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#172B4D]/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white border-r border-[#DCE3EB] flex flex-col h-full z-10">
            <div className="h-14 flex items-center justify-between px-4 border-b border-[#DCE3EB]">
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2"
              >
                <div className="bg-[#3F6F68] text-white p-1.5 rounded-lg">
                  <BriefcaseBusiness size={16} strokeWidth={2} />
                </div>
                <span className="text-base font-semibold text-[#172B4D]">
                  JobPilot
                </span>
              </Link>
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-md text-[#526174] hover:bg-[#F7F8FA]"
              >
                <X size={18} />
              </button>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
            <div className="p-3 border-t border-[#DCE3EB]">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-[#526174] hover:text-red-700 hover:bg-red-50 transition"
              >
                <LogOut size={17} />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-[#DCE3EB] sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 rounded-lg text-[#526174] hover:bg-[#F7F8FA]"
            >
              <Menu size={20} />
            </button>
            <span className="text-sm font-medium text-[#526174] truncate hidden sm:inline">
              {NAV_ITEMS.find(
                (i) =>
                  pathname === i.href ||
                  (i.href !== "/dashboard" && pathname.startsWith(`${i.href}/`))
              )?.label || "Workspace"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />
            <Link
              href="/settings"
              className="flex items-center gap-2.5 pl-2 pr-2.5 py-1 rounded-lg hover:bg-[#F7F8FA] transition"
            >
              <div className="w-7 h-7 rounded-full bg-[#E8EFED] border border-[#C2D6D1] text-[#2B524C] text-xs font-semibold flex items-center justify-center">
                {initials}
              </div>
              <div className="hidden md:block leading-tight">
                <p className="text-xs font-medium text-[#172B4D] truncate max-w-[140px]">
                  {user?.name}
                </p>
                <p className="text-[11px] text-[#8793A3] truncate max-w-[140px]">
                  {user?.email}
                </p>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
