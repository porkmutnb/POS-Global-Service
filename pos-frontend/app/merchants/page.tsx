"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Store, Building, CreditCard, Tag, Plus, Edit2, Check, X, AlertCircle, CheckCircle2 } from "lucide-react";
import { merchantService } from "../../services/merchant";
import { authService } from "../../services/auth";
import { Merchant } from "../../services/types";

export default function MerchantManagementPage() {
  const router = useRouter();

  // Guard Check State
  const [isAuthorized, setIsAuthorized] = React.useState(false);
  const [checkingAuth, setCheckingAuth] = React.useState(true);

  // Data States
  const [merchant, setMerchant] = React.useState<Merchant | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [isEditing, setIsEditing] = React.useState(false);

  // Form Fields (both create & edit)
  const [storeName, setStoreName] = React.useState("");
  const [businessType, setBusinessType] = React.useState("");
  const [taxId, setTaxId] = React.useState("");

  // UX States
  const [actionLoading, setActionLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);
  const [validationErrors, setValidationErrors] = React.useState<{
    storeName?: string;
    businessType?: string;
  }>({});

  const fetchMerchant = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await merchantService.getMyMerchant();
      setMerchant(data);
      if (data) {
        setStoreName(data.storeName);
        setBusinessType(data.businessType);
        setTaxId(data.taxId || "");
      }
    } catch (err: any) {
      console.error("Fetch merchant error:", err);
      setError("Failed to fetch merchant details. Please verify backend service status.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      document.title = "Store Management - POS Dashboard";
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
    setCheckingAuth(false);
    fetchMerchant();
  }, [router, fetchMerchant]);

  const validate = () => {
    const errors: typeof validationErrors = {};
    if (!storeName.trim()) {
      errors.storeName = "Store name is required";
    }
    if (!businessType.trim()) {
      errors.businessType = "Business type is required";
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setValidationErrors({});

    if (!validate()) return;

    setActionLoading(true);
    try {
      const created = await merchantService.createMerchant({
        storeName,
        businessType,
        taxId: taxId.trim() || undefined,
      });

      setMerchant(created);
      setSuccessMsg("Merchant store setup completed successfully!");
      
      // Critical: Sync local user object so they can create labor immediately
      const currentUser = authService.getCurrentUser();
      if (currentUser) {
        currentUser.merchantId = created.id;
        localStorage.setItem("user", JSON.stringify(currentUser));
      }
      
      // Let sidebar update references
      router.refresh();
    } catch (err: any) {
      const msg = err.response?.data?.message || "Failed to create merchant";
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setValidationErrors({});

    if (!merchant) return;
    if (!validate()) return;

    setActionLoading(true);
    try {
      const updated = await merchantService.updateMerchant(merchant.id, {
        storeName,
        businessType,
        taxId: taxId.trim() || undefined,
      });

      setMerchant(updated);
      setIsEditing(false);
      setSuccessMsg("Merchant store updated successfully!");
    } catch (err: any) {
      const msg = err.response?.data?.message || "Failed to update merchant";
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setActionLoading(false);
    }
  };

  if (checkingAuth || loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthorized) return null;

  return (
    <main className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 relative bg-background transition-theme">
      {/* Background radial details */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--color-secondary),_transparent_50%)] pointer-events-none opacity-40" />

      <div className="w-full max-w-2xl rounded-2xl bg-card border border-border shadow-xs p-8 z-10 transition-theme animate-in fade-in slide-in-from-bottom-3 duration-350 relative overflow-hidden">
        {/* Visual brand indicator */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-[radial-gradient(circle_at_top_right,_var(--color-secondary),_transparent_60%)] pointer-events-none opacity-40" />

        {/* Section Header */}
        <div className="flex items-center gap-3.5 mb-8 pb-4 border-b border-border">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Store Management
            </h1>
            <p className="text-xs text-muted-foreground">
              Configure merchant settings and identity
            </p>
          </div>
        </div>

        {/* Feedback alerts */}
        {successMsg && (
          <div className="flex items-start gap-3 p-4 mb-6 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">Success</span>
              {successMsg}
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 p-4 mb-6 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm animate-in fade-in">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">Error</span>
              {error}
            </div>
          </div>
        )}

        {!merchant ? (
          /* ================== SETUP MODE (Add Merchant) ================== */
          <form onSubmit={handleCreate} className="space-y-5">
            <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 text-sm mb-2 text-muted-foreground">
              No store linked to your account. Fill in the details below to setup your merchant dashboard.
            </div>

            {/* Store Name */}
            <div className="space-y-1.5">
              <label htmlFor="setup-storeName" className="text-xs font-semibold text-muted-foreground select-none">
                Store Name
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                  <Building className="w-4 h-4" />
                </span>
                <input
                  id="setup-storeName"
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="Enter store name"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                    validationErrors.storeName
                      ? "border-destructive focus:ring-destructive/30"
                      : "border-border focus:ring-ring/10"
                  }`}
                />
              </div>
              {validationErrors.storeName && (
                <p className="text-xs text-destructive flex items-center gap-1.5 mt-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {validationErrors.storeName}
                </p>
              )}
            </div>

            {/* Business Type */}
            <div className="space-y-1.5">
              <label htmlFor="setup-businessType" className="text-xs font-semibold text-muted-foreground select-none">
                Business Type
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                  <Tag className="w-4 h-4" />
                </span>
                <input
                  id="setup-businessType"
                  type="text"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  placeholder="Retail, Food & Beverage, Service, etc."
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                    validationErrors.businessType
                      ? "border-destructive focus:ring-destructive/30"
                      : "border-border focus:ring-ring/10"
                  }`}
                />
              </div>
              {validationErrors.businessType && (
                <p className="text-xs text-destructive flex items-center gap-1.5 mt-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {validationErrors.businessType}
                </p>
              )}
            </div>

            {/* Tax ID */}
            <div className="space-y-1.5">
              <label htmlFor="setup-taxId" className="text-xs font-semibold text-muted-foreground select-none">
                Tax ID (Optional)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                  <CreditCard className="w-4 h-4" />
                </span>
                <input
                  id="setup-taxId"
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="Enter tax registration ID"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring/10"
                />
              </div>
            </div>

            {/* Setup Submit */}
            <button
              type="submit"
              disabled={actionLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-98 transition-theme cursor-pointer disabled:opacity-50 mt-6 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              {actionLoading ? "Initializing Store..." : "Initialize Store Merchant"}
            </button>
          </form>
        ) : !isEditing ? (
          /* ================== DISPLAY VIEW ================== */
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">
                Merchant Profile
              </h3>
              <button
                onClick={() => {
                  setError(null);
                  setSuccessMsg(null);
                  setIsEditing(true);
                }}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:opacity-85 active:scale-95 transition-theme cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                Edit Info
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Merchant Code */}
              <div className="p-4 rounded-xl border border-border/40 bg-secondary/15 flex items-start gap-3.5">
                <Tag className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <span className="text-[10px] text-muted-foreground font-bold uppercase block tracking-wider">Merchant Code</span>
                  <p className="text-sm font-bold text-foreground font-mono">{merchant.merchantCode}</p>
                </div>
              </div>

              {/* Store Name */}
              <div className="p-4 rounded-xl border border-border/40 bg-secondary/15 flex items-start gap-3.5">
                <Building className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <span className="text-[10px] text-muted-foreground font-bold uppercase block tracking-wider">Store Name</span>
                  <p className="text-sm font-bold text-foreground">{merchant.storeName}</p>
                </div>
              </div>

              {/* Business Type */}
              <div className="p-4 rounded-xl border border-border/40 bg-secondary/15 flex items-start gap-3.5">
                <Tag className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <span className="text-[10px] text-muted-foreground font-bold uppercase block tracking-wider">Business Type</span>
                  <p className="text-sm font-bold text-foreground">{merchant.businessType}</p>
                </div>
              </div>

              {/* Tax ID */}
              <div className="p-4 rounded-xl border border-border/40 bg-secondary/15 flex items-start gap-3.5">
                <CreditCard className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <span className="text-[10px] text-muted-foreground font-bold uppercase block tracking-wider">Tax Registration ID</span>
                  <p className="text-sm font-bold text-foreground">{merchant.taxId || "Not registered"}</p>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-border flex justify-between gap-4 text-xs text-muted-foreground">
              <span>ID: <code className="font-mono bg-secondary px-1.5 py-0.5 rounded">{merchant.id}</code></span>
              <span>Updated: {new Date(merchant.updatedAt).toLocaleDateString()}</span>
            </div>
          </div>
        ) : (
          /* ================== EDIT MODE ================== */
          <form onSubmit={handleUpdate} className="space-y-5 animate-in fade-in duration-200">
            <h3 className="text-sm font-semibold tracking-wider text-muted-foreground uppercase mb-2">
              Edit Merchant Profile
            </h3>

            {/* Store Name */}
            <div className="space-y-1.5">
              <label htmlFor="edit-storeName" className="text-xs font-semibold text-muted-foreground">
                Store Name
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                  <Building className="w-4 h-4" />
                </span>
                <input
                  id="edit-storeName"
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  disabled={actionLoading}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                    validationErrors.storeName
                      ? "border-destructive focus:ring-destructive/30"
                      : "border-border focus:ring-ring/10"
                  }`}
                />
              </div>
              {validationErrors.storeName && (
                <p className="text-xs text-destructive flex items-center gap-1.5 mt-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {validationErrors.storeName}
                </p>
              )}
            </div>

            {/* Business Type */}
            <div className="space-y-1.5">
              <label htmlFor="edit-businessType" className="text-xs font-semibold text-muted-foreground">
                Business Type
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                  <Tag className="w-4 h-4" />
                </span>
                <input
                  id="edit-businessType"
                  type="text"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  disabled={actionLoading}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                    validationErrors.businessType
                      ? "border-destructive focus:ring-destructive/30"
                      : "border-border focus:ring-ring/10"
                  }`}
                />
              </div>
              {validationErrors.businessType && (
                <p className="text-xs text-destructive flex items-center gap-1.5 mt-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {validationErrors.businessType}
                </p>
              )}
            </div>

            {/* Tax ID */}
            <div className="space-y-1.5">
              <label htmlFor="edit-taxId" className="text-xs font-semibold text-muted-foreground">
                Tax ID
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                  <CreditCard className="w-4 h-4" />
                </span>
                <input
                  id="edit-taxId"
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  disabled={actionLoading}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring/10"
                />
              </div>
            </div>

            {/* Action buttons */}
            <div className="pt-6 border-t border-border flex justify-end gap-3.5">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  if (merchant) {
                    setStoreName(merchant.storeName);
                    setBusinessType(merchant.businessType);
                    setTaxId(merchant.taxId || "");
                  }
                  setIsEditing(false);
                }}
                disabled={actionLoading}
                className="inline-flex items-center gap-1 py-2.5 px-4 rounded-xl border border-border bg-card hover:bg-secondary text-foreground active:scale-[0.98] transition-theme cursor-pointer text-sm font-medium"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 py-2.5 px-5 rounded-xl bg-primary text-primary-foreground hover:opacity-90 active:scale-[0.98] transition-theme cursor-pointer text-sm font-medium disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                {actionLoading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
