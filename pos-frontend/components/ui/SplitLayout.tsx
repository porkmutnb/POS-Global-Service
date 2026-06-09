import * as React from "react";
import { LucideIcon } from "lucide-react";

interface SplitLayoutProps {
  form: React.ReactNode;
  table: React.ReactNode;
  title: string;
  subtitle?: string;
  icon?: LucideIcon | React.ReactNode;
}

export function SplitLayout({
  form,
  table,
  title,
  subtitle,
  icon: Icon,
}: SplitLayoutProps) {
  const renderIcon = () => {
    if (!Icon) return null;
    // If it's a function (component type), instantiate it
    if (typeof Icon === "function") {
      const IconComponent = Icon as React.ComponentType<{ className?: string }>;
      return <IconComponent className="w-5 h-5 text-primary" />;
    }
    return Icon;
  };

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-8 space-y-6 md:space-y-8 animate-in fade-in duration-300">
      {/* Header section with modern minimal style */}
      <div className="flex items-center gap-3.5 pb-5 border-b border-border">
        {Icon && (
          <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
            {renderIcon()}
          </div>
        )}
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Grid container with split layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side - Form Container (Col Span 4 on desktop, full-width on mobile) */}
        <div className="lg:col-span-5 xl:col-span-4 w-full">
          <div className="rounded-2xl border border-border bg-card p-6 md:p-7 shadow-xs transition-theme">
            {form}
          </div>
        </div>

        {/* Right Side - Table Container (Col Span 8 on desktop, full-width on mobile) */}
        <div className="lg:col-span-7 xl:col-span-8 w-full">
          <div className="rounded-2xl border border-border bg-card p-6 md:p-7 shadow-xs transition-theme">
            {table}
          </div>
        </div>
      </div>
    </div>
  );
}
