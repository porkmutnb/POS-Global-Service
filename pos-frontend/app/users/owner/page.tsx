"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { authService } from "../../../services/auth";
import { SplitLayout } from "../../../components/ui/SplitLayout";
import { OwnerForm } from "../../../features/auth/components/OwnerForm";
import { OwnerTable } from "../../../features/auth/components/OwnerTable";

export default function CreateOwnerPage() {
  const router = useRouter();
  
  // Guard Check State
  const [isAuthorized, setIsAuthorized] = React.useState(false);
  const [checkingAuth, setCheckingAuth] = React.useState(true);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      document.title = "Manage Owners - POS Admin";
    }

    const token = localStorage.getItem("token");
    const user = authService.getCurrentUser();

    if (!token || !user) {
      router.replace("/login");
      return;
    }

    if (user.role?.toUpperCase() !== "SUPER_ADMIN") {
      // Redirect unauthorized users to profile
      router.replace("/profile");
      return;
    }

    setIsAuthorized(true);
    setCheckingAuth(false);
  }, [router]);

  if (checkingAuth) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthorized) return null;

  return (
    <main className="flex-1 p-0 bg-background transition-theme relative min-h-screen">
      {/* Subtle top background highlight */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--color-secondary),_transparent_50%)] pointer-events-none opacity-40" />
      
      <div className="relative z-10">
        <SplitLayout
          title="Owner Accounts Management"
          subtitle="Manage store owners and system-wide merchant accounts"
          icon={<Users />}
          form={<OwnerForm />}
          table={<OwnerTable />}
        />
      </div>
    </main>
  );
}
