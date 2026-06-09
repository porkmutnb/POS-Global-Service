"use client";

import * as React from "react";

export function ProfileSkeleton() {
  return (
    <div className="w-full max-w-2xl rounded-2xl bg-card border border-border shadow-xs p-8 animate-pulse space-y-8">
      {/* Header Skeleton */}
      <div className="flex flex-col items-center sm:flex-row sm:items-start gap-6 pb-6 border-b border-border">
        {/* Avatar circular frame */}
        <div className="w-20 h-20 rounded-2xl bg-secondary shrink-0" />
        
        {/* Title and Badge rows */}
        <div className="space-y-3 flex-1 w-full text-center sm:text-left mt-2">
          <div className="h-6 bg-secondary rounded-md w-1/3 mx-auto sm:mx-0" />
          <div className="h-4 bg-secondary rounded-md w-1/4 mx-auto sm:mx-0" />
        </div>
      </div>

      {/* Info Grid Skeleton */}
      <div className="space-y-4">
        <div className="h-4 bg-secondary rounded-md w-1/5 mb-6" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="p-4 rounded-xl border border-border/40 bg-secondary/10 space-y-2.5"
            >
              <div className="h-3 bg-secondary rounded-md w-1/3" />
              <div className="h-5 bg-secondary rounded-md w-2/3" />
            </div>
          ))}
        </div>
      </div>

      {/* Footer Buttons Skeleton */}
      <div className="pt-4 flex justify-end gap-3">
        <div className="h-10 bg-secondary rounded-xl w-24" />
        <div className="h-10 bg-secondary rounded-xl w-24" />
      </div>
    </div>
  );
}
