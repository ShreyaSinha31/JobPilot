"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Mail, Lock, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isAuthenticated, isLoading } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState(() =>
    searchParams.get("registered") === "true"
      ? "Account created successfully. Please sign in to continue."
      : ""
  );

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      const next = searchParams.get("next");
      const safeTarget =
        next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
      router.replace(safeTarget);
    }
  }, [isAuthenticated, isLoading, router, searchParams]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    setErrorMessage("");
    setInfoMessage("");

    try {
      await login(data.email, data.password);
      const next = searchParams.get("next");
      const safeTarget =
        next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
      router.push(safeTarget);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to sign in right now. Please try again.");
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {infoMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-[#B8D8D2] bg-[#E8EFED] px-3.5 py-2.5 text-sm text-[#244742]"
        >
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          <span>{infoMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Email field */}
      <div>
        <label
          htmlFor="login-email"
          className="block text-sm font-medium text-[#172B4D] mb-1.5"
        >
          Email address
        </label>
        <div className="relative">
          <Mail
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8793A3]"
            size={17}
          />
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...register("email")}
            className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border border-[#DCE3EB] bg-white text-[#172B4D] placeholder:text-[#8793A3] outline-none focus:border-[#3F6F68] focus:ring-2 focus:ring-[#3F6F68]/15 transition"
          />
        </div>
        {errors.email && (
          <p className="text-red-600 text-xs mt-1">{errors.email.message}</p>
        )}
      </div>

      {/* Password field */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="login-password"
            className="text-sm font-medium text-[#172B4D]"
          >
            Password
          </label>
          <button
            type="button"
            className="text-xs font-medium text-[#3F6F68] hover:text-[#315A54] hover:underline"
            onClick={() => {
              setErrorMessage("");
              setInfoMessage(
                "Self-service email password reset will be available once transactional email is configured."
              );
            }}
          >
            Forgot password?
          </button>
        </div>

        <div className="relative">
          <Lock
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8793A3]"
            size={17}
          />
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            {...register("password")}
            className="w-full pl-10 pr-10 py-2.5 text-sm rounded-lg border border-[#DCE3EB] bg-white text-[#172B4D] placeholder:text-[#8793A3] outline-none focus:border-[#3F6F68] focus:ring-2 focus:ring-[#3F6F68]/15 transition"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8793A3] hover:text-[#526174]"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
        {errors.password && (
          <p className="text-red-600 text-xs mt-1">{errors.password.message}</p>
        )}
      </div>

      {/* Submit button */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full flex items-center justify-center gap-2 bg-[#3F6F68] hover:bg-[#315A54] text-white text-sm font-medium py-2.5 rounded-lg transition disabled:opacity-60 cursor-pointer"
      >
        {isSubmitting && <Loader2 size={16} className="animate-spin" />}
        {isSubmitting ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
