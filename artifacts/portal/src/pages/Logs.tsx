import React from "react";
import { useGetUploadLogs, getGetUploadLogsQueryKey } from "@workspace/api-client-react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, XCircle } from "lucide-react";
import { Link } from "wouter";

export default function Logs() {
  const { data, isLoading } = useGetUploadLogs({
    query: { queryKey: getGetUploadLogsQueryKey() }
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">System Logs</h1>
      </div>

      <div className="border rounded-lg bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-[200px]">Timestamp</TableHead>
              <TableHead>Filename</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Details</TableHead>
              <TableHead className="text-right">Reference</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-4 w-24 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : data?.data?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  No upload logs found.
                </TableCell>
              </TableRow>
            ) : (
              data?.data?.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </TableCell>
                  <TableCell className="font-medium text-sm">
                    {log.filename}
                  </TableCell>
                  <TableCell>
                    {log.status === "success" ? (
                      <Badge variant="outline" className="bg-emerald-500/15 text-emerald-700 border-transparent gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Success
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-destructive/15 text-destructive border-transparent gap-1">
                        <XCircle className="h-3 w-3" /> Failed
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm max-w-md truncate" title={log.errorMessage || "Processed successfully"}>
                    {log.errorMessage ? (
                      <span className="text-destructive">{log.errorMessage}</span>
                    ) : (
                      <span className="text-muted-foreground">Processed successfully</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {log.shipmentId ? (
                      <Link href={`/shipments?search=${log.shipmentId}`} className="font-mono text-sm text-primary hover:underline">
                        {log.shipmentId}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground text-sm">-</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
