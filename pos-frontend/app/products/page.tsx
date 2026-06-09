"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Package, Plus, AlertCircle, CheckCircle2, DollarSign, Tag, Layers, Edit, X } from "lucide-react";
import { productService } from "../../services/product";
import { authService } from "../../services/auth";
import { Product } from "../../services/types";
import { DataTable, Column } from "../../components/ui/DataTable";

export default function ProductManagementPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Guard States
  const [isAuthorized, setIsAuthorized] = React.useState(false);
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [merchantId, setMerchantId] = React.useState<string | null>(null);
  const [userRole, setUserRole] = React.useState<string | null>(null);

  // Form Fields (Create)
  const [name, setName] = React.useState("");
  const [unitType, setUnitType] = React.useState("pcs");
  const [basePrice, setBasePrice] = React.useState("");
  const [salePrice, setSalePrice] = React.useState("");
  const [wholesalePrice, setWholesalePrice] = React.useState("");

  // Edit Modal States
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);
  const [editingProduct, setEditingProduct] = React.useState<Product | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editUnitType, setEditUnitType] = React.useState("pcs");
  const [editBasePrice, setEditBasePrice] = React.useState("");
  const [editSalePrice, setEditSalePrice] = React.useState("");
  const [editWholesalePrice, setEditWholesalePrice] = React.useState("");

  // Feedback & Validation States
  const [successToast, setSuccessToast] = React.useState<string | null>(null);
  const [editError, setEditError] = React.useState<string | null>(null);
  const [editValidationErrors, setEditValidationErrors] = React.useState<{
    name?: string;
    basePrice?: string;
    salePrice?: string;
    wholesalePrice?: string;
  }>({});

  // UX States
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);
  const [validationErrors, setValidationErrors] = React.useState<{
    name?: string;
    basePrice?: string;
    salePrice?: string;
    wholesalePrice?: string;
  }>({});

  // Update Product Mutation
  const updateProductMutation = useMutation({
    mutationFn: (data: { productId: string; updateData: any }) =>
      productService.updateProduct(data.productId, data.updateData),
    onSuccess: () => {
      // Invalidate the react-query product cache to reload table
      queryClient.invalidateQueries({ queryKey: ["products", merchantId] });
      setIsEditModalOpen(false);
      
      // Toast message feedback
      setSuccessToast("Product updated successfully!");
      setTimeout(() => setSuccessToast(null), 4000);
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Failed to update product";
      setEditError(Array.isArray(msg) ? msg[0] : msg);
    }
  });

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      document.title = "Product Management - POS Dashboard";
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
    setUserRole(role);
    setCheckingAuth(false);
  }, [router]);

  // TanStack Query for product listing
  const {
    data: products = [],
    isLoading: loadingList,
  } = useQuery<Product[]>({
    queryKey: ["products", merchantId],
    queryFn: productService.getProducts,
    enabled: !!merchantId,
    staleTime: 2 * 60 * 1000, // 2 minutes fresh time
    gcTime: 10 * 60 * 1000, // 10 minutes cache retention
  });

  const validate = () => {
    const errors: typeof validationErrors = {};
    const base = Number(basePrice);
    const sale = Number(salePrice);
    const wholesale = Number(wholesalePrice);

    if (!name.trim()) {
      errors.name = "Product name is required";
    }
    if (basePrice === "" || isNaN(base) || base < 0) {
      errors.basePrice = "Invalid cost price";
    }
    if (salePrice === "" || isNaN(sale) || sale < 0) {
      errors.salePrice = "Invalid sale price";
    }
    if (wholesalePrice === "" || isNaN(wholesale) || wholesale < 0) {
      errors.wholesalePrice = "Invalid wholesale price";
    }

    if (!errors.basePrice && !errors.salePrice && !errors.wholesalePrice) {
      if (base > 0 && wholesale > 0 && sale > 0) {
        if (base >= wholesale) {
          errors.wholesalePrice = `Wholesale price (${wholesale}) must be greater than cost (${base})`;
        }
        if (wholesale >= sale) {
          errors.salePrice = `Retail price (${sale}) must be greater than wholesale (${wholesale})`;
        }
      } else if (base === 0 && wholesale === 0 && sale === 0) {
        errors.basePrice = "Prices cannot all be zero";
      }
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
      setError("Cannot create product: Setup a merchant store profile first.");
      return;
    }

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await productService.createProduct({
        merchantId,
        name: name.trim(),
        unitType,
        basePrice: Number(basePrice),
        salePrice: Number(salePrice),
        wholesalePrice: Number(wholesalePrice),
      });

      setSuccess(true);
      setName("");
      setUnitType("pcs");
      setBasePrice("");
      setSalePrice("");
      setWholesalePrice("");
      
      // Invalidate the react-query product cache to auto-trigger refetching
      queryClient.invalidateQueries({ queryKey: ["products", merchantId] });
    } catch (err: any) {
      const msg = err.response?.data?.message || "Failed to create product";
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEditModal = (product: Product) => {
    setEditingProduct(product);
    setEditName(product.name);
    setEditUnitType(product.unitType);
    setEditBasePrice(String(product.basePrice));
    setEditSalePrice(String(product.salePrice));
    setEditWholesalePrice(String(product.wholesalePrice));
    
    setEditError(null);
    setEditValidationErrors({});
    setIsEditModalOpen(true);
  };

  const validateEdit = () => {
    const errors: typeof editValidationErrors = {};
    const base = Number(editBasePrice);
    const sale = Number(editSalePrice);
    const wholesale = Number(editWholesalePrice);

    if (!editName.trim()) {
      errors.name = "Product name is required";
    }
    if (editBasePrice === "" || isNaN(base) || base < 0) {
      errors.basePrice = "Invalid cost price";
    }
    if (editSalePrice === "" || isNaN(sale) || sale < 0) {
      errors.salePrice = "Invalid sale price";
    }
    if (editWholesalePrice === "" || isNaN(wholesale) || wholesale < 0) {
      errors.wholesalePrice = "Invalid wholesale price";
    }

    if (!errors.basePrice && !errors.salePrice && !errors.wholesalePrice) {
      if (base > 0 && wholesale > 0 && sale > 0) {
        if (base >= wholesale) {
          errors.wholesalePrice = `Wholesale price (${wholesale}) must be greater than cost (${base})`;
        }
        if (wholesale >= sale) {
          errors.salePrice = `Retail price (${sale}) must be greater than wholesale (${wholesale})`;
        }
      } else if (base === 0 && wholesale === 0 && sale === 0) {
        errors.basePrice = "Prices cannot all be zero";
      }
    }

    setEditValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const columns: Column<Product>[] = [
    { key: "name", header: "Name", sortable: true },
    { key: "sku", header: "SKU", sortable: true, render: (row) => <code className="font-mono bg-secondary px-1.5 py-0.5 rounded text-xs">{row.sku}</code> },
    { key: "unitType", header: "Unit", sortable: true },
    {
      key: "basePrice",
      header: "Cost",
      sortable: true,
      render: (row) => <span>฿{Number(row.basePrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
    },
    {
      key: "wholesalePrice",
      header: "Wholesale",
      sortable: true,
      render: (row) => <span>฿{Number(row.wholesalePrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
    },
    {
      key: "salePrice",
      header: "Retail",
      sortable: true,
      render: (row) => <span className="font-bold">฿{Number(row.salePrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
    },
    {
      key: "actions",
      header: "Action",
      sortable: false,
      render: (row) => (
        userRole === "OWNER" ? (
          <button
            onClick={() => handleOpenEditModal(row)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-secondary text-foreground text-xs font-semibold active:scale-95 transition-theme shadow-xs cursor-pointer"
          >
            <Edit className="w-3.5 h-3.5" />
            Edit
          </button>
        ) : (
          <span className="text-xs text-muted-foreground italic">Read-only</span>
        )
      )
    }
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
            <Package className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Product Catalog
            </h1>
            <p className="text-xs text-muted-foreground">
              Manage inventory products and pricing configurations
            </p>
          </div>
        </div>

        {!merchantId ? (
          <div className="p-6 rounded-2xl bg-destructive/10 border border-destructive/20 max-w-lg mx-auto text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-destructive mx-auto" />
            <h2 className="text-sm font-bold text-foreground">Merchant Store Setup Required</h2>
            <p className="text-xs text-muted-foreground">
              Please setup your Merchant store details first in "Store Management" before creating products.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 bg-card border border-border rounded-2xl p-6 shadow-xs transition-theme">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-6 select-none">
                Add New Product
              </h2>

              {userRole !== "OWNER" ? (
                <div className="p-4 rounded-xl bg-secondary/50 border border-border text-xs text-muted-foreground text-center">
                  Only store Owners have permission to create products. Staff members have read-only access.
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {success && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs animate-in fade-in">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>Product added successfully!</span>
                    </div>
                  )}

                  {error && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs animate-in fade-in">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="prod-name" className="text-xs font-semibold text-muted-foreground">
                      Product Name
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                        <Tag className="w-4 h-4" />
                      </span>
                      <input
                        id="prod-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        disabled={isSubmitting}
                        placeholder="e.g. Arabica Coffee Beans"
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
                    <label htmlFor="prod-unitType" className="text-xs font-semibold text-muted-foreground">
                      Unit Type
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground pointer-events-none">
                        <Layers className="w-4 h-4" />
                      </span>
                      <select
                        id="prod-unitType"
                        value={unitType}
                        onChange={(e) => setUnitType(e.target.value)}
                        disabled={isSubmitting}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring/10 appearance-none cursor-pointer"
                      >
                        <option value="pcs">Pieces (pcs)</option>
                        <option value="pack">Pack</option>
                        <option value="box">Box</option>
                        <option value="kg">Kilogram (kg)</option>
                        <option value="g">Gram (g)</option>
                        <option value="l">Liter (l)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="prod-basePrice" className="text-xs font-semibold text-muted-foreground">
                      Cost (Base Price)
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                        <DollarSign className="w-4 h-4" />
                      </span>
                      <input
                        id="prod-basePrice"
                        type="number"
                        step="0.01"
                        min="0"
                        value={basePrice}
                        onChange={(e) => setBasePrice(e.target.value)}
                        disabled={isSubmitting}
                        placeholder="0.00"
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                          validationErrors.basePrice
                            ? "border-destructive focus:ring-destructive/30"
                            : "border-border focus:ring-ring/10"
                        }`}
                      />
                    </div>
                    {validationErrors.basePrice && (
                      <p className="text-xs text-destructive mt-1">{validationErrors.basePrice}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="prod-wholesalePrice" className="text-xs font-semibold text-muted-foreground">
                      Wholesale Price
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                        <DollarSign className="w-4 h-4" />
                      </span>
                      <input
                        id="prod-wholesalePrice"
                        type="number"
                        step="0.01"
                        min="0"
                        value={wholesalePrice}
                        onChange={(e) => setWholesalePrice(e.target.value)}
                        disabled={isSubmitting}
                        placeholder="0.00"
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                          validationErrors.wholesalePrice
                            ? "border-destructive focus:ring-destructive/30"
                            : "border-border focus:ring-ring/10"
                        }`}
                      />
                    </div>
                    {validationErrors.wholesalePrice && (
                      <p className="text-xs text-destructive mt-1">{validationErrors.wholesalePrice}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="prod-salePrice" className="text-xs font-semibold text-muted-foreground">
                      Retail Price (Sale Price)
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                        <DollarSign className="w-4 h-4" />
                      </span>
                      <input
                        id="prod-salePrice"
                        type="number"
                        step="0.01"
                        min="0"
                        value={salePrice}
                        onChange={(e) => setSalePrice(e.target.value)}
                        disabled={isSubmitting}
                        placeholder="0.00"
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                          validationErrors.salePrice
                            ? "border-destructive focus:ring-destructive/30"
                            : "border-border focus:ring-ring/10"
                        }`}
                      />
                    </div>
                    {validationErrors.salePrice && (
                      <p className="text-xs text-destructive mt-1">{validationErrors.salePrice}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-98 transition-theme cursor-pointer disabled:opacity-50 mt-6 shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    {isSubmitting ? "Adding..." : "Add Product"}
                  </button>
                </form>
              )}
            </div>

            <div className="lg:col-span-8 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground select-none">
                Product Records
              </h2>
              <DataTable
                columns={columns}
                data={products}
                loading={loadingList}
                emptyMessage="No products created yet. Add your first product on the left."
              />
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal Dialog */}
      {isEditModalOpen && editingProduct && (
        <div className="fixed inset-0 bg-black/40 dark:bg-black/60 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-card border border-border w-full max-w-lg rounded-2xl shadow-xl overflow-hidden transition-theme animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border select-none">
              <div className="flex items-center gap-2">
                <Edit className="w-4 h-4 text-primary" />
                <h3 className="font-bold text-foreground">Edit Product Details</h3>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-theme cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!validateEdit()) return;
                updateProductMutation.mutate({
                  productId: editingProduct.id,
                  updateData: {
                    name: editName.trim(),
                    unitType: editUnitType,
                    basePrice: Number(editBasePrice),
                    salePrice: Number(editSalePrice),
                    wholesalePrice: Number(editWholesalePrice),
                  }
                });
              }}
              className="p-6 space-y-4"
            >
              {editError && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs animate-in fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{editError}</span>
                </div>
              )}

              {/* Product Name */}
              <div className="space-y-1.5">
                <label htmlFor="edit-name" className="text-xs font-semibold text-muted-foreground select-none">Product Name</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                    <Tag className="w-4 h-4" />
                  </span>
                  <input
                    id="edit-name"
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    disabled={updateProductMutation.isPending}
                    className={`w-full pl-10 pr-4 py-2 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                      editValidationErrors.name
                        ? "border-destructive focus:ring-destructive/30"
                        : "border-border focus:ring-ring/10"
                    }`}
                  />
                </div>
                {editValidationErrors.name && (
                  <p className="text-xs text-destructive mt-1">{editValidationErrors.name}</p>
                )}
              </div>

              {/* Unit Type */}
              <div className="space-y-1.5">
                <label htmlFor="edit-unitType" className="text-xs font-semibold text-muted-foreground select-none">Unit Type</label>
                <select
                  id="edit-unitType"
                  value={editUnitType}
                  onChange={(e) => setEditUnitType(e.target.value)}
                  disabled={updateProductMutation.isPending}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring/10 cursor-pointer"
                >
                  <option value="pcs">Pieces (pcs)</option>
                  <option value="pack">Pack</option>
                  <option value="box">Box</option>
                  <option value="kg">Kilogram (kg)</option>
                  <option value="g">Gram (g)</option>
                  <option value="l">Liter (l)</option>
                </select>
              </div>

              {/* Cost Price */}
              <div className="space-y-1.5">
                <label htmlFor="edit-basePrice" className="text-xs font-semibold text-muted-foreground select-none">Cost (Base Price)</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                    <DollarSign className="w-4 h-4" />
                  </span>
                  <input
                    id="edit-basePrice"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editBasePrice}
                    onChange={(e) => setEditBasePrice(e.target.value)}
                    disabled={updateProductMutation.isPending}
                    className={`w-full pl-10 pr-4 py-2 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                      editValidationErrors.basePrice
                        ? "border-destructive focus:ring-destructive/30"
                        : "border-border focus:ring-ring/10"
                    }`}
                  />
                </div>
                {editValidationErrors.basePrice && (
                  <p className="text-xs text-destructive mt-1">{editValidationErrors.basePrice}</p>
                )}
              </div>

              {/* Wholesale Price */}
              <div className="space-y-1.5">
                <label htmlFor="edit-wholesalePrice" className="text-xs font-semibold text-muted-foreground select-none">Wholesale Price</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                    <DollarSign className="w-4 h-4" />
                  </span>
                  <input
                    id="edit-wholesalePrice"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editWholesalePrice}
                    onChange={(e) => setEditWholesalePrice(e.target.value)}
                    disabled={updateProductMutation.isPending}
                    className={`w-full pl-10 pr-4 py-2 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                      editValidationErrors.wholesalePrice
                        ? "border-destructive focus:ring-destructive/30"
                        : "border-border focus:ring-ring/10"
                    }`}
                  />
                </div>
                {editValidationErrors.wholesalePrice && (
                  <p className="text-xs text-destructive mt-1">{editValidationErrors.wholesalePrice}</p>
                )}
              </div>

              {/* Retail Price */}
              <div className="space-y-1.5">
                <label htmlFor="edit-salePrice" className="text-xs font-semibold text-muted-foreground select-none">Retail Price (Sale Price)</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                    <DollarSign className="w-4 h-4" />
                  </span>
                  <input
                    id="edit-salePrice"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editSalePrice}
                    onChange={(e) => setEditSalePrice(e.target.value)}
                    disabled={updateProductMutation.isPending}
                    className={`w-full pl-10 pr-4 py-2 rounded-xl border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 ${
                      editValidationErrors.salePrice
                        ? "border-destructive focus:ring-destructive/30"
                        : "border-border focus:ring-ring/10"
                    }`}
                  />
                </div>
                {editValidationErrors.salePrice && (
                  <p className="text-xs text-destructive mt-1">{editValidationErrors.salePrice}</p>
                )}
              </div>

              {/* Modal Footer / Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  disabled={updateProductMutation.isPending}
                  className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-sm font-semibold active:scale-98 transition-theme cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateProductMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 active:scale-98 transition-theme cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  {updateProductMutation.isPending ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {successToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-500 border border-emerald-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 animate-in slide-in-from-bottom-5 duration-300 select-none">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="text-sm font-semibold">{successToast}</span>
        </div>
      )}
    </main>
  );
}
