"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, LogOut, Trash2 } from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import type { User, UserPreferences, WorkMode } from "@/types";

export default function SettingsPage() {
  const router = useRouter();
  const { user, setUser, logout } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [emailConfigured, setEmailConfigured] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<{
      success: boolean;
      user: User;
      preferences: UserPreferences;
      emailDeliveryConfigured: boolean;
    }>("/api/settings")
      .then((res) => {
        if (!active) return;
        setName(res.user.name);
        setPreferences(res.preferences);
        setEmailConfigured(res.emailDeliveryConfigured);
      })
      .catch(() => {
        if (active) setError("Could not load settings.");
      });
    return () => {
      active = false;
    };
  }, []);

  const flashSuccess = (msg: string) => {
    setError("");
    setMessage(msg);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ success: boolean; user: User; message: string }>(
        "/api/settings/profile",
        { method: "PATCH", body: { name } }
      );
      setUser(res.user);
      flashSuccess(res.message);
    } catch (err) {
      setMessage("");
      setError(err instanceof ApiError ? err.message : "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      setError("New passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      const res = await apiRequest<{ success: boolean; message: string }>(
        "/api/settings/password",
        { method: "POST", body: { currentPassword, newPassword } }
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      flashSuccess(res.message);
    } catch (err) {
      setMessage("");
      setError(err instanceof ApiError ? err.message : "Password change failed.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!preferences) return;
    setSavingPrefs(true);
    try {
      const res = await apiRequest<{
        success: boolean;
        preferences: UserPreferences;
        message: string;
      }>("/api/settings/preferences", {
        method: "PATCH",
        body: {
          inAppRemindersEnabled: preferences.inAppRemindersEnabled,
          emailRemindersEnabled: preferences.emailRemindersEnabled,
          followUpDefaultDays: preferences.followUpDefaultDays,
          defaultWorkMode: preferences.defaultWorkMode,
          weeklyGoal: preferences.weeklyGoal,
          targetRole: preferences.targetRole,
          timezone: preferences.timezone,
        },
      });
      setPreferences(res.preferences);
      flashSuccess(res.message);
    } catch (err) {
      setMessage("");
      setError(err instanceof ApiError ? err.message : "Failed to save preferences.");
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleting(true);
    try {
      await apiRequest("/api/settings/account", {
        method: "DELETE",
        body: { password: deletePassword },
      });
      setUser(null);
      router.push("/login");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Account deletion failed.");
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const inputClass =
    "w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] bg-white text-[#172B4D] outline-none focus:border-[#3F6F68] focus:ring-2 focus:ring-[#3F6F68]/15";

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Settings"
        description="Manage your profile, security, notification preferences, and account."
      />

      {message && (
        <div
          role="status"
          className="mb-5 flex items-center gap-2 rounded-lg border border-[#B8D8D2] bg-[#E8EFED] px-4 py-2.5 text-sm text-[#244742]"
        >
          <CheckCircle2 size={16} />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
        >
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-5">
        {/* Profile */}
        <section className="bg-white rounded-xl border border-[#DCE3EB] p-6">
          <h2 className="text-sm font-semibold text-[#172B4D] mb-4">Profile</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#526174] mb-1">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526174] mb-1">
                  Email address
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ""}
                  className={`${inputClass} bg-[#F7F8FA] text-[#8793A3]`}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white disabled:opacity-60 cursor-pointer"
            >
              {savingProfile && <Loader2 size={14} className="animate-spin" />}
              Save profile
            </button>
          </form>
        </section>

        {/* Preferences */}
        {preferences && (
          <section className="bg-white rounded-xl border border-[#DCE3EB] p-6">
            <h2 className="text-sm font-semibold text-[#172B4D] mb-4">
              Preferences &amp; Notifications
            </h2>
            <form onSubmit={handleSavePreferences} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#526174] mb-1">
                    Target role
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Full-Stack Engineer"
                    value={preferences.targetRole || ""}
                    onChange={(e) =>
                      setPreferences({ ...preferences, targetRole: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526174] mb-1">
                    Preferred work mode
                  </label>
                  <select
                    value={preferences.defaultWorkMode || ""}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        defaultWorkMode: (e.target.value || null) as WorkMode | null,
                      })
                    }
                    className={inputClass}
                  >
                    <option value="">No preference</option>
                    <option value="REMOTE">Remote</option>
                    <option value="HYBRID">Hybrid</option>
                    <option value="ONSITE">On-site</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#526174] mb-1">
                    Weekly application goal
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={preferences.weeklyGoal}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        weeklyGoal: Number(e.target.value) || 10,
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526174] mb-1">
                    Default follow-up interval (days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={preferences.followUpDefaultDays}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        followUpDefaultDays: Number(e.target.value) || 7,
                      })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#EDF1F5]">
                <label className="flex items-center gap-2.5 text-sm text-[#172B4D]">
                  <input
                    type="checkbox"
                    checked={preferences.inAppRemindersEnabled}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        inAppRemindersEnabled: e.target.checked,
                      })
                    }
                    className="accent-[#3F6F68]"
                  />
                  Enable in-app interview and follow-up notifications
                </label>

                <label className="flex items-start gap-2.5 text-sm text-[#526174]">
                  <input
                    type="checkbox"
                    checked={preferences.emailRemindersEnabled}
                    disabled={!emailConfigured}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        emailRemindersEnabled: e.target.checked,
                      })
                    }
                    className="mt-1 accent-[#3F6F68]"
                  />
                  <span>
                    Email reminders{" "}
                    {!emailConfigured && (
                      <span className="block text-xs text-[#8793A3]">
                        External email delivery is not configured in this environment.
                      </span>
                    )}
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={savingPrefs}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white disabled:opacity-60 cursor-pointer"
              >
                {savingPrefs && <Loader2 size={14} className="animate-spin" />}
                Save preferences
              </button>
            </form>
          </section>
        )}

        {/* Password */}
        <section className="bg-white rounded-xl border border-[#DCE3EB] p-6">
          <h2 className="text-sm font-semibold text-[#172B4D] mb-4">
            Change Password
          </h2>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Current password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#526174] mb-1">
                  New password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526174] mb-1">
                  Confirm new password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-[#DCE3EB] text-[#172B4D] hover:bg-[#F7F8FA] disabled:opacity-60 cursor-pointer"
            >
              {savingPassword && <Loader2 size={14} className="animate-spin" />}
              Update password
            </button>
          </form>
        </section>

        {/* Session & Danger Zone */}
        <section className="bg-white rounded-xl border border-[#DCE3EB] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#172B4D]">Session</h2>
            <p className="text-xs text-[#526174] mt-0.5">
              Sign out from your current browser session.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-[#DCE3EB] text-[#172B4D] hover:bg-[#F7F8FA] cursor-pointer"
          >
            <LogOut size={15} /> Sign out
          </button>
        </section>

        <section className="bg-white rounded-xl border border-red-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-red-700">Delete Account</h2>
            <p className="text-xs text-[#526174] mt-0.5">
              Permanently remove your account, applications, interviews, reminders,
              and private resumes. This action cannot be undone.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeletePassword("");
              setDeleteOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white shrink-0 cursor-pointer"
          >
            <Trash2 size={15} /> Delete account
          </button>
        </section>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Confirm account deletion"
        description="Enter your password to permanently delete your JobPilot account."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <input
            type="password"
            required
            placeholder="Your current password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            className={inputClass}
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteOpen(false)}
              className="px-3.5 py-2 text-sm rounded-lg border border-[#DCE3EB]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={deleting}
              className="px-3.5 py-2 text-sm font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-60 cursor-pointer"
            >
              {deleting ? "Deleting..." : "Permanently delete"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
