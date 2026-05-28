import React, { useState } from "react";
import { useGetAlerts, getGetAlertsQueryKey, AlertAlertType } from "@workspace/api-client-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, AlertOctagon, Info, FileWarning } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Alerts() {
  const [activeTab, setActiveTab] = useState<AlertAlertType | "all">("all");

  const queryParams = activeTab !== "all" ? { type: activeTab as AlertAlertType } : {};
  
  const { data, isLoading } = useGetAlerts(queryParams, {
    query: { queryKey: getGetAlertsQueryKey(queryParams) }
  });

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "high": return <AlertOctagon className="h-5 w-5 text-destructive" />;
      case "medium": return <AlertCircle className="h-5 w-5 text-amber-500" />;
      case "low": return <Info className="h-5 w-5 text-blue-500" />;
      default: return <Info className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high": return "bg-destructive/15 text-destructive hover:bg-destructive/25 border-transparent";
      case "medium": return "bg-amber-500/15 text-amber-700 dark:text-amber-400 hover:bg-amber-500/25 border-transparent";
      case "low": return "bg-blue-500/15 text-blue-700 dark:text-blue-400 hover:bg-blue-500/25 border-transparent";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Alert Management</h1>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
        <TabsList className="grid w-full grid-cols-3 max-w-md">
          <TabsTrigger value="all">All Alerts</TabsTrigger>
          <TabsTrigger value="billing">Billing Discrepancies</TabsTrigger>
          <TabsTrigger value="consistency">Consistency Anomalies</TabsTrigger>
        </TabsList>

        <div className="mt-6 space-y-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex items-start p-4 gap-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-5 w-1/4" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : data?.data?.length === 0 ? (
            <div className="text-center py-12 border rounded-lg bg-card text-muted-foreground">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500/50 mb-3" />
              <p className="text-lg font-medium">All clear</p>
              <p className="text-sm">No alerts found for this category.</p>
            </div>
          ) : (
            data?.data?.map((alert) => (
              <Card key={alert.id} className="overflow-hidden hover:border-border/80 transition-colors">
                <CardContent className="p-0">
                  <div className="flex items-start p-4 gap-4">
                    <div className="mt-1">
                      {getSeverityIcon(alert.severity)}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-medium">{alert.shipmentId}</span>
                          <Badge variant="outline" className={getSeverityColor(alert.severity)}>
                            {alert.severity} priority
                          </Badge>
                          <Badge variant="secondary" className="text-xs">
                            {alert.alertType}
                          </Badge>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {new Date(alert.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-foreground/90">{alert.message}</p>
                    </div>
                    <div>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/shipments?search=${alert.shipmentId}`}>
                          View Shipment
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </Tabs>
    </div>
  );
}

import { CheckCircle2 } from "lucide-react";