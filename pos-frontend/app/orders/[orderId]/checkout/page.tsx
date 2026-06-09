"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, AlertCircle, ShoppingBag, Receipt, User, Phone, CheckCircle2, Edit, Trash2, Plus, Loader2, X } from "lucide-react";
import { orderService } from "../../../../services/order";
import { authService } from "../../../../services/auth";
import { Order, OrderItem } from "../../../../services/types";
import { ConfirmModal } from "../../../../components/ui/ConfirmModal";
import { ProductSearchModal } from "../../../../components/ui/ProductSearchModal";

export default function OrderCheckoutSummaryPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const orderId = params?.orderId as string;

  // Guard States
  const [isAuthorized, setIsAuthorized] = React.useState(false);
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [merchantId, setMerchantId] = React.useState<string | null>(null);
  const [userRole, setUserRole] = React.useState<string | null>(null);

  // Edit Mode States
  const [isEditMode, setIsEditMode] = React.useState(false);
  const [localItems, setLocalItems] = React.useState<OrderItem[]>([]);
  const [isProductSearchOpen, setIsProductSearchOpen] = React.useState(false);

  // Deletion Modal States
  const [isDeleteModalOpen, setIsDeleteModalOpen] = React.useState(false);
  const [itemToDelete, setItemToDelete] = React.useState<OrderItem | null>(null);
  const [deleteLoading, setDeleteLoading] = React.useState(false);

  // Checkout Modal States
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = React.useState(false);
  const [checkoutLoading, setCheckoutLoading] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  
  // UX Feedback States
  const [isSaving, setIsSaving] = React.useState(false);
  const [successToast, setSuccessToast] = React.useState<string | null>(null);
  const [errorToast, setErrorToast] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      document.title = "Checkout Invoice - POS Dashboard";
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

  // TanStack Query for order details
  const {
    data: order,
    isLoading: loading,
    error,
  } = useQuery<Order>({
    queryKey: ["order", orderId, merchantId],
    queryFn: () => orderService.getCheckoutSummary(orderId),
    enabled: !!orderId && !!merchantId && isAuthorized,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  // Sync db items to local state
  React.useEffect(() => {
    if (order?.items) {
      setLocalItems(order.items);
    }
  }, [order]);

  // Local Grand Total Calculator for unsaved inline changes
  const localGrandTotal = React.useMemo(() => {
    return localItems.reduce((acc, item) => {
      return acc + (Number(item.quantity) * Number(item.priceAtSale));
    }, 0);
  }, [localItems]);

  // handle checkout confirmation
  const handleCheckoutConfirm = async () => {
    if (!orderId || !merchantId) return;
    
    setCheckoutLoading(true);
    setErrorToast(null);
    try {
      await orderService.checkout(orderId);
      setSuccess(true);
      setIsCheckoutModalOpen(false);
      
      queryClient.invalidateQueries({ queryKey: ["orders", merchantId] });
      queryClient.invalidateQueries({ queryKey: ["order", orderId, merchantId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", merchantId] });

      setTimeout(() => {
        router.push("/orders");
      }, 1500);
    } catch (err: any) {
      const msg = err.response?.data?.message || "Failed to complete checkout";
      setErrorToast(Array.isArray(msg) ? msg[0] : msg);
      setTimeout(() => setErrorToast(null), 4000);
      setIsCheckoutModalOpen(false);
    } finally {
      setCheckoutLoading(false);
    }
  };

  // Open item delete confirm modal
  const handleOpenDeleteConfirm = (item: OrderItem) => {
    setItemToDelete(item);
    setIsDeleteModalOpen(true);
  };

  // Confirm item deletion
  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
    
    setDeleteLoading(true);
    try {
      if (String(itemToDelete.id).startsWith("temp-")) {
        // Local temporary item - just remove from state
        setLocalItems(prev => prev.filter(x => x.id !== itemToDelete.id));
        setSuccessToast("Item removed from selection.");
        setTimeout(() => setSuccessToast(null), 3000);
      } else {
        // Backend persisted item - delete from db
        await orderService.deleteOrderItem(itemToDelete.id);
        
        queryClient.invalidateQueries({ queryKey: ["order", orderId, merchantId] });
        queryClient.invalidateQueries({ queryKey: ["orders", merchantId] });
        setSuccessToast("Item deleted from order successfully.");
        setTimeout(() => setSuccessToast(null), 3000);
      }
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
    } catch (err: any) {
      const msg = err.response?.data?.message || "Failed to delete item";
      setErrorToast(Array.isArray(msg) ? msg[0] : msg);
      setTimeout(() => setErrorToast(null), 4000);
    } finally {
      setDeleteLoading(false);
    }
  };

  // Handle selected product from stock search modal
  const handleSelectProduct = (product: any) => {
    setLocalItems(prev => {
      const existing = prev.find(x => x.productId === product.id);
      if (existing) {
        // Increment quantity of existing item
        return prev.map(x =>
          x.productId === product.id
            ? { ...x, quantity: Number(x.quantity) + 1 }
            : x
        );
      } else {
        // Resolve sale price based on customer wholesale status
        let isWholesale = false;
        if (order?.customer) {
          isWholesale = order.customer.customerType === 'WHOLESALE';
        }
        const selectedPrice = isWholesale && Number(product.wholesalePrice) > 0 ? product.wholesalePrice : product.salePrice;

        // Add new item with temp ID
        return [
          ...prev,
          {
            id: `temp-${Date.now()}`,
            orderId,
            productId: product.id,
            quantity: 1,
            priceAtSale: selectedPrice,
            product: {
              id: product.id,
              name: product.name,
              sku: product.sku,
              unitType: product.unitType,
              basePrice: product.basePrice,
              salePrice: product.salePrice,
              wholesalePrice: product.wholesalePrice,
              merchantId: product.merchantId,
              productCode: product.productCode,
              createdAt: product.createdAt,
              updatedAt: product.updatedAt
            }
          }
        ];
      }
    });
    setSuccessToast(`Added ${product.name} to order.`);
    setTimeout(() => setSuccessToast(null), 2500);
  };

  // Save quantity modifications and additions to backend
  const handleSaveChanges = async () => {
    // 1. Client-Side Input Validations
    const invalidQty = localItems.some(
      x => x.quantity === "" || isNaN(Number(x.quantity)) || Number(x.quantity) <= 0
    );
    if (invalidQty) {
      setErrorToast("Quantity must be a number greater than zero.");
      setTimeout(() => setErrorToast(null), 4000);
      return;
    }

    setIsSaving(true);
    setErrorToast(null);
    try {
      const savePromises = [];
      for (const item of localItems) {
        if (String(item.id).startsWith("temp-")) {
          // POST new item addition
          savePromises.push(
            orderService.addOrderItem(orderId, item.productId, Number(item.quantity))
          );
        } else {
          // PATCH quantity change only if it differs from db
          const original = order?.items?.find(x => x.id === item.id);
          if (original && Number(original.quantity) !== Number(item.quantity)) {
            savePromises.push(
              orderService.updateOrderItem(item.id, Number(item.quantity))
            );
          }
        }
      }

      await Promise.all(savePromises);
      
      // Sync cache states
      await queryClient.invalidateQueries({ queryKey: ["order", orderId, merchantId] });
      await queryClient.invalidateQueries({ queryKey: ["orders", merchantId] });
      
      setSuccessToast("Order modifications saved successfully!");
      setTimeout(() => setSuccessToast(null), 3000);
      setIsEditMode(false);
    } catch (err: any) {
      const msg = err.response?.data?.message || "Failed to save order changes";
      setErrorToast(Array.isArray(msg) ? msg[0] : msg);
      setTimeout(() => setErrorToast(null), 4000);
    } finally {
      setIsSaving(false);
    }
  };

  // Cancel edit mode and discard edits
  const handleCancelEdit = () => {
    if (order?.items) {
      setLocalItems(order.items);
    }
    setIsEditMode(false);
    setErrorToast(null);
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

  const getErrorMessage = () => {
    if (errorToast) return errorToast;
    if (error) return (error as any).response?.data?.message || "Failed to load checkout invoice details.";
    return null;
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
    <main className="flex-1 p-6 md:p-10 bg-background transition-theme relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--color-secondary),_transparent_50%)] pointer-events-none opacity-40" />

      <div className="max-w-3xl mx-auto space-y-6 z-10 relative">
        {/* Header Bar */}
        <div className="flex items-center gap-4 pb-4 border-b border-border">
          <button
            onClick={() => router.push(userRole === "OWNER" ? "/orders" : "/orders/create")}
            disabled={isEditMode || isSaving}
            className="p-2 rounded-xl border border-border bg-card text-foreground hover:bg-secondary active:scale-95 transition-theme cursor-pointer disabled:opacity-50"
            title="Back to orders list"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          
          <div className="flex-1 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-primary/5 dark:bg-primary/10 border border-border flex items-center justify-center">
                <Receipt className="w-4.5 h-4.5 text-primary" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-foreground">
                  {isEditMode ? "Modify Invoice Order" : "Checkout Summary"}
                </h1>
                <p className="text-xs text-muted-foreground">
                  {isEditMode ? "Edit quantities, add stock items, or remove details" : "Verify and finalize order invoice transaction"}
                </p>
              </div>
            </div>

            {order?.paymentStatus === "PENDING" && !isEditMode && (
              <button
                onClick={() => setIsEditMode(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-semibold active:scale-95 transition-theme shadow-xs cursor-pointer"
              >
                <Edit className="w-3.5 h-3.5" />
                Edit Order
              </button>
            )}
          </div>
        </div>

        {/* Error Feedback Banner */}
        {(error || errorToast) && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm animate-in fade-in">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">Error</span>
              {getErrorMessage()}
            </div>
          </div>
        )}

        {/* Success Feedback Banner */}
        {success && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">Checkout Complete</span>
              Order payment finalized. Redirecting back to order transactions...
            </div>
          </div>
        )}

        {order && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Metadata Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-card border border-border flex flex-col justify-between transition-theme shadow-xs">
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block mb-2">Order Identification</span>
                <div className="flex items-center justify-between">
                  <code className="font-mono text-sm font-bold bg-secondary px-2 py-0.5 rounded text-foreground">{order.sku}</code>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadge(order.paymentStatus)}`}>
                    {order.paymentStatus}
                  </span>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-card border border-border flex flex-col justify-between transition-theme shadow-xs">
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider block mb-2">Customer Profile</span>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-muted-foreground" />
                    {order.customer?.name || order.guestName || "ลูกค้าทั่วไป"}
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                    {order.customer?.phone || order.guestPhone || "N/A"}
                  </p>
                </div>
              </div>
            </div>

            {/* Bill Table Card */}
            <div className="rounded-2xl bg-card border border-border overflow-hidden transition-theme shadow-xs">
              <div className="px-5 py-4 border-b border-border/60 bg-secondary/15 flex items-center justify-between select-none">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4 text-muted-foreground" />
                  Itemized Bill {isEditMode && <span className="text-primary font-semibold text-[10px] lowercase tracking-normal">(editing mode)</span>}
                </h2>
                
                {isEditMode && (
                  <button
                    type="button"
                    onClick={() => setIsProductSearchOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 active:scale-95 transition-theme shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Add Product
                  </button>
                )}
              </div>

              {/* Table Data */}
              <div className="divide-y divide-border/60">
                {localItems.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground italic">
                    No items in this order. Add products above.
                  </div>
                ) : (
                  localItems.map((item) => {
                    const price = Number(item.priceAtSale);
                    const qty = Number(item.quantity) || 0;
                    const subtotal = qty * price;

                    return (
                      <div
                        key={item.id}
                        className="px-5 py-3.5 flex items-center justify-between text-sm hover:bg-secondary/10 transition-theme"
                      >
                        <div className="space-y-0.5 min-w-0 flex-1 pr-4">
                          <p className="font-semibold text-foreground truncate">
                            {item.product?.name || "Product Item"}
                          </p>
                          <div className="flex items-center gap-2">
                            <code className="text-[10px] font-mono text-muted-foreground bg-secondary px-1 py-0.2 rounded">
                              {item.product?.sku}
                            </code>
                            <span className="text-[10px] text-muted-foreground">
                              unit: {item.product?.unitType || "pcs"}
                            </span>
                          </div>
                        </div>

                        {/* Quantity Inline Editor / Text display */}
                        <div className="flex items-center gap-4 shrink-0 text-right">
                          {isEditMode ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">Qty:</span>
                              <input
                                type="number"
                                min="1"
                                step="1"
                                value={item.quantity}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setLocalItems(prev =>
                                    prev.map(x =>
                                      x.id === item.id ? { ...x, quantity: val as any } : x
                                    )
                                  );
                                }}
                                className="w-16 px-2 py-1 rounded-lg border border-border bg-background text-foreground text-sm font-semibold text-center outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                              />
                            </div>
                          ) : (
                            <div className="text-right">
                              <p className="text-xs font-medium text-foreground">
                                {qty} {item.product?.unitType || "pcs"}
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                @ ฿{price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                          )}

                          <div className="w-24 text-right">
                            <p className="font-bold text-foreground">
                              ฿{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </p>
                          </div>

                          {/* Delete Item Actions (only in edit mode) */}
                          {isEditMode && (
                            <button
                              type="button"
                              onClick={() => handleOpenDeleteConfirm(item)}
                              className="p-1.5 rounded-lg border border-border bg-card text-destructive hover:bg-destructive/5 hover:border-destructive/20 transition-theme cursor-pointer active:scale-90"
                              title="Delete item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Total Summary */}
              <div className="bg-secondary/25 p-5 flex items-center justify-between border-t border-border">
                <span className="text-sm font-bold text-muted-foreground">Grand Total Due</span>
                <span className="text-xl font-bold tracking-tight text-foreground">
                  ฿{localGrandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Bottom Actions Panels */}
            <div className="flex justify-end gap-3.5">
              {isEditMode ? (
                <>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={isSaving}
                    className="px-4.5 py-2.5 text-sm font-semibold rounded-xl border border-border bg-card hover:bg-secondary text-foreground active:scale-95 transition-theme cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveChanges}
                    disabled={isSaving || localItems.length === 0}
                    className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 active:scale-95 transition-theme cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Save Changes</span>
                      </>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => router.push(userRole === "OWNER" ? "/orders" : "/orders/create")}
                    className="px-4.5 py-2.5 text-sm font-semibold rounded-xl border border-border bg-card hover:bg-secondary text-foreground active:scale-95 transition-theme cursor-pointer"
                  >
                    Back
                  </button>
                  
                  {order.paymentStatus === "PENDING" && userRole === "OWNER" && (
                    <button
                      type="button"
                      onClick={() => setIsCheckoutModalOpen(true)}
                      className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 active:scale-95 transition-theme cursor-pointer flex items-center gap-1.5 shadow-xs"
                    >
                      <Check className="w-4 h-4" />
                      Confirm Checkout
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Modals */}
      {order && (
        <ConfirmModal
          isOpen={isCheckoutModalOpen}
          title="Confirm Checkout Close"
          message={`Are you sure you want to finalize payment checkout for order ${order.sku}? This will close the invoice, settle the grand total amount of ฿${localGrandTotal.toLocaleString()}, and mark the order as COMPLETE.`}
          confirmText="Confirm Settlement"
          cancelText="Cancel"
          onConfirm={handleCheckoutConfirm}
          onClose={() => setIsCheckoutModalOpen(false)}
          loading={checkoutLoading}
        />
      )}

      {/* Item Delete Confirm Modal */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Remove Order Item"
        message={`Are you sure you want to remove "${itemToDelete?.product?.name}" from this order invoice? This will delete the item record and recalculate the grand total.`}
        confirmText="Remove Item"
        cancelText="Cancel"
        onConfirm={handleDeleteConfirm}
        onClose={() => setIsDeleteModalOpen(false)}
        loading={deleteLoading}
      />

      {/* Product stock search overlay modal */}
      {merchantId && (
        <ProductSearchModal
          isOpen={isProductSearchOpen}
          merchantId={merchantId}
          onClose={() => setIsProductSearchOpen(false)}
          onSelectProduct={handleSelectProduct}
        />
      )}

      {/* Floating Alert Feedback Toast */}
      {successToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-500 border border-emerald-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 animate-in slide-in-from-bottom-5 duration-300 select-none">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="text-sm font-semibold">{successToast}</span>
        </div>
      )}
    </main>
  );
}
