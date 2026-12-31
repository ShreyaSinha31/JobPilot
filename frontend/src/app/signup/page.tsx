
import AuthLayout from "@/components/auth/AuthLayout";
import SignupForm from "@/components/auth/SignupForm";

export default function SignupPage() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start organizing your job search with JobPilot."
      footerText="Already have an account?"
      footerLinkText="Sign in"
      footerLink="/login"
    >
      <SignupForm />
    </AuthLayout>
  );
}
