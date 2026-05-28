import React, { useState } from "react";
import { 
  useGetShipments, 
  useUpdateShipmentStatus, 
  useDeleteShipment,
  getGetShipmentsQueryKey,
  getGetShipmentStatsQueryKey,
  ShipmentStatusUpdateStatus,
  Shipment
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Filter, Trash2, Eye, X, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export default function Shipments() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const queryParams = {
    ...(statusFilter !== "all" && { status: statusFilter as any }),
    ...(debouncedSearch && { search: debouncedSearch }),
  };

  const { data, isLoading } = useGetShipments(queryParams, {
    query: { queryKey: getGetShipmentsQueryKey(queryParams) }
  });

  const updateStatus = useUpdateShipmentStatus();
  const deleteShipment = useDeleteShipment();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Delivered": return "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25";
      case "In Transit": return "bg-amber-500/15 text-amber-700 hover:bg-amber-500/25";
      case "Exception": return "bg-destructive/15 text-destructive hover:bg-destructive/25";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const handleStatusChange = async (id: number, newStatus: string) => {
    try {
      await updateStatus.mutateAsync({
        id: id.toString(),
        data: { status: newStatus as ShipmentStatusUpdateStatus }
      });
      queryClient.invalidateQueries({ queryKey: getGetShipmentsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetShipmentStatsQueryKey() });
      toast({ title: "Status updated", description: `Shipment marked as ${newStatus}` });
      if (selectedShipment && selectedShipment.id === id) {
        setSelectedShipment({ ...selectedShipment, status: newStatus as any });
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to update status" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this shipment?")) return;
    try {
      await deleteShipment.mutateAsync({ id: id.toString() });
      queryClient.invalidateQueries({ queryKey: getGetShipmentsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetShipmentStatsQueryKey() });
      toast({ title: "Shipment deleted" });
      setIsSheetOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to delete shipment" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-foreground">Shipment Tracking</h1>
        
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search ID, Vendor..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-40">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Filter Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="In Transit">In Transit</SelectItem>
              <SelectItem value="Delivered">Delivered</SelectItem>
              <SelectItem value="Exception">Exception</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="border rounded-lg bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Shipment ID</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Route</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Weight</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : data?.data?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                  No shipments found.
                </TableCell>
              </TableRow>
            ) : (
              data?.data?.map((shipment) => (
                <TableRow 
                  key={shipment.id} 
                  className="cursor-pointer hover:bg-muted/50 group"
                  onClick={() => {
                    setSelectedShipment(shipment);
                    setIsSheetOpen(true);
                  }}
                >
                  <TableCell className="font-mono font-medium">
                    <div className="flex items-center gap-2">
                      {shipment.shipmentId}
                      {(shipment.billingFlag || shipment.consistencyFlag) && (
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{shipment.vendor}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <span className="text-foreground">{shipment.origin}</span>
                      <span>→</span>
                      <span className="text-foreground">{shipment.destination}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={getStatusColor(shipment.status)}>
                      {shipment.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{shipment.weight} kg</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="sm:max-w-md w-full overflow-y-auto">
          <SheetHeader className="mb-6">
            <SheetTitle className="flex items-center justify-between">
              <span className="font-mono text-xl">{selectedShipment?.shipmentId}</span>
              {selectedShipment && (
                <Badge variant="outline" className={getStatusColor(selectedShipment.status)}>
                  {selectedShipment.status}
                </Badge>
              )}
            </SheetTitle>
            <SheetDescription>
              Added on {selectedShipment && new Date(selectedShipment.createdAt).toLocaleDateString()}
            </SheetDescription>
          </SheetHeader>

          {selectedShipment && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground mb-1">Vendor</p>
                  <p className="font-medium">{selectedShipment.vendor}</p>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Weight</p>
                  <p className="font-medium">{selectedShipment.weight} kg</p>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Origin</p>
                  <p className="font-medium">{selectedShipment.origin}</p>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Destination</p>
                  <p className="font-medium">{selectedShipment.destination}</p>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Invoiced Amount</p>
                  <p className="font-medium">${selectedShipment.invoicedAmount?.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Calculated Amount</p>
                  <p className="font-medium">${selectedShipment.calculatedAmount?.toFixed(2)}</p>
                </div>
              </div>

              {(selectedShipment.billingFlag || selectedShipment.consistencyFlag) && (
                <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 space-y-2">
                  <h4 className="font-semibold text-destructive flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Flags Detected
                  </h4>
                  <ul className="list-disc pl-5 text-sm text-destructive/90 space-y-1">
                    {selectedShipment.flagReasons.map((reason, i) => (
                      <li key={i}>{reason}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-3">
                <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wider">Update Status</h4>
                <div className="flex flex-wrap gap-2">
                  {["Pending", "In Transit", "Delivered", "Exception"].map((status) => (
                    <Button 
                      key={status}
                      variant={selectedShipment.status === status ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleStatusChange(selectedShipment.id, status)}
                      disabled={updateStatus.isPending}
                    >
                      {status}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-border">
                <Button 
                  variant="destructive" 
                  className="w-full"
                  onClick={() => handleDelete(selectedShipment.id)}
                  disabled={deleteShipment.isPending}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Shipment
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
