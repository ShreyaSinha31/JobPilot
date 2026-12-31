import Link from "next/link";
import { BriefcaseBusiness, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footerText: string;
  footerLinkText: string;
  footerLink: string;
}

const HIGHLIGHTS = [
  "Track every application from wishlist to offer in table or Kanban view.",
  "Keep interview rounds, notes, and recruiter follow-ups organized.",
  "Manage resume versions securely and analyze real conversion metrics.",
];

export default function AuthLayout({
  title,
  subtitle,
  children,
  footerText,
  footerLinkText,
  footerLink,
}: AuthLayoutProps) {
  return (
    <main className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl grid lg:grid-cols-12 bg-white rounded-xl border border-[#DCE3EB] shadow-[0_1px_3px_rgba(23,43,77,0.06)] overflow-hidden">
        {/* Left brand panel */}
        <section className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#F7F8FA] border-r border-[#DCE3EB] p-10">
          <Link href="/login" className="flex items-center gap-2.5 w-fit">
            <div className="bg-[#3F6F68] text-white p-2 rounded-lg">
              <BriefcaseBusiness size={20} strokeWidth={2} />
            </div>
            <span className="text-lg font-semibold tracking-tight text-[#172B4D]">
              JobPilot
            </span>
          </Link>

          <div className="space-y-6 my-10">
            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wider text-[#3F6F68]">
                Career Operations Workspace
              </p>
              <h1 className="text-2xl font-semibold leading-snug tracking-tight text-[#172B4D]">
                Your entire job search. One intelligent workspace.
              </h1>
              <p className="text-sm text-[#526174] leading-6">
                A calm, structured CRM built for active job seekers who want
                clarity across applications, interviews, and resumes.
              </p>
            </div>

            <ul className="space-y-3 pt-2 border-t border-[#DCE3EB]">
              {HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#526174]">
                  <CheckCircle2
                    size={16}
                    className="text-[#3F6F68] shrink-0 mt-0.5"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-[#8793A3]">
            &copy; {new Date().getFullYear()} JobPilot. Private by design.
          </p>
        </section>

        {/* Right form panel */}
        <section className="lg:col-span-7 flex flex-col justify-center p-6 sm:p-10 lg:p-12 bg-white">
          <Link href="/login" className="flex items-center gap-2 mb-8 lg:hidden w-fit">
            <div className="bg-[#3F6F68] text-white p-1.5 rounded-lg">
              <BriefcaseBusiness size={18} strokeWidth={2} />
            </div>
            <span className="text-base font-semibold tracking-tight text-[#172B4D]">
              JobPilot
            </span>
          </Link>

          <div className="w-full max-w-md mx-auto">
            <div className="mb-7">
              <h2 className="text-2xl font-semibold tracking-tight text-[#172B4D]">
                {title}
              </h2>
              <p className="text-sm text-[#526174] mt-1.5">{subtitle}</p>
            </div>

            {children}

            <p className="text-center text-sm text-[#526174] mt-7">
              {footerText}{" "}
              <Link
                href={footerLink}
                className="font-medium text-[#3F6F68] hover:text-[#315A54] hover:underline"
              >
                {footerLinkText}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
