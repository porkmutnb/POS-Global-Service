"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { userService } from "../../../services/user";
import { DataTable, Column } from "../../../components/ui/DataTable";

interface LaborTableProps {
  merchantId: string;
}

export function LaborTable({ merchantId }: LaborTableProps) {
  const { data: labors = [], isLoading } = useQuery<any[]>({
    queryKey: ["labors", merchantId],
    queryFn: () => userService.getLabors(merchantId),
    enabled: !!merchantId,
    staleTime: 30 * 1000, // 30 seconds fresh time
  });

  const columns: Column<any>[] = [
    {
      key: "username",
      header: "Username",
      sortable: true,
      render: (row) => <span className="font-semibold text-foreground">{row.username}</span>,
    },
    {
      key: "email",
      header: "Email Address",
      sortable: true,
      render: (row) => <span>{row.email || "N/A"}</span>,
    },
    {
      key: "createdAt",
      header: "Created Date",
      sortable: true,
      render: (row) => {
        const date = new Date(row.createdAt);
        return (
          <span className="text-xs text-muted-foreground font-normal">
            {date.toLocaleDateString("th-TH", {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground select-none">
          Labor Staff
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          List of all registered staff accounts for your store.
        </p>
      </div>

      <DataTable
        columns={columns}
        data={labors}
        loading={isLoading}
        emptyMessage="No labor staff found. Add your first employee on the left."
      />
    </div>
  );
}
