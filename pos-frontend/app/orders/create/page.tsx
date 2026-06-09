"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ShoppingCart, Plus, Trash2, User, Phone, AlertCircle, ShoppingBag, CheckCircle2 } from "lucide-react";
import { authService } from "../../../services/auth";
import { customerService } from "../../../services/customer";
import { productService } from "../../../services/product";
import { orderService } from "../../../services/order.service";
import { Product, Customer } from "../../../services/types";

interface OrderItemRow {
  productId: string;
  quantity: number;
  key: string; // React list rendering key
}

export default function CreateOrderPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Guard & Authentication States
  const [isAuthorized, setIsAuthorized] = React.useState(false);
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [merchantId, setMerchantId] = React.useState<string | null>(null);
  const [userRole, setUserRole] = React.useState<string | null>(null);

  // Customer Input States
  const [customerMode, setCustomerMode] = React.useState<"guest" | "member">("guest");
  const [guestName, setGuestName] = React.useState("ลูกค้าทั่วไป");
  const [guestPhone, setGuestPhone] = React.useState("");
  const [selectedCustomerId, setSelectedCustomerId] = React.useState<string>("");

  // Order Detail States (starts with one empty row)
  const [rows, setRows] = React.useState<OrderItemRow[]>([
    { productId: "", quantity: 1, key: Math.random().toString(36).substring(2, 9) }
  ]);

  // UX Error & Loading States
  const [error, setError] = React.useState<string | null>(null);
  const [successAlert, setSuccessAlert] = React.useState(false);
  const [validationErrors, setValidationErrors] = React.useState<{
    guestName?: string;
    customer?: string;
    items?: string;
  }>({});

  // 1. Guard Check & Load Roles
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      document.title = "Create Order - POS Dashboard";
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

  // 2. Fetch Customers (Only enabled for OWNER role)
  const { data: customers = [] } = useQuery<Customer[]>({
    queryKey: ["customers", merchantId],
    queryFn: customerService.getCustomers,
    enabled: !!merchantId && userRole === "OWNER",
  });

  // 3. Fetch Product Catalog (Available for both OWNER & LABOR)
  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["products", merchantId],
    queryFn: productService.getProducts,
    enabled: !!merchantId,
  });

  // 4. Mutation to create order sequentially
  const createOrderMutation = useMutation({
    mutationFn: (data: {
      orderData: { merchantId: string; customerId?: string; guestName?: string; guestPhone?: string };
      items: { productId: string; quantity: number }[];
    }) => orderService.createOrderWithItems(data.orderData, data.items),
    onSuccess: (order) => {
      // Invalidate orders list cache
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      
      if (userRole === "OWNER") {
        // Redirect owner to checkout summary
        router.push(`/orders/${order.id}/checkout`);
      } else {
        // Cashier/Labor has no checkout access, show success notice and reset form
        setSuccessAlert(true);
        setGuestName("ลูกค้าทั่วไป");
        setGuestPhone("");
        setSelectedCustomerId("");
        setRows([
          { productId: "", quantity: 1, key: Math.random().toString(36).substring(2, 9) }
        ]);
        window.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(() => setSuccessAlert(false), 5000);
      }
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Failed to create order";
      setError(Array.isArray(msg) ? msg[0] : msg);
    }
  });

  // Pricing Helpers
  const getProductPrice = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return 0;

    let isWholesale = false;
    if (customerMode === "member" && selectedCustomerId) {
      const customer = customers.find((c) => c.id === selectedCustomerId);
      isWholesale = customer?.customerType === "WHOLESALE";
    }

    const price = isWholesale && Number(product.wholesalePrice) > 0
      ? Number(product.wholesalePrice)
      : Number(product.salePrice);

    return price;
  };

  const getRowSubtotal = (row: OrderItemRow) => {
    if (!row.productId) return 0;
    return getProductPrice(row.productId) * row.quantity;
  };

  const grandTotal = rows.reduce((acc, row) => acc + getRowSubtotal(row), 0);

  // Dynamic Row Actions
  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      { productId: "", quantity: 1, key: Math.random().toString(36).substring(2, 9) }
    ]);
  };

  const handleRemoveRow = (index: number) => {
    if (rows.length === 1) {
      // Keep at least one row, just reset it
      setRows([{ productId: "", quantity: 1, key: Math.random().toString(36).substring(2, 9) }]);
      return;
    }
    setRows((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateRow = (index: number, updates: Partial<OrderItemRow>) => {
    setRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, ...updates } : row))
    );
  };

  // Validation
  const validate = () => {
    const errors: typeof validationErrors = {};
    
    if (customerMode === "guest" && !guestName.trim()) {
      errors.guestName = "Guest name is required";
    }

    if (customerMode === "member" && !selectedCustomerId) {
      errors.customer = "Please select a registered member";
    }

    const invalidItems = rows.some((row) => !row.productId || row.quantity <= 0);
    if (invalidItems) {
      errors.items = "Please select products and specify valid quantities (> 0) for all rows";
    } else if (rows.length === 0) {
      errors.items = "Order must contain at least one product row";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setValidationErrors({});

    if (!merchantId) {
      setError("Cannot create order: No merchant associated with your user session.");
      return;
    }

    if (!validate()) return;

    const orderData = {
      merchantId,
      ...(customerMode === "member"
        ? { customerId: selectedCustomerId }
        : { guestName: guestName.trim(), guestPhone: guestPhone.trim() })
    };

    const items = rows.map((row) => ({
      productId: row.productId,
      quantity: row.quantity,
    }));

    createOrderMutation.mutate({ orderData, items });
  };

  const isSubmitting = createOrderMutation.isPending;

  if (checkingAuth) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthorized) return null;

  return (
    <main className="flex-1 p-4 md:p-8 bg-background transition-theme relative min-h-screen">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--color-secondary),_transparent_50%)] pointer-events-none opacity-40" />

      <div className="max-w-7xl mx-auto space-y-6 md:space-y-8 z-10 relative">
        {/* Header Section */}
        <div className="flex items-center gap-3.5 pb-5 border-b border-border">
          <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-foreground animate-in fade-in slide-in-from-top-1">
              Create New Order
            </h1>
            <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
              Initiate order items billing and print custom summaries
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm animate-in fade-in">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">Error</span>
              {error}
            </div>
          </div>
        )}

        {successAlert && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">Success</span>
              Order billing completed successfully. Ready for next transaction!
            </div>
          </div>
        )}

        <form onSubmit={handleConfirm} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Customer Input Card */}
          <div className="lg:col-span-4 bg-card border border-border rounded-2xl p-5 md:p-6 shadow-xs space-y-5 transition-theme">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground select-none">
                Customer Details
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Assign member CRM or checkout as Guest
              </p>
            </div>

            {/* Toggle Mode (Only visible for OWNER, since LABOR is write-only & cannot fetch members list) */}
            {userRole === "OWNER" && (
              <div className="grid grid-cols-2 gap-1 p-1 bg-secondary/50 rounded-xl border border-border/60">
                <button
                  type="button"
                  onClick={() => setCustomerMode("guest")}
                  className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-theme cursor-pointer ${
                    customerMode === "guest"
                      ? "bg-card text-foreground shadow-xs border border-border/40"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Guest Customer
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerMode("member")}
                  className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-theme cursor-pointer ${
                    customerMode === "member"
                      ? "bg-card text-foreground shadow-xs border border-border/40"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Member Account
                </button>
              </div>
            )}

            {/* Render Guest Form */}
            {customerMode === "guest" || userRole === "LABOR" ? (
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* Guest Name */}
                <div className="space-y-1.5">
                  <label htmlFor="guest-name" className="text-xs font-semibold text-muted-foreground select-none">
                    Guest Name
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                      <User className="w-4 h-4" />
                    </span>
                    <input
                      id="guest-name"
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="e.g. John Doe"
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                        validationErrors.guestName
                          ? "border-destructive focus:ring-destructive/30"
                          : "border-border focus:ring-ring/10"
                      }`}
                    />
                  </div>
                  {validationErrors.guestName && (
                    <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {validationErrors.guestName}
                    </p>
                  )}
                </div>

                {/* Guest Phone */}
                <div className="space-y-1.5">
                  <label htmlFor="guest-phone" className="text-xs font-semibold text-muted-foreground select-none">
                    Guest Phone Number
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                      <Phone className="w-4 h-4" />
                    </span>
                    <input
                      id="guest-phone"
                      type="tel"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="e.g. 0812345678"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring/10"
                    />
                  </div>
                </div>
              </div>
            ) : (
              // Render Member Select (Owner only)
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="space-y-1.5">
                  <label htmlFor="member-select" className="text-xs font-semibold text-muted-foreground select-none">
                    Select Member
                  </label>
                  <select
                    id="member-select"
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    disabled={isSubmitting}
                    className={`w-full px-3 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 appearance-none cursor-pointer ${
                      validationErrors.customer
                        ? "border-destructive focus:ring-destructive/30"
                        : "border-border focus:ring-ring/10"
                    }`}
                  >
                    <option value="">-- Choose Member CRM Account --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone}) - {c.customerType}
                      </option>
                    ))}
                  </select>
                  {validationErrors.customer && (
                    <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {validationErrors.customer}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Dynamic Order Items Card */}
          <div className="lg:col-span-8 bg-card border border-border rounded-2xl p-5 md:p-6 shadow-xs space-y-6 transition-theme">
            <div className="flex items-center justify-between border-b border-border/40 pb-4">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground select-none">
                  Order Items
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Assign products, set billing quantities, and verify pricing
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddRow}
                disabled={isSubmitting || productsLoading || products.length === 0}
                className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-bold transition-theme cursor-pointer select-none"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Item Row
              </button>
            </div>

            {/* Dynamic Items Table */}
            <div className="overflow-x-auto rounded-xl border border-border/80 bg-background transition-theme">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-secondary/35 text-xs font-semibold text-muted-foreground uppercase select-none">
                    <th className="px-4 py-3 w-1/2">Product</th>
                    <th className="px-4 py-3 w-1/6">Unit Price</th>
                    <th className="px-4 py-3 w-1/6">Qty</th>
                    <th className="px-4 py-3 w-1/6">Subtotal</th>
                    <th className="px-4 py-3 w-12 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 text-sm">
                  {productsLoading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-xs text-muted-foreground">
                        <div className="flex items-center justify-center gap-1.5">
                          <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                          <span>Loading products catalog...</span>
                        </div>
                      </td>
                    </tr>
                  ) : products.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-xs text-muted-foreground">
                        No products available. Add products to the catalog first.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, index) => {
                      const selectedPrice = getProductPrice(row.productId);
                      const subtotal = getRowSubtotal(row);
                      
                      return (
                        <tr key={row.key} className="hover:bg-secondary/15 transition-theme">
                          {/* Product Dropdown */}
                          <td className="px-4 py-3">
                            <select
                              value={row.productId}
                              onChange={(e) => handleUpdateRow(index, { productId: e.target.value })}
                              disabled={isSubmitting}
                              className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs md:text-sm outline-none focus:ring-1 focus:ring-ring/25 cursor-pointer appearance-none"
                            >
                              <option value="">-- Choose Product --</option>
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} ({p.sku})
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Unit Price */}
                          <td className="px-4 py-3 text-xs md:text-sm font-mono align-middle">
                            {row.productId ? (
                              <span>฿{selectedPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>

                          {/* Quantity */}
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={row.quantity}
                              onChange={(e) =>
                                handleUpdateRow(index, {
                                  quantity: Math.max(1, parseInt(e.target.value, 10) || 1)
                                })
                              }
                              disabled={isSubmitting}
                              className="w-16 bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs md:text-sm outline-none focus:ring-1 focus:ring-ring/25 text-center font-mono"
                            />
                          </td>

                          {/* Subtotal */}
                          <td className="px-4 py-3 text-xs md:text-sm font-semibold font-mono align-middle">
                            {row.productId ? (
                              <span>฿{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>

                          {/* Delete Action */}
                          <td className="px-4 py-3 text-center align-middle">
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(index)}
                              disabled={isSubmitting}
                              className="p-1.5 rounded-lg border border-transparent hover:border-destructive/10 text-muted-foreground hover:text-destructive hover:bg-destructive/5 active:scale-95 transition-theme cursor-pointer"
                              title="Delete row"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {validationErrors.items && (
              <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {validationErrors.items}
              </p>
            )}

            {/* Calculations and Actions Footer */}
            <div className="flex flex-col md:flex-row items-end md:items-center justify-between gap-4 pt-4 border-t border-border/40 select-none">
              {/* Grand Total */}
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Grand Total:</span>
                <span className="text-2xl font-bold font-mono text-foreground">
                  ฿{grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              {/* Confirm Submit button */}
              <button
                type="submit"
                disabled={isSubmitting || productsLoading || products.length === 0}
                className="w-full md:w-auto py-2.5 px-6 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-98 transition-theme cursor-pointer disabled:opacity-50 shadow-xs"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    <span>Processing Order...</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Confirm Order Billing</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
