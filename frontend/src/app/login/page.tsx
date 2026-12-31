import { Suspense } from "react";
import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue managing your job search."
      footerText="Don't have an account?"
      footerLinkText="Create an account"
      footerLink="/signup"
    >
      <Suspense
        fallback={
          <div className="space-y-4 animate-pulse">
            <div className="h-10 rounded-lg bg-[#F0F2F5]" />
            <div className="h-10 rounded-lg bg-[#F0F2F5]" />
            <div className="h-10 rounded-lg bg-[#E8EFED]" />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
