"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { User, Store, Users, UserCheck, LogOut, Menu, X, Shield, LayoutDashboard, ShoppingBag, Package, UserPlus, ShoppingCart } from "lucide-react";
import { authService } from "../services/auth";

export function Sidebar() {
  const pathname = usePathname();
  const [user, setUser] = React.useState<any>(null);
  const [isMobileOpen, setIsMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const currentUser = authService.getCurrentUser();
    setUser(currentUser);
    // Close mobile drawer on navigation
    setIsMobileOpen(false);
  }, [pathname]);

  // Hide sidebar on login page
  if (!pathname || pathname.startsWith("/login")) return null;
  if (!user) return null;

  const role = user.role?.toUpperCase();

  const getNavLinks = () => {
    const links = [];

    // All authenticated users can view their profile
    links.push({
      href: "/profile",
      label: "My Profile",
      icon: User,
    });

    if (role === "SUPER_ADMIN") {
      links.unshift({
        href: "/users/owner",
        label: "Create Owner",
        icon: UserCheck,
      });
    }

    if (role === "OWNER") {
      links.unshift(
        {
          href: "/dashboard",
          label: "Dashboard",
          icon: LayoutDashboard,
        },
        {
          href: "/merchants",
          label: "Store Management",
          icon: Store,
        },
        {
          href: "/orders/create",
          label: "Create Order",
          icon: ShoppingCart,
        },
        {
          href: "/orders",
          label: "Sales Invoices",
          icon: ShoppingBag,
        },
        {
          href: "/products",
          label: "Product Catalog",
          icon: Package,
        },
        {
          href: "/customers",
          label: "Customer Registry",
          icon: Users,
        },
        {
          href: "/users/labor",
          label: "Create Labor",
          icon: UserPlus,
        }
      );
    }

    if (role === "LABOR") {
      links.unshift(
        {
          href: "/orders/create",
          label: "Create Order",
          icon: ShoppingCart,
        },
        {
          href: "/orders",
          label: "Sales Invoices",
          icon: ShoppingBag,
        },
        {
          href: "/customers",
          label: "Register Customer",
          icon: Users,
        }
      );
    }

    return links;
  };

  const navLinks = getNavLinks();

  const handleLogout = () => {
    authService.logout();
  };

  const getRoleBadgeColor = (roleStr: string) => {
    switch (roleStr?.toUpperCase()) {
      case "SUPER_ADMIN":
        return "text-purple-600 bg-purple-50 dark:text-purple-400 dark:bg-purple-950/20";
      case "OWNER":
        return "text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/20";
      default:
        return "text-sky-600 bg-sky-50 dark:text-sky-400 dark:bg-sky-950/20";
    }
  };

  return (
    <>
      {/* Mobile Top Header */}
      <header className="flex md:hidden items-center justify-between px-6 py-4 bg-card border-b border-border text-foreground transition-theme sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <Shield className="w-6 h-6 text-primary" />
          <span className="font-bold tracking-tight">POS Global</span>
        </div>
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="p-1.5 rounded-lg border border-border bg-card text-foreground cursor-pointer hover:bg-secondary transition-theme"
          aria-label="Toggle menu"
        >
          {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="md:hidden fixed inset-0 bg-black/40 dark:bg-black/60 z-30 transition-opacity animate-in fade-in"
        />
      )}

      {/* Sidebar Drawer Container (Desktop: fixed side bar, Mobile: absolute slide drawer) */}
      <aside
        className={`fixed md:sticky top-0 left-0 h-screen w-64 bg-card border-r border-border text-foreground flex flex-col z-40 transition-transform duration-300 ease-out md:translate-x-0 shrink-0 p-6 select-none ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Logo Section */}
        <div className="hidden md:flex items-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-xl bg-primary/5 dark:bg-primary/10 border border-border flex items-center justify-center shadow-xs">
            <Shield className="w-5 h-5 text-primary" />
          </div>
          <span className="font-bold text-lg tracking-tight">POS Global</span>
        </div>

        {/* Navigation Link Menu */}
        <nav className="flex-1 space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-4">
            Dashboard Menu
          </p>
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition-theme ${
                  isActive
                    ? "bg-secondary text-primary shadow-xs border border-border/60"
                    : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer User & Logout panel */}
        <div className="pt-6 border-t border-border space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-secondary border border-border flex items-center justify-center text-sm font-bold shrink-0">
              {user.username?.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{user.username}</p>
              <span className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-md mt-0.5 border border-border/20 ${getRoleBadgeColor(user.role)}`}>
                {user.role}
              </span>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-destructive hover:bg-destructive/5 hover:text-destructive active:scale-98 transition-theme cursor-pointer border border-transparent hover:border-destructive/10"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
