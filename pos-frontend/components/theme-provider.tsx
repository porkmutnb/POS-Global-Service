"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

// Suppress React 19 warning for next-themes script tag in development mode.
// next-themes renders an inline script tag during SSR to prevent screen flashing,
// which triggers a false positive warning in React 19 client hydration.
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    if (
      typeof args[0] === "string" &&
      args[0].includes("Encountered a script tag")
    ) {
      return;
    }
    originalError.apply(console, args);
  };
}

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  // Render NextThemesProvider directly so the script runs on the server (SSR)
  // instead of mounting dynamically on client side, avoiding the runtime crash.
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
