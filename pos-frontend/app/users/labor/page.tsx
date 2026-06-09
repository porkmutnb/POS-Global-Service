"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserCog, Store, AlertCircle } from "lucide-react";
import { authService } from "../../../services/auth";
import { SplitLayout } from "../../../components/ui/SplitLayout";
import { LaborForm } from "../../../features/auth/components/LaborForm";
import { LaborTable } from "../../../features/auth/components/LaborTable";

export default function CreateLaborPage() {
  const router = useRouter();

  // Guard Check State
  const [isAuthorized, setIsAuthorized] = React.useState(false);
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [merchantId, setMerchantId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      document.title = "Manage Labor - POS Dashboard";
    }

    const token = localStorage.getItem("token");
    const user = authService.getCurrentUser();

    if (!token || !user) {
      router.replace("/login");
      return;
    }

    if (user.role?.toUpperCase() !== "OWNER") {
      // Redirect non-owners to profile
      router.replace("/profile");
      return;
    }

    setIsAuthorized(true);
    setMerchantId(user.merchantId || null);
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

      <div className="relative z-10 w-full">
        {!merchantId ? (
          <div className="max-w-md mx-auto my-20 p-8 rounded-2xl border border-border bg-card shadow-lg text-center space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="w-12 h-12 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-foreground">Merchant Store Required</h2>
              <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
                You must setup your merchant store details first before you can register and manage labor staff accounts.
              </p>
            </div>
            <Link
              href="/merchants"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 active:scale-95 transition-theme shadow-sm cursor-pointer"
            >
              <Store className="w-4 h-4" />
              Setup Merchant Store
            </Link>
          </div>
        ) : (
          <SplitLayout
            title="Labor Staff Management"
            subtitle="Register and manage employee accounts linked to your store"
            icon={<UserCog />}
            form={<LaborForm merchantId={merchantId} />}
            table={<LaborTable merchantId={merchantId} />}
          />
        )}
      </div>
    </main>
  );
}
