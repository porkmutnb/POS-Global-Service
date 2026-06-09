import React from "react";

export async function generateStaticParams() {
  return [{ orderId: "checkout" }];
}

export default function OrderLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
