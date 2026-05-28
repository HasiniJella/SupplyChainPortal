import React, { useState, useRef } from "react";
import { 
  useUploadXml, 
  getGetShipmentsQueryKey, 
  getGetShipmentStatsQueryKey,
  getGetUploadLogsQueryKey,
  getGetAlertsQueryKey,
  UploadResult
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { UploadCloud, File, AlertCircle, CheckCircle2, FileWarning, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

export default function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const uploadMutation = useUploadXml();

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.name.endsWith('.xml') || droppedFile.type === 'text/xml') {
        setFile(droppedFile);
        setResult(null);
      } else {
        toast({ variant: "destructive", title: "Invalid file", description: "Please upload an XML file." });
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    try {
      const res = await uploadMutation.mutateAsync({ data: { file } });
      setResult(res);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      
      queryClient.invalidateQueries({ queryKey: getGetShipmentsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetShipmentStatsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetUploadLogsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetAlertsQueryKey() });
      
      toast({ title: "Upload successful", description: "Shipment data processed." });
    } catch (error: any) {
      toast({ 
        variant: "destructive", 
        title: "Upload failed", 
        description: error.message || "Failed to process XML file." 
      });
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Upload Shipment Data</h1>
      
      <Card>
        <CardHeader>
          <CardTitle>XML Import</CardTitle>
          <CardDescription>Drag and drop vendor XML files to parse and analyze shipment data.</CardDescription>
        </CardHeader>
        <CardContent>
          <div 
            className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors ${
              isDragging ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'
            } ${file ? 'bg-muted/50 border-solid' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !file && fileInputRef.current?.click()}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept=".xml,text/xml" 
              className="hidden" 
            />
            
            {file ? (
              <div className="flex flex-col items-center space-y-4">
                <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center">
                  <File className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-lg">{file.name}</p>
                  <p className="text-sm text-muted-foreground">{(file.size / 1024).toFixed(2)} KB</p>
                </div>
                <div className="flex gap-3 mt-4">
                  <Button variant="outline" onClick={(e) => { e.stopPropagation(); setFile(null); }}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={(e) => { e.stopPropagation(); handleUpload(); }}
                    disabled={uploadMutation.isPending}
                  >
                    {uploadMutation.isPending ? "Processing..." : "Upload & Analyze"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-4 cursor-pointer">
                <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center">
                  <UploadCloud className="h-8 w-8 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-medium text-lg">Click or drag file to this area to upload</p>
                  <p className="text-sm text-muted-foreground mt-1">Support for standard logistics XML formats</p>
                </div>
                <Button variant="secondary" className="mt-4 pointer-events-none">
                  Select File
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {result && (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
          <h2 className="text-lg font-semibold">Analysis Results</h2>
          
          {(result.billingFlag || result.consistencyFlag) ? (
            <Alert variant="destructive" className="bg-destructive/10 border-destructive/20">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Anomalies Detected</AlertTitle>
              <AlertDescription className="mt-2 space-y-2">
                <p>The system flagged this shipment for review:</p>
                <ul className="list-disc pl-5 space-y-1">
                  {result.flagReasons.map((reason, i) => (
                    <li key={i}>{reason}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="bg-emerald-500/10 border-emerald-500/20 text-emerald-800 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-500" />
              <AlertTitle>Data verified</AlertTitle>
              <AlertDescription>
                Shipment parsed successfully with no anomalies detected.
              </AlertDescription>
            </Alert>
          )}

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="font-mono text-lg font-bold">{result.shipmentId}</div>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/shipments?search=${result.shipmentId}`}>
                    View Details <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
              <div className="text-sm text-muted-foreground">
                <p>{result.message}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
