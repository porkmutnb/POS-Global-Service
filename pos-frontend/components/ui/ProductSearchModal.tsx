"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, X, Loader2, Package, Tag } from "lucide-react";
import { productService } from "../../services/product";
import { Product } from "../../services/types";

interface ProductSearchModalProps {
  isOpen: boolean;
  merchantId: string;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

export function ProductSearchModal({
  isOpen,
  merchantId,
  onClose,
  onSelectProduct,
}: ProductSearchModalProps) {
  const [searchQuery, setSearchQuery] = React.useState("");

  // Handle key listeners for escape
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Retrieve products using react query
  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["products", merchantId],
    queryFn: productService.getProducts,
    enabled: isOpen && !!merchantId,
    staleTime: 2 * 60 * 1000,
  });

  const filteredProducts = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.sku.toLowerCase().includes(query)
    );
  }, [products, searchQuery]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      />

      {/* Modal Dialog Card */}
      <div className="w-full max-w-lg bg-card border border-border rounded-2xl flex flex-col max-h-[80vh] shadow-xl relative z-10 transition-transform duration-200 ease-out animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border select-none">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-foreground">Select Product</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-theme cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-6 py-4 border-b border-border/50 bg-secondary/5">
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
              <Search className="w-4.5 h-4.5" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product by name or SKU..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring/10"
              autoFocus
            />
          </div>
        </div>

        {/* Scrollable list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-10 space-y-2">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
              <p className="text-xs text-muted-foreground">Loading products...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-10 text-xs text-muted-foreground italic">
              {searchQuery ? "No products found matching search." : "No products available in stock."}
            </div>
          ) : (
            filteredProducts.map((product) => (
              <button
                key={product.id}
                onClick={() => {
                  onSelectProduct(product);
                  onClose();
                  setSearchQuery("");
                }}
                className="w-full p-3.5 rounded-xl border border-border bg-card hover:bg-secondary/40 text-left transition-theme cursor-pointer flex items-center justify-between gap-4 group"
              >
                <div className="space-y-1 min-w-0">
                  <p className="font-semibold text-foreground truncate group-hover:text-primary transition-colors text-sm">
                    {product.name}
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                      {product.sku}
                    </code>
                    <span className="text-[10px] text-muted-foreground italic">
                      unit: {product.unitType}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-bold text-foreground text-sm">
                    ฿{Number(product.salePrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    Wholesale: ฿{Number(product.wholesalePrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
