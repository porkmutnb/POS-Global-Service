"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { userService } from "../../services/user";
import { authService } from "../../services/auth";
import { UserProfileResponse } from "../../services/types";
import { ProfileCard } from "../../features/profile/components/ProfileCard";
import { ProfileSkeleton } from "../../features/profile/components/ProfileSkeleton";
import { ThemeToggle } from "../../components/ThemeToggle";

export default function ProfilePage() {
  const router = useRouter();
  const [merchantId, setMerchantId] = React.useState<string | null>(null);

  React.useEffect(() => {
    // Set page title dynamically
    if (typeof window !== "undefined") {
      document.title = "Profile - POS Service";
    }

    // Client-side authentication check
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }

    const currentUser = authService.getCurrentUser();
    if (currentUser) {
      setMerchantId(currentUser.merchantId || "unlinked");
    }
  }, [router]);

  // Refactor from useEffect to TanStack useQuery
  const {
    data: profile,
    isLoading,
    error,
    refetch,
  } = useQuery<UserProfileResponse>({
    queryKey: ["profile", merchantId],
    queryFn: userService.getProfile,
    staleTime: 5 * 60 * 1000, // 5 minutes fresh time
    gcTime: 10 * 60 * 1000, // 10 minutes cache garbage collection time
    enabled: !!merchantId,
  });

  const getErrorMessage = () => {
    if (!error) return null;
    return (
      (error as any).response?.data?.message ||
      "Could not load profile. Please verify that the NestJS backend is running and healthy."
    );
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 relative bg-background transition-theme">
      {/* Theme Toggle Positioned Top-Right */}
      <div className="absolute top-6 right-6 z-10">
        <ThemeToggle />
      </div>

      {/* Decorative layout grid */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--color-secondary),_transparent_50%)] pointer-events-none opacity-40" />

      <div className="w-full flex justify-center z-10 py-12 animate-in fade-in duration-500">
        {isLoading ? (
          <ProfileSkeleton />
        ) : error ? (
          <div className="w-full max-w-md p-6 rounded-2xl bg-card border border-border text-center space-y-5 shadow-xs transition-theme">
            <h2 className="text-lg font-bold text-destructive">An error occurred</h2>
            <p className="text-sm text-muted-foreground">{getErrorMessage()}</p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => refetch()}
                className="px-4 py-2.5 text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 active:scale-95 transition-theme cursor-pointer"
              >
                Retry
              </button>
              <button
                onClick={() => authService.logout()}
                className="px-4 py-2.5 text-sm font-semibold rounded-xl border border-border bg-card hover:bg-secondary text-foreground active:scale-95 transition-theme cursor-pointer"
              >
                Log Out
              </button>
            </div>
          </div>
        ) : (
          profile && (
            <ProfileCard initialProfile={profile} onRefresh={refetch} />
          )
        )}
      </div>
    </main>
  );
}
