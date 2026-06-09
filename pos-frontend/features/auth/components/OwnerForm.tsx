"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { User, Mail, Lock, AlertCircle, CheckCircle2, UserPlus } from "lucide-react";
import { userService } from "../../../services/user";

export function OwnerForm() {
  const queryClient = useQueryClient();

  // Form Fields
  const [username, setUsername] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  // UI States
  const [success, setSuccess] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [validationErrors, setValidationErrors] = React.useState<{
    username?: string;
    password?: string;
  }>({});

  // TanStack Query Mutation
  const createOwnerMutation = useMutation({
    mutationFn: userService.createOwner,
    onSuccess: () => {
      setSuccess(true);
      setError(null);
      setUsername("");
      setEmail("");
      setPassword("");
      // Invalidate the owners query cache to refresh the right-side table automatically
      queryClient.invalidateQueries({ queryKey: ["owners"] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Failed to create store owner";
      setError(Array.isArray(msg) ? msg[0] : msg);
      setSuccess(false);
    },
  });

  const validate = () => {
    const errors: typeof validationErrors = {};
    if (!username.trim()) {
      errors.username = "Username is required";
    }
    if (!password) {
      errors.password = "Password is required";
    } else if (password.length < 4) {
      errors.password = "Password must be at least 4 characters";
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setValidationErrors({});

    if (!validate()) return;

    createOwnerMutation.mutate({
      username: username.trim(),
      email: email.trim() || undefined,
      password,
    });
  };

  const isLoading = createOwnerMutation.isPending;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground select-none">
          Add New Owner
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Create a new store owner account.
        </p>
      </div>

      {success && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">Success</span>
            Owner account has been successfully created.
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm animate-in fade-in">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">Error</span>
            {error}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Username */}
        <div className="space-y-1.5">
          <label htmlFor="owner-username" className="text-xs font-semibold text-muted-foreground select-none">
            Username
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
              <User className="w-4 h-4" />
            </span>
            <input
              id="owner-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isLoading}
              placeholder="Enter owner username"
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                validationErrors.username
                  ? "border-destructive focus:ring-destructive/30"
                  : "border-border focus:ring-ring/10"
              }`}
            />
          </div>
          {validationErrors.username && (
            <p className="text-xs text-destructive flex items-center gap-1.5 mt-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {validationErrors.username}
            </p>
          )}
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <label htmlFor="owner-email" className="text-xs font-semibold text-muted-foreground select-none">
            Email Address (Optional)
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
              <Mail className="w-4 h-4" />
            </span>
            <input
              id="owner-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              placeholder="owner@example.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring/10"
            />
          </div>
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <label htmlFor="owner-password" className="text-xs font-semibold text-muted-foreground select-none">
            Password
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
              <Lock className="w-4 h-4" />
            </span>
            <input
              id="owner-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              placeholder="••••••••"
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                validationErrors.password
                  ? "border-destructive focus:ring-destructive/30"
                  : "border-border focus:ring-ring/10"
              }`}
            />
          </div>
          {validationErrors.password && (
            <p className="text-xs text-destructive flex items-center gap-1.5 mt-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {validationErrors.password}
            </p>
          )}
        </div>

        {/* Action button */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-98 transition-theme cursor-pointer disabled:opacity-50 mt-6 shadow-xs"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
              <span>Provisioning...</span>
            </>
          ) : (
            <>
              <UserPlus className="w-4 h-4" />
              <span>Create Owner Account</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
