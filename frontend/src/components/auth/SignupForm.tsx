"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { User, Mail, Lock, Eye, EyeOff, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Name must contain at least 2 characters"),
    email: z.string().trim().email("Please enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must contain at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type SignupFormData = z.infer<typeof signupSchema>;

export default function SignupForm() {
  const router = useRouter();
  const { signup } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (data: SignupFormData) => {
    setMessage("");
    setIsSuccess(false);

    try {
      await signup(data.name, data.email, data.password);
      setIsSuccess(true);
      setMessage("Account created successfully! Redirecting to sign in...");
      router.push("/login?registered=true");
    } catch (error) {
      setIsSuccess(false);
      if (error instanceof ApiError) {
        setMessage(error.message);
      } else {
        setMessage("Unable to connect to the server. Please try again.");
      }
    }
  };

  const inputClass =
    "w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border border-[#DCE3EB] bg-white text-[#172B4D] placeholder:text-[#8793A3] outline-none focus:border-[#3F6F68] focus:ring-2 focus:ring-[#3F6F68]/15 transition";

  const passwordInputClass =
    "w-full pl-10 pr-10 py-2.5 text-sm rounded-lg border border-[#DCE3EB] bg-white text-[#172B4D] placeholder:text-[#8793A3] outline-none focus:border-[#3F6F68] focus:ring-2 focus:ring-[#3F6F68]/15 transition";

  const labelClass = "block text-sm font-medium text-[#172B4D] mb-1.5";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {message && (
        <div
          role={isSuccess ? "status" : "alert"}
          className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm ${
            isSuccess
              ? "border-[#B8D8D2] bg-[#E8EFED] text-[#244742]"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {isSuccess ? (
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          ) : (
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
          )}
          <span>{message}</span>
        </div>
      )}

      {/* Full name */}
      <div>
        <label htmlFor="signup-name" className={labelClass}>
          Full name
        </label>
        <div className="relative">
          <User
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8793A3]"
            size={17}
          />
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            placeholder="Enter your full name"
            {...register("name")}
            className={inputClass}
          />
        </div>
        {errors.name && (
          <p className="text-red-600 text-xs mt-1">{errors.name.message}</p>
        )}
      </div>

      {/* Email */}
      <div>
        <label htmlFor="signup-email" className={labelClass}>
          Email address
        </label>
        <div className="relative">
          <Mail
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8793A3]"
            size={17}
          />
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...register("email")}
            className={inputClass}
          />
        </div>
        {errors.email && (
          <p className="text-red-600 text-xs mt-1">{errors.email.message}</p>
        )}
      </div>

      {/* Password */}
      <div>
        <label htmlFor="signup-password" className={labelClass}>
          Password
        </label>
        <div className="relative">
          <Lock
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8793A3]"
            size={17}
          />
          <input
            id="signup-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            {...register("password")}
            className={passwordInputClass}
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

      {/* Confirm password */}
      <div>
        <label htmlFor="signup-confirm-password" className={labelClass}>
          Confirm password
        </label>
        <div className="relative">
          <Lock
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8793A3]"
            size={17}
          />
          <input
            id="signup-confirm-password"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            {...register("confirmPassword")}
            className={passwordInputClass}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8793A3] hover:text-[#526174]"
            aria-label={showConfirmPassword ? "Hide password" : "Show password"}
          >
            {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
        {errors.confirmPassword && (
          <p className="text-red-600 text-xs mt-1">{errors.confirmPassword.message}</p>
        )}
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full flex items-center justify-center gap-2 bg-[#3F6F68] hover:bg-[#315A54] text-white text-sm font-medium py-2.5 rounded-lg transition disabled:opacity-60 cursor-pointer"
      >
        {isSubmitting && <Loader2 size={16} className="animate-spin" />}
        {isSubmitting ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}
