"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Users, Plus, AlertCircle, CheckCircle2, User, Phone, Mail, Award } from "lucide-react";
import { customerService } from "../../services/customer";
import { authService } from "../../services/auth";
import { Customer } from "../../services/types";
import { DataTable, Column } from "../../components/ui/DataTable";

export default function CustomerManagementPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Guard States
  const [isAuthorized, setIsAuthorized] = React.useState(false);
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [merchantId, setMerchantId] = React.useState<string | null>(null);
  const [userRole, setUserRole] = React.useState<string | null>(null);

  // Form Fields
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [isMember, setIsMember] = React.useState(true);
  const [customerType, setCustomerType] = React.useState("RETAIL");

  // UX States
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);
  const [validationErrors, setValidationErrors] = React.useState<{
    name?: string;
    phone?: string;
    email?: string;
  }>({});

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      document.title = "Customer Management - POS Dashboard";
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
    setUserRole(role);
    setMerchantId(user.merchantId);
    setCheckingAuth(false);
  }, [router]);

  // TanStack Query for customer listing
  const {
    data: customers = [],
    isLoading: loadingList,
  } = useQuery<Customer[]>({
    queryKey: ["customers", merchantId],
    queryFn: customerService.getCustomers,
    enabled: !!merchantId && userRole === "OWNER",
    staleTime: 2 * 60 * 1000, // 2 minutes fresh time
    gcTime: 10 * 60 * 1000, // 10 minutes cache retention
  });

  const validate = () => {
    const errors: typeof validationErrors = {};
    
    if (!name.trim()) {
      errors.name = "Name is required";
    }

    const cleanedPhone = phone.replace(/\D/g, "");
    if (!cleanedPhone) {
      errors.phone = "Phone number is required";
    } else if (cleanedPhone.length < 9 || cleanedPhone.length > 15) {
      errors.phone = "Phone number must be between 9 and 15 digits";
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Invalid email format";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setValidationErrors({});

    if (!merchantId) {
      setError("Cannot register customer: Setup a merchant store profile first.");
      return;
    }

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const cleanedPhone = phone.replace(/\D/g, "");
      
      await customerService.createCustomer({
        merchantId,
        name: name.trim(),
        phone: cleanedPhone,
        email: email.trim() || undefined,
        isMember,
        customerType,
      });

      setSuccess(true);
      setName("");
      setPhone("");
      setEmail("");
      setIsMember(true);
      setCustomerType("RETAIL");
      
      // Invalidate query to trigger react-query reload
      queryClient.invalidateQueries({ queryKey: ["customers", merchantId] });
    } catch (err: any) {
      const msg = err.response?.data?.message || "Failed to register customer";
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: Column<Customer>[] = [
    { key: "name", header: "Name", sortable: true },
    { key: "phone", header: "Phone", sortable: true },
    { key: "email", header: "Email", sortable: true, render: (row) => row.email || <span className="text-muted-foreground italic">none</span> },
    {
      key: "customerType",
      header: "Category",
      sortable: true,
      render: (row) => (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${
          row.customerType === "WHOLESALE"
            ? "bg-amber-100/70 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30"
            : "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700/50"
        }`}>
          {row.customerType}
        </span>
      )
    },
    {
      key: "isMember",
      header: "Type",
      sortable: true,
      render: (row) => (
        <span className={`text-xs font-semibold ${row.isMember ? "text-emerald-500" : "text-muted-foreground"}`}>
          {row.isMember ? "Member" : "Guest"}
        </span>
      )
    },
    {
      key: "totalPoints",
      header: "Reward Points",
      sortable: true,
      render: (row) => <span className="font-mono">{row.totalPoints} pts</span>
    },
  ];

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

      <div className="max-w-7xl mx-auto space-y-8 z-10 relative">
        <div className="flex items-center gap-3.5 pb-4 border-b border-border">
          <div className="w-11 h-11 rounded-xl bg-primary/5 dark:bg-primary/10 border border-border flex items-center justify-center">
            <Users className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Customer Registry
            </h1>
            <p className="text-xs text-muted-foreground">
              Maintain customer CRM directories and membership profiles
            </p>
          </div>
        </div>

        {!merchantId ? (
          <div className="p-6 rounded-2xl bg-destructive/10 border border-destructive/20 max-w-lg mx-auto text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-destructive mx-auto" />
            <h2 className="text-sm font-bold text-foreground">Merchant Store Setup Required</h2>
            <p className="text-xs text-muted-foreground">
              Please setup your Merchant store details first in "Store Management" before registering customers.
            </p>
          </div>
        ) : (
          userRole === "LABOR" ? (
            <div className="max-w-lg mx-auto bg-card border border-border rounded-2xl p-6 md:p-8 shadow-xs transition-theme animate-in fade-in slide-in-from-bottom-3 duration-300">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-6 select-none">
                Register Customer
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                {success && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>Customer registered successfully!</span>
                  </div>
                )}

                {error && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs animate-in fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="cust-name-labor" className="text-xs font-semibold text-muted-foreground">
                    Full Name
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                      <User className="w-4 h-4" />
                    </span>
                    <input
                      id="cust-name-labor"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="e.g. John Doe"
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                        validationErrors.name
                          ? "border-destructive focus:ring-destructive/30"
                          : "border-border focus:ring-ring/10"
                      }`}
                    />
                  </div>
                  {validationErrors.name && (
                    <p className="text-xs text-destructive mt-1">{validationErrors.name}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="cust-phone-labor" className="text-xs font-semibold text-muted-foreground">
                    Phone Number
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                      <Phone className="w-4 h-4" />
                    </span>
                    <input
                      id="cust-phone-labor"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="e.g. 0812345678"
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                        validationErrors.phone
                          ? "border-destructive focus:ring-destructive/30"
                          : "border-border focus:ring-ring/10"
                      }`}
                    />
                  </div>
                  {validationErrors.phone && (
                    <p className="text-xs text-destructive mt-1">{validationErrors.phone}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="cust-email-labor" className="text-xs font-semibold text-muted-foreground">
                    Email Address (Optional)
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      id="cust-email-labor"
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="e.g. john@example.com"
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                        validationErrors.email
                          ? "border-destructive focus:ring-destructive/30"
                          : "border-border focus:ring-ring/10"
                      }`}
                    />
                  </div>
                  {validationErrors.email && (
                    <p className="text-xs text-destructive mt-1">{validationErrors.email}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <label htmlFor="cust-type-labor" className="text-xs font-semibold text-muted-foreground">
                      Pricing Class
                    </label>
                    <select
                      id="cust-type-labor"
                      value={customerType}
                      onChange={(e) => setCustomerType(e.target.value)}
                      disabled={isSubmitting}
                      className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring/10 appearance-none cursor-pointer"
                    >
                      <option value="RETAIL">Retail</option>
                      <option value="WHOLESALE">Wholesale</option>
                    </select>
                  </div>

                  <div className="flex flex-col justify-end pb-3">
                    <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-foreground select-none">
                      <input
                        type="checkbox"
                        checked={isMember}
                        onChange={(e) => setIsMember(e.target.checked)}
                        disabled={isSubmitting}
                        className="w-4.5 h-4.5 rounded border-border text-primary bg-background focus:ring-ring/10 focus:ring-2 transition-theme cursor-pointer"
                      />
                      <span className="flex items-center gap-1">
                        <Award className="w-4 h-4 text-emerald-500" />
                        Is Member
                      </span>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-98 transition-theme cursor-pointer disabled:opacity-50 mt-6 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  {isSubmitting ? "Registering..." : "Register Customer"}
                </button>
              </form>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-4 bg-card border border-border rounded-2xl p-6 shadow-xs transition-theme">
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-6 select-none">
                  Register Customer
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {success && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs animate-in fade-in">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>Customer registered successfully!</span>
                    </div>
                  )}

                  {error && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs animate-in fade-in">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="cust-name-owner" className="text-xs font-semibold text-muted-foreground">
                      Full Name
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                        <User className="w-4 h-4" />
                      </span>
                      <input
                        id="cust-name-owner"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        disabled={isSubmitting}
                        placeholder="e.g. John Doe"
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                          validationErrors.name
                            ? "border-destructive focus:ring-destructive/30"
                            : "border-border focus:ring-ring/10"
                        }`}
                      />
                    </div>
                    {validationErrors.name && (
                      <p className="text-xs text-destructive mt-1">{validationErrors.name}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="cust-phone-owner" className="text-xs font-semibold text-muted-foreground">
                      Phone Number
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                        <Phone className="w-4 h-4" />
                      </span>
                      <input
                        id="cust-phone-owner"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        disabled={isSubmitting}
                        placeholder="e.g. 0812345678"
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                          validationErrors.phone
                            ? "border-destructive focus:ring-destructive/30"
                            : "border-border focus:ring-ring/10"
                        }`}
                      />
                    </div>
                    {validationErrors.phone && (
                      <p className="text-xs text-destructive mt-1">{validationErrors.phone}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="cust-email-owner" className="text-xs font-semibold text-muted-foreground">
                      Email Address (Optional)
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                        <Mail className="w-4 h-4" />
                      </span>
                      <input
                        id="cust-email-owner"
                        type="text"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={isSubmitting}
                        placeholder="e.g. john@example.com"
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                          validationErrors.email
                            ? "border-destructive focus:ring-destructive/30"
                            : "border-border focus:ring-ring/10"
                        }`}
                      />
                    </div>
                    {validationErrors.email && (
                      <p className="text-xs text-destructive mt-1">{validationErrors.email}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <div className="space-y-1.5">
                      <label htmlFor="cust-type-owner" className="text-xs font-semibold text-muted-foreground">
                        Pricing Class
                      </label>
                      <select
                        id="cust-type-owner"
                        value={customerType}
                        onChange={(e) => setCustomerType(e.target.value)}
                        disabled={isSubmitting}
                        className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring/10 appearance-none cursor-pointer"
                      >
                        <option value="RETAIL">Retail</option>
                        <option value="WHOLESALE">Wholesale</option>
                      </select>
                    </div>

                    <div className="flex flex-col justify-end pb-3">
                      <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-foreground select-none">
                        <input
                          type="checkbox"
                          checked={isMember}
                          onChange={(e) => setIsMember(e.target.checked)}
                          disabled={isSubmitting}
                          className="w-4.5 h-4.5 rounded border-border text-primary bg-background focus:ring-ring/10 focus:ring-2 transition-theme cursor-pointer"
                        />
                        <span className="flex items-center gap-1">
                          <Award className="w-4 h-4 text-emerald-500" />
                          Is Member
                        </span>
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-98 transition-theme cursor-pointer disabled:opacity-50 mt-6 shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    {isSubmitting ? "Registering..." : "Register Customer"}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-8 space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground select-none">
                  Customer Directory
                </h2>
                <DataTable
                  columns={columns}
                  data={customers}
                  loading={loadingList}
                  emptyMessage="No customers registered yet. Register your first customer on the left."
                />
              </div>
            </div>
          )
        )}
      </div>
    </main>
  );
}
