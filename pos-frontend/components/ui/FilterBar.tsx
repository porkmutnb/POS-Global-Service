"use client";

import * as React from "react";
import { Search, Calendar, RefreshCw, SlidersHorizontal } from "lucide-react";

export interface FilterState {
  search: string;
  status: string;
  startDate: string;
  endDate: string;
}

interface FilterBarProps {
  searchPlaceholder?: string;
  statusOptions?: { value: string; label: string }[];
  onFilterChange: (filters: FilterState) => void;
  showStatusFilter?: boolean;
  showDateFilter?: boolean;
}

export function FilterBar({
  searchPlaceholder = "Search...",
  statusOptions = [],
  onFilterChange,
  showStatusFilter = true,
  showDateFilter = true,
}: FilterBarProps) {
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");

  // Trigger filters on local state change
  const handleApplyFilters = React.useCallback(() => {
    onFilterChange({
      search,
      status,
      startDate,
      endDate,
    });
  }, [search, status, startDate, endDate, onFilterChange]);

  // Apply changes when inputs trigger (with basic debouncing helper for search, or standard button triggers)
  React.useEffect(() => {
    const timer = setTimeout(() => {
      handleApplyFilters();
    }, 400); // Debounce search/input keystrokes

    return () => clearTimeout(timer);
  }, [search, status, startDate, endDate, handleApplyFilters]);

  const handleReset = () => {
    setSearch("");
    setStatus("");
    setStartDate("");
    setEndDate("");
  };

  return (
    <div className="w-full p-4 rounded-2xl bg-card border border-border flex flex-col md:flex-row gap-4 items-center justify-between transition-theme shadow-xs">
      <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto items-stretch sm:items-center">
        {/* Search Input */}
        <div className="relative flex-1 sm:w-64">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring/10"
          />
        </div>

        {/* Status Dropdown */}
        {showStatusFilter && statusOptions.length > 0 && (
          <div className="relative sm:w-44">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground text-sm outline-none transition-theme focus:ring-2 focus:ring-ring/10 appearance-none cursor-pointer"
            >
              <option value="">All Statuses</option>
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto items-stretch sm:items-center">
        {/* Date Filters */}
        {showDateFilter && (
          <div className="flex items-center gap-2 flex-1 sm:flex-initial">
            <div className="relative w-full sm:w-36">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground pointer-events-none">
                <Calendar className="w-3.5 h-3.5" />
              </span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-background text-foreground text-xs outline-none transition-theme focus:ring-2 focus:ring-ring/10 cursor-pointer"
                title="Start Date"
              />
            </div>
            <span className="text-muted-foreground text-xs font-bold">to</span>
            <div className="relative w-full sm:w-36">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground pointer-events-none">
                <Calendar className="w-3.5 h-3.5" />
              </span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-background text-foreground text-xs outline-none transition-theme focus:ring-2 focus:ring-ring/10 cursor-pointer"
                title="End Date"
              />
            </div>
          </div>
        )}

        {/* Clear Filters Trigger */}
        <button
          onClick={handleReset}
          className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-sm font-semibold transition-theme cursor-pointer active:scale-95"
          title="Reset Filters"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
