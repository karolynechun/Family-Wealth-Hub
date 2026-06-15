import { useState, useRef } from "react";
import { Upload, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useTransactions } from "@/hooks/useTransactions";
import { useCategories } from "@/hooks/useCategories";
import { useAccounts } from "@/hooks/useAccounts";
import { useHousehold } from "@/context/HouseholdContext";
import { Transaction } from "@/types";
import { toast } from "sonner";
import Papa from "papaparse";
import * as XLSX from "xlsx";

type ColumnMapping = {
  date: string;
  amount: string;
  memo: string;
  type: string;
  category: string;
};

const REQUIRED_MAPPINGS: (keyof ColumnMapping)[] = ["date", "amount"];

export default function ImportPage() {
  const [, setLocation] = useLocation();
  const { addTransaction } = useTransactions();
  const { categories } = useCategories();
  const { accounts } = useAccounts();
  const { household } = useHousehold();

  const [columns, setColumns] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({ date: "", amount: "", memo: "", type: "", category: "" });
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(0);
  const [step, setStep] = useState<"upload" | "map" | "done">("upload");
  const fileRef = useRef<HTMLInputElement>(null);

  const parseFile = (file: File) => {
    if (file.name.endsWith(".csv")) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (result) => {
          const data = result.data as Record<string, string>[];
          if (data.length === 0) { toast.error("No data found in file"); return; }
          setColumns(Object.keys(data[0]));
          setRows(data);
          setStep("map");
        },
        error: () => toast.error("Failed to parse CSV"),
      });
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(e.target?.result, { type: "binary" });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const data = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: "" });
          if (data.length === 0) { toast.error("No data found in file"); return; }
          setColumns(Object.keys(data[0]));
          setRows(data);
          setStep("map");
        } catch { toast.error("Failed to parse Excel file"); }
      };
      reader.readAsBinaryString(file);
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    parseFile(file);
  };

  const handleImport = async () => {
    if (!mapping.date || !mapping.amount) { toast.error("Please map the Date and Amount columns"); return; }
    const defaultAccount = accounts[0]?.id ?? "";
    const currency = household?.currency ?? "KRW";

    setImporting(true);
    let count = 0;
    for (const row of rows) {
      try {
        const dateVal = row[mapping.date]?.trim() ?? "";
        const amountVal = parseFloat(String(row[mapping.amount] ?? "0").replace(/[^0-9.-]/g, ""));
        if (!dateVal || isNaN(amountVal)) continue;

        const typeRaw = mapping.type ? row[mapping.type]?.toLowerCase() ?? "" : "";
        const type = typeRaw.includes("income") ? "income" : typeRaw.includes("transfer") ? "transfer" : "expense";
        const memo = mapping.memo ? row[mapping.memo]?.trim() ?? "" : "";

        let catId = "";
        if (mapping.category) {
          const catName = row[mapping.category]?.trim().toLowerCase();
          catId = categories.find((c) => c.name.toLowerCase() === catName)?.id ?? "";
        }

        await addTransaction({
          type,
          amount: Math.abs(amountVal),
          accountId: defaultAccount,
          currency,
          date: dateVal,
          memo,
          categoryId: catId,
          tags: [],
          source: "csv",
        });
        count++;
      } catch {}
    }

    setImported(count);
    setImporting(false);
    setStep("done");
    toast.success(`Imported ${count} transactions`);
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/transactions")} data-testid="button-back-import">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </Button>
        <h1 className="text-xl font-bold">Import Transactions</h1>
      </div>

      {step === "upload" && (
        <Card>
          <CardContent className="p-8">
            <div
              className="border-2 border-dashed border-border rounded-lg p-12 text-center cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => fileRef.current?.click()}
              data-testid="dropzone-import"
            >
              <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-sm font-medium">Click to upload a CSV or Excel file</p>
              <p className="text-xs text-muted-foreground mt-1">Supports .csv, .xlsx, .xls</p>
            </div>
            <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleFile} data-testid="input-import-file" />
          </CardContent>
        </Card>
      )}

      {step === "map" && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Map Columns</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground">{rows.length} rows detected. Map your spreadsheet columns to the transaction fields.</p>
              {(["date", "amount", "memo", "type", "category"] as (keyof ColumnMapping)[]).map((field) => (
                <div key={field} className="grid grid-cols-2 gap-3 items-center">
                  <Label className="capitalize">
                    {field} {REQUIRED_MAPPINGS.includes(field) && <span className="text-destructive">*</span>}
                  </Label>
                  <Select value={mapping[field]} onValueChange={(v) => setMapping((m) => ({ ...m, [field]: v }))}>
                    <SelectTrigger data-testid={`select-map-${field}`}><SelectValue placeholder="Skip" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Skip</SelectItem>
                      {columns.map((col) => <SelectItem key={col} value={col}>{col}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Preview ({Math.min(rows.length, 5)} of {rows.length} rows)</CardTitle></CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-48">
                <div className="text-xs">
                  <div className="grid border-b border-border bg-muted/50 px-3 py-2" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(80px, 1fr))` }}>
                    {columns.map((c) => <span key={c} className="font-medium truncate">{c}</span>)}
                  </div>
                  {rows.slice(0, 5).map((row, i) => (
                    <div key={i} className="grid border-b border-border px-3 py-2" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(80px, 1fr))` }}>
                      {columns.map((c) => <span key={c} className="text-muted-foreground truncate">{String(row[c] ?? "")}</span>)}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep("upload")}>Back</Button>
            <Button onClick={handleImport} disabled={importing || !mapping.date || !mapping.amount} data-testid="button-run-import">
              {importing ? `Importing ${rows.length} rows...` : `Import ${rows.length} Transactions`}
            </Button>
          </div>
        </div>
      )}

      {step === "done" && (
        <Card>
          <CardContent className="py-12 text-center space-y-4">
            <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto" />
            <div>
              <p className="text-xl font-bold">{imported} Transactions Imported</p>
              <p className="text-muted-foreground text-sm mt-1">{rows.length - imported > 0 ? `${rows.length - imported} rows skipped (invalid data)` : "All rows imported successfully"}</p>
            </div>
            <Button onClick={() => setLocation("/transactions")} data-testid="button-done-import">View Transactions</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
