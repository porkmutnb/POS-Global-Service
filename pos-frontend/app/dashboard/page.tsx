"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { LayoutDashboard, TrendingUp, DollarSign, Activity, Calendar, ShoppingBag, ArrowUpRight, ClipboardList, AlertCircle } from "lucide-react";
import { orderService } from "../../services/order";
import { authService } from "../../services/auth";
import { DashboardSummary } from "../../services/types";

export default function DashboardPage() {
  const router = useRouter();

  // Guard States
  const [isAuthorized, setIsAuthorized] = React.useState(false);
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [merchantId, setMerchantId] = React.useState<string | null>(null);

  // Input States (local state for datepicker before clicking "Filter")
  const [tempStartDate, setTempStartDate] = React.useState("");
  const [tempEndDate, setTempEndDate] = React.useState("");

  // Applied Query States (triggers react-query key updates)
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      document.title = "Analytics Dashboard - POS Service";
    }

    const token = localStorage.getItem("token");
    const user = authService.getCurrentUser();

    if (!token || !user) {
      router.replace("/login");
      return;
    }

    if (user.role?.toUpperCase() !== "OWNER") {
      router.replace("/profile");
      return;
    }

    setIsAuthorized(true);
    setMerchantId(user.merchantId);
    setCheckingAuth(false);
  }, [router]);

  // TanStack Query for dashboard summary
  const {
    data: dashboardData,
    isLoading: loading,
    error,
    refetch,
  } = useQuery<DashboardSummary>({
    queryKey: ["dashboard", { startDate, endDate }, merchantId],
    queryFn: () =>
      orderService.getDashboard(
        startDate || undefined,
        endDate || undefined
      ),
    enabled: !!merchantId,
    staleTime: 60 * 1000, // 1 minute fresh time
    gcTime: 5 * 60 * 1000, // 5 minutes cache retention
  });

  const handleApplyFilter = (e: React.FormEvent) => {
    e.preventDefault();
    setStartDate(tempStartDate);
    setEndDate(tempEndDate);
  };

  const handleResetFilter = () => {
    setTempStartDate("");
    setTempEndDate("");
    setStartDate("");
    setEndDate("");
  };

  const formatCurrency = (val?: number) => {
    const amount = val || 0;
    return "฿" + amount.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const getErrorMessage = () => {
    if (!error) return null;
    return (error as any).response?.data?.message || "Failed to load dashboard metrics. Verify backend connection.";
  };

  if (checkingAuth) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthorized) return null;

  return (
    <main className="flex-1 p-6 md:p-10 bg-background transition-theme relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--color-secondary),_transparent_50%)] pointer-events-none opacity-40" />

      <div className="max-w-6xl mx-auto space-y-8 z-10 relative">
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-primary/5 dark:bg-primary/10 border border-border flex items-center justify-center">
              <LayoutDashboard className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Sales Dashboard
              </h1>
              <p className="text-xs text-muted-foreground">
                Real-time financial summaries and order statistics
              </p>
            </div>
          </div>

          {/* Date Picker Form */}
          {merchantId && (
            <form onSubmit={handleApplyFilter} className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2">
                <div className="relative w-36">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground pointer-events-none">
                    <Calendar className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="date"
                    value={tempStartDate}
                    onChange={(e) => setTempStartDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-background text-foreground text-xs outline-none transition-theme focus:ring-2 focus:ring-ring/10 cursor-pointer"
                  />
                </div>
                <span className="text-xs text-muted-foreground font-bold">to</span>
                <div className="relative w-36">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground pointer-events-none">
                    <Calendar className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="date"
                    value={tempEndDate}
                    onChange={(e) => setTempEndDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-background text-foreground text-xs outline-none transition-theme focus:ring-2 focus:ring-ring/10 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 active:scale-95 transition-theme cursor-pointer shadow-xs"
                >
                  Filter
                </button>
                {(tempStartDate || tempEndDate) && (
                  <button
                    type="button"
                    onClick={handleResetFilter}
                    className="px-3 py-2 text-xs font-semibold rounded-xl border border-border bg-card hover:bg-secondary text-foreground active:scale-95 transition-theme cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        {!merchantId ? (
          <div className="p-6 rounded-2xl bg-destructive/10 border border-destructive/20 max-w-lg mx-auto text-center space-y-4">
            <Activity className="w-10 h-10 text-destructive mx-auto" />
            <h2 className="text-sm font-bold text-foreground">Merchant Store Setup Required</h2>
            <p className="text-xs text-muted-foreground">
              Please setup your Merchant store details first in "Store Management" to activate your dashboard.
            </p>
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-destructive/10 border border-destructive/20 max-w-lg mx-auto text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-destructive mx-auto" />
            <h2 className="text-sm font-bold text-foreground">Dashboard Error</h2>
            <p className="text-xs text-muted-foreground">{getErrorMessage()}</p>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-theme cursor-pointer"
            >
              Retry Load
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Financial summaries section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1: Revenue */}
              <div className="relative p-6 rounded-2xl bg-card border border-border shadow-xs flex flex-col justify-between min-h-36 overflow-hidden transition-theme">
                <div className="absolute top-0 right-0 w-24 h-24 bg-[radial-gradient(circle_at_top_right,_var(--color-secondary),_transparent_60%)] pointer-events-none opacity-40" />
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Revenue</span>
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 flex items-center justify-center">
                    <DollarSign className="w-4 h-4" />
                  </div>
                </div>
                {loading ? (
                  <div className="h-8 bg-secondary rounded animate-pulse w-3/4 mt-4" />
                ) : (
                  <div className="space-y-1 mt-4">
                    <p className="text-2xl font-bold tracking-tight text-foreground">
                      {formatCurrency(dashboardData?.financialSummary.totalRevenue)}
                    </p>
                    <p className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                      <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
                      Gross sales from completed checkout orders
                    </p>
                  </div>
                )}
              </div>

              {/* Card 2: Cost */}
              <div className="relative p-6 rounded-2xl bg-card border border-border shadow-xs flex flex-col justify-between min-h-36 overflow-hidden transition-theme">
                <div className="absolute top-0 right-0 w-24 h-24 bg-[radial-gradient(circle_at_top_right,_var(--color-secondary),_transparent_60%)] pointer-events-none opacity-40" />
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Product Cost</span>
                  <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 flex items-center justify-center">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                </div>
                {loading ? (
                  <div className="h-8 bg-secondary rounded animate-pulse w-3/4 mt-4" />
                ) : (
                  <div className="space-y-1 mt-4">
                    <p className="text-2xl font-bold tracking-tight text-foreground">
                      {formatCurrency(dashboardData?.financialSummary.totalCost)}
                    </p>
                    <p className="text-[10px] text-muted-foreground font-semibold">
                      Inventory value of sold goods (base price)
                    </p>
                  </div>
                )}
              </div>

              {/* Card 3: Net Profit */}
              <div className="relative p-6 rounded-2xl bg-card border border-border shadow-xs flex flex-col justify-between min-h-36 overflow-hidden transition-theme">
                <div className="absolute top-0 right-0 w-24 h-24 bg-[radial-gradient(circle_at_top_right,_var(--color-secondary),_transparent_60%)] pointer-events-none opacity-40" />
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Net Profit</span>
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                {loading ? (
                  <div className="h-8 bg-secondary rounded animate-pulse w-3/4 mt-4" />
                ) : (
                  <div className="space-y-1 mt-4">
                    <p className={`text-2xl font-bold tracking-tight ${
                      (dashboardData?.financialSummary.totalProfit || 0) >= 0
                        ? "text-emerald-500"
                        : "text-rose-500"
                    }`}>
                      {formatCurrency(dashboardData?.financialSummary.totalProfit)}
                    </p>
                    <p className="text-[10px] text-muted-foreground font-semibold">
                      Net earnings (Revenue minus Costs)
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Order status section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Order Status Cards */}
              <div className="p-6 rounded-2xl bg-card border border-border shadow-xs transition-theme">
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-6 flex items-center gap-1.5 select-none">
                  <ClipboardList className="w-4 h-4 text-muted-foreground" />
                  Order Summary
                </h3>

                {loading ? (
                  <div className="space-y-4">
                    <div className="h-12 bg-secondary rounded-xl animate-pulse" />
                    <div className="h-12 bg-secondary rounded-xl animate-pulse" />
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Complete Orders */}
                    <div className="flex items-center justify-between p-4 rounded-xl border border-border/40 bg-secondary/15">
                      <div className="flex items-center gap-3">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        <div>
                          <p className="text-sm font-semibold">Completed Checkouts</p>
                          <p className="text-[10px] text-muted-foreground font-medium">Fully settled invoices</p>
                        </div>
                      </div>
                      <span className="text-lg font-bold font-mono text-emerald-500">
                        {dashboardData?.statusSummary.COMPLETE || 0}
                      </span>
                    </div>

                    {/* Pending Orders */}
                    <div className="flex items-center justify-between p-4 rounded-xl border border-border/40 bg-secondary/15">
                      <div className="flex items-center gap-3">
                        <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                        <div>
                          <p className="text-sm font-semibold">Pending Checkout</p>
                          <p className="text-[10px] text-muted-foreground font-medium">Orders in checkout progress</p>
                        </div>
                      </div>
                      <span className="text-lg font-bold font-mono text-amber-500">
                        {dashboardData?.statusSummary.PENDING || 0}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Tips & Recommendations Box */}
              <div className="p-6 rounded-2xl bg-card border border-border shadow-xs flex flex-col justify-center space-y-3 transition-theme relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-[radial-gradient(circle_at_top_right,_var(--color-secondary),_transparent_60%)] pointer-events-none opacity-40" />
                <h3 className="text-sm font-bold text-foreground">Sales Insights</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Analyze cost patterns by updating product pricing under **Product Catalog**. Linking customer profiles during orders to mark them as **Wholesale** triggers wholesale pricing calculations automatically.
                </p>
                <div className="text-[11px] font-semibold text-primary/75 pt-2 flex items-center gap-1">
                  <span>Merchant Code: {authService.getCurrentUser()?.merchantId ? "Active Storefront" : "Setup Required"}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
