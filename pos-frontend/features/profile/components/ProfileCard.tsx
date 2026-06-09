"use client";

import * as React from "react";
import { User, Mail, Shield, Building, Calendar, LogOut, Edit2, Check, X, Key, ShieldAlert } from "lucide-react";
import { UserProfileResponse } from "../../../services/types";
import { authService } from "../../../services/auth";
import { userService } from "../../../services/user";

interface ProfileCardProps {
  initialProfile: UserProfileResponse;
  onRefresh: () => void;
}

export function ProfileCard({ initialProfile, onRefresh }: ProfileCardProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [profile, setProfile] = React.useState(initialProfile);
  
  // Edit Form Fields
  const [username, setUsername] = React.useState(profile.username || "");
  const [email, setEmail] = React.useState(profile.email || "");
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [password, setPassword] = React.useState("");
  
  // UX States
  const [isSaving, setIsSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  // Sync state if initialProfile changes
  React.useEffect(() => {
    setProfile(initialProfile);
    setUsername(initialProfile.username || "");
    setEmail(initialProfile.email || "");
  }, [initialProfile]);

  const handleLogout = () => {
    authService.logout();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!username.trim()) {
      setError("Username cannot be empty");
      return;
    }

    setIsSaving(true);
    try {
      const updateData: any = {};
      if (username !== profile.username) updateData.username = username;
      if (email !== profile.email) updateData.email = email;
      
      if (password) {
        if (!currentPassword) {
          setError("Current password is required to change password");
          setIsSaving(false);
          return;
        }
        updateData.password = password;
        updateData.currentPassword = currentPassword;
      }

      if (Object.keys(updateData).length === 0) {
        setIsEditing(false);
        setIsSaving(false);
        return;
      }

      const updated = await userService.updateProfile(updateData);
      setProfile(updated);
      setIsEditing(false);
      setSuccessMsg("Profile updated successfully!");
      setCurrentPassword("");
      setPassword("");
      
      // Update local storage user metadata if username changed
      const localUser = authService.getCurrentUser();
      if (localUser) {
        localUser.username = updated.username;
        localStorage.setItem("user", JSON.stringify(localUser));
      }
      onRefresh();
    } catch (err: any) {
      const msg = err.response?.data?.message || "Failed to update profile";
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role?.toUpperCase()) {
      case "SUPER_ADMIN":
        return "bg-purple-100/80 text-purple-700 border-purple-200 dark:bg-purple-950/30 dark:text-purple-400 dark:border-purple-900/30";
      case "OWNER":
        return "bg-emerald-100/80 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/30";
      case "LABOR":
        return "bg-sky-100/80 text-sky-700 border-sky-200 dark:bg-sky-950/30 dark:text-sky-400 dark:border-sky-900/30";
      default:
        return "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700/50";
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return "U";
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="w-full max-w-2xl rounded-2xl bg-card border border-border shadow-xs p-8 transition-theme relative overflow-hidden">
      {/* Visual background decoration */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-[radial-gradient(circle_at_top_right,_var(--color-secondary),_transparent_60%)] pointer-events-none opacity-40" />

      {/* Header Profile Section */}
      <div className="flex flex-col items-center sm:flex-row sm:items-start gap-6 pb-6 border-b border-border mb-8">
        <div className="w-20 h-20 rounded-2xl bg-primary/5 dark:bg-primary/10 border border-border flex items-center justify-center shrink-0 shadow-inner">
          <span className="text-3xl font-semibold tracking-wide text-primary">
            {getInitials(profile.username)}
          </span>
        </div>

        <div className="flex-1 text-center sm:text-left mt-2">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-center sm:justify-start mb-1.5">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              {profile.username}
            </h2>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border self-center ${getRoleBadge(profile.role)}`}>
              {profile.role}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">{profile.email || "No email linked"}</p>
        </div>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2.5 p-4 mb-6 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm animate-in fade-in duration-300">
          <Check className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 p-4 mb-6 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm animate-in fade-in duration-300">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!isEditing ? (
        /* ================== VIEW MODE ================== */
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">
              Account Details
            </h3>
            <button
              onClick={() => {
                setError(null);
                setSuccessMsg(null);
                setIsEditing(true);
              }}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:opacity-80 active:scale-95 transition-theme cursor-pointer"
            >
              <Edit2 className="w-4 h-4" />
              Edit Profile
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Username */}
            <div className="p-4 rounded-xl border border-border/40 bg-secondary/10 hover:bg-secondary/20 transition-theme flex items-start gap-3.5">
              <User className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground font-medium">Username</span>
                <p className="text-sm font-semibold text-foreground">{profile.username}</p>
              </div>
            </div>

            {/* Email */}
            <div className="p-4 rounded-xl border border-border/40 bg-secondary/10 hover:bg-secondary/20 transition-theme flex items-start gap-3.5">
              <Mail className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground font-medium">Email Address</span>
                <p className="text-sm font-semibold text-foreground">{profile.email || "N/A"}</p>
              </div>
            </div>

            {/* Role */}
            <div className="p-4 rounded-xl border border-border/40 bg-secondary/10 hover:bg-secondary/20 transition-theme flex items-start gap-3.5">
              <Shield className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground font-medium">System Role</span>
                <p className="text-sm font-semibold text-foreground">{profile.role}</p>
              </div>
            </div>

            {/* Merchant ID */}
            <div className="p-4 rounded-xl border border-border/40 bg-secondary/10 hover:bg-secondary/20 transition-theme flex items-start gap-3.5">
              <Building className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground font-medium">Merchant ID</span>
                <p className="text-sm font-semibold text-foreground">{profile.merchantId || "No merchant linked"}</p>
              </div>
            </div>

            {/* Created At */}
            <div className="p-4 rounded-xl border border-border/40 bg-secondary/10 hover:bg-secondary/20 transition-theme flex items-start gap-3.5">
              <Calendar className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground font-medium">Member Since</span>
                <p className="text-sm font-semibold text-foreground">{formatDate(profile.createdAt)}</p>
              </div>
            </div>

            {/* Updated At */}
            <div className="p-4 rounded-xl border border-border/40 bg-secondary/10 hover:bg-secondary/20 transition-theme flex items-start gap-3.5">
              <Calendar className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground font-medium">Last Updated</span>
                <p className="text-sm font-semibold text-foreground">{formatDate(profile.updatedAt)}</p>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-border flex justify-between gap-4">
            <p className="text-xs text-muted-foreground self-center">
              ID: <code className="font-mono bg-secondary px-1.5 py-0.5 rounded">{profile.id}</code>
            </p>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 py-2.5 px-4 rounded-xl border border-destructive/20 text-destructive bg-destructive/5 hover:bg-destructive/10 active:scale-[0.98] transition-theme cursor-pointer text-sm font-medium"
            >
              <LogOut className="w-4 h-4" />
              Log out
            </button>
          </div>
        </div>
      ) : (
        /* ================== EDIT MODE ================== */
        <form onSubmit={handleSave} className="space-y-5">
          <h3 className="text-sm font-semibold tracking-wider text-muted-foreground uppercase mb-2">
            Edit Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Edit Username */}
            <div className="space-y-1.5">
              <label htmlFor="edit-username" className="text-xs font-semibold text-muted-foreground">
                Username
              </label>
              <input
                id="edit-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isSaving}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring"
              />
            </div>

            {/* Edit Email */}
            <div className="space-y-1.5">
              <label htmlFor="edit-email" className="text-xs font-semibold text-muted-foreground">
                Email Address
              </label>
              <input
                id="edit-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSaving}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          {/* Change Password Sub-section */}
          <div className="p-4 rounded-xl border border-border/80 bg-secondary/10 space-y-4 mt-6">
            <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-muted-foreground" />
              Change Password (Optional)
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="current-pwd" className="text-xs font-semibold text-muted-foreground">
                  Current Password
                </label>
                <input
                  id="current-pwd"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  disabled={isSaving}
                  placeholder="Required if updating password"
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="new-pwd" className="text-xs font-semibold text-muted-foreground">
                  New Password
                </label>
                <input
                  id="new-pwd"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isSaving}
                  placeholder="Min 4 characters"
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-6 border-t border-border flex justify-end gap-3.5">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setUsername(profile.username || "");
                setEmail(profile.email || "");
                setPassword("");
                setCurrentPassword("");
                setIsEditing(false);
              }}
              disabled={isSaving}
              className="inline-flex items-center gap-1 py-2.5 px-4 rounded-xl border border-border bg-card hover:bg-secondary text-foreground active:scale-[0.98] transition-theme cursor-pointer text-sm font-medium"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 py-2.5 px-5 rounded-xl bg-primary text-primary-foreground hover:opacity-90 active:scale-[0.98] transition-theme cursor-pointer text-sm font-medium disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
