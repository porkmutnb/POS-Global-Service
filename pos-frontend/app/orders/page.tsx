"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import debounce from "lodash.debounce";
import { ShoppingBag, Eye, AlertCircle, Plus } from "lucide-react";
import { orderService } from "../../services/order";
import { authService } from "../../services/auth";
import { Order } from "../../services/types";
import { DataTable, Column } from "../../components/ui/DataTable";
import { FilterBar, FilterState } from "../../components/ui/FilterBar";

export default function OrderManagementPage() {
  const router = useRouter();

  // Guard States
  const [isAuthorized, setIsAuthorized] = React.useState(false);
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [merchantId, setMerchantId] = React.useState<string | null>(null);

  // Applied Filters State (used in useQuery)
  const [appliedFilters, setAppliedFilters] = React.useState<FilterState>({
    search: "",
    status: "",
    startDate: "",
    endDate: "",
  });

  // Debounced filters updater using lodash.debounce
  const debouncedApplyFilters = React.useMemo(
    () =>
      debounce((newFilters: FilterState) => {
        setAppliedFilters(newFilters);
      }, 500),
    []
  );

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      document.title = "Order Management - POS Dashboard";
    }

    const token = localStorage.getItem("token");
    const user = authService.getCurrentUser();

    if (!token || !user) {
      router.replace("/login");
      return;
    }

    const role = user.role?.toUpperCase();
    if (role !== "OWNER" && role !== "LABOR") {
      router.replace("/profile");
      return;
    }

    setIsAuthorized(true);
    setMerchantId(user.merchantId);
    setCheckingAuth(false);

    return () => {
      debouncedApplyFilters.cancel();
    };
  }, [router, debouncedApplyFilters]);

  // TanStack Query for orders
  const {
    data: orders = [],
    isLoading: loading,
    error,
  } = useQuery<Order[]>({
    queryKey: ["orders", appliedFilters, merchantId],
    queryFn: () =>
      orderService.getMerchantOrders({
        sku: appliedFilters.search.trim() || undefined,
        status: appliedFilters.status || undefined,
        startDate: appliedFilters.startDate || undefined,
        endDate: appliedFilters.endDate || undefined,
      }),
    enabled: !!merchantId && isAuthorized,
    staleTime: 30 * 1000, // 30 seconds fresh time
    gcTime: 5 * 60 * 1000, // 5 minutes cache retention
  });

  // Handle filter changes (applies selection inputs immediately, debounces typing inputs)
  const handleFilterChange = (newFilters: FilterState) => {
    const isSearchChanged = newFilters.search !== appliedFilters.search;
    const isSelectionChanged =
      newFilters.status !== appliedFilters.status ||
      newFilters.startDate !== appliedFilters.startDate ||
      newFilters.endDate !== appliedFilters.endDate;

    if (isSelectionChanged) {
      // Cancel pending debounce queues and apply immediately
      debouncedApplyFilters.cancel();
      setAppliedFilters(newFilters);
    } else if (isSearchChanged) {
      // Apply debounce delay for text typing search
      debouncedApplyFilters(newFilters);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status?.toUpperCase()) {
      case "COMPLETE":
        return "bg-emerald-100/70 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30";
      case "PENDING":
        return "bg-amber-100/70 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30 animate-pulse-subtle";
      default:
        return "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700/50";
    }
  };

  const columns: Column<Order>[] = [
    {
      key: "sku",
      header: "Order SKU",
      sortable: true,
      render: (row) => <code className="font-mono bg-secondary px-1.5 py-0.5 rounded text-xs">{row.sku}</code>
    },
    {
      key: "customerName",
      header: "Customer / Guest",
      sortable: true,
      render: (row) => <span>{row.customer?.name || row.guestName || "ลูกค้าทั่วไป"}</span>
    },
    {
      key: "guestPhone",
      header: "Contact",
      sortable: false,
      render: (row) => <span>{row.customer?.phone || row.guestPhone || "N/A"}</span>
    },
    {
      key: "paymentStatus",
      header: "Status",
      sortable: true,
      render: (row) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadge(row.paymentStatus)}`}>
          {row.paymentStatus}
        </span>
      )
    },
    {
      key: "totalAmount",
      header: "Total",
      sortable: true,
      render: (row) => <span className="font-bold">฿{Number(row.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
    },
    {
      key: "createdAt",
      header: "Created Date",
      sortable: true,
      render: (row) => <span>{new Date(row.createdAt).toLocaleDateString()} {new Date(row.createdAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span>
    },
    {
      key: "actions",
      header: "Action",
      sortable: false,
      render: (row) => (
        <Link
          href={`/orders/${row.id}/checkout`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-secondary text-foreground text-xs font-semibold active:scale-95 transition-theme shadow-xs"
        >
          <Eye className="w-3.5 h-3.5" />
          View
        </Link>
      )
    }
  ];

  const statusOptions = [
    { value: "PENDING", label: "Pending Checkout" },
    { value: "COMPLETE", label: "Completed" },
  ];

  const getErrorMessage = () => {
    if (!error) return null;
    return (error as any).response?.data?.message || "Failed to query orders. Please verify backend service status.";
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

      <div className="max-w-7xl mx-auto space-y-6 z-10 relative">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-primary/5 dark:bg-primary/10 border border-border flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Sales Invoices
              </h1>
              <p className="text-xs text-muted-foreground">
                Monitor customer purchases, checkout statuses, and transactions
              </p>
            </div>
          </div>
          <Link
            href="/orders/create"
            className="inline-flex items-center gap-1.5 py-2.5 px-4 rounded-xl bg-primary text-primary-foreground text-xs md:text-sm font-semibold hover:opacity-90 active:scale-95 transition-theme shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Order
          </Link>
        </div>

        {!merchantId ? (
          <div className="p-6 rounded-2xl bg-destructive/10 border border-destructive/20 max-w-lg mx-auto text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-destructive mx-auto" />
            <h2 className="text-sm font-bold text-foreground">Merchant Store Setup Required</h2>
            <p className="text-xs text-muted-foreground">
              Please setup your Merchant store details first in "Store Management" to activate orders.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {error && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm animate-in fade-in">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block">Error</span>
                  {getErrorMessage()}
                </div>
              </div>
            )}

            <FilterBar
              searchPlaceholder="Search by Order SKU (e.g. O001)"
              statusOptions={statusOptions}
              onFilterChange={handleFilterChange}
            />

            <div className="space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground select-none px-1">
                Order Transactions
              </h2>
              <DataTable
                columns={columns}
                data={orders}
                loading={loading}
                emptyMessage="No orders match your filter criteria."
              />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
