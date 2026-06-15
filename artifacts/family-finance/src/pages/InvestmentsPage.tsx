import { useState } from "react";
import { Plus, Edit2, Trash2, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { useInvestments } from "@/hooks/useInvestments";
import { useHousehold } from "@/context/HouseholdContext";
import { Investment, InvestmentType } from "@/types";
import { formatCurrency } from "@/lib/format";
import { toast } from "sonner";
import { useForm } from "react-hook-form";

const INV_TYPE_LABELS: Record<InvestmentType, string> = {
  "korean-stock": "Korean Stock", "us-stock": "US Stock",
  "etf": "ETF", "retirement": "Retirement", "other": "Other",
};
const COLORS = ["#3b82f6", "#f59e0b", "#22c55e", "#8b5cf6", "#ef4444"];

interface InvForm {
  name: string;
  type: InvestmentType;
  currentValue: number;
  investedAmount: number;
  monthlyContribution: number;
  currency: "KRW" | "USD";
  notes: string;
}

function InvDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: Investment }) {
  const { addInvestment, updateInvestment } = useInvestments();
  const { household } = useHousehold();
  const { register, handleSubmit, setValue, reset } = useForm<InvForm>({
    defaultValues: initial ?? { name: "", type: "korean-stock", currentValue: 0, investedAmount: 0, monthlyContribution: 0, currency: (household?.currency as "KRW" | "USD") ?? "KRW", notes: "" },
  });

  const onSubmit = async (data: InvForm) => {
    try {
      if (initial) { await updateInvestment(initial.id, data); toast.success("Updated"); }
      else { await addInvestment({ ...data, accountId: "", isActive: true }); toast.success("Added"); }
      onClose(); reset();
    } catch { toast.error("Failed to save"); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Edit" : "Add"} Investment</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="space-y-1"><Label>Name</Label><Input {...register("name", { required: true })} placeholder="e.g. Samsung Electronics" data-testid="input-inv-name" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Type</Label>
              <Select defaultValue={initial?.type ?? "korean-stock"} onValueChange={(v) => setValue("type", v as InvestmentType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(INV_TYPE_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Currency</Label>
              <Select defaultValue={initial?.currency ?? "KRW"} onValueChange={(v) => setValue("currency", v as "KRW" | "USD")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="KRW">KRW</SelectItem><SelectItem value="USD">USD</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Current Value</Label><Input type="number" step="any" {...register("currentValue", { valueAsNumber: true })} /></div>
            <div className="space-y-1"><Label>Amount Invested</Label><Input type="number" step="any" {...register("investedAmount", { valueAsNumber: true })} /></div>
          </div>
          <div className="space-y-1"><Label>Monthly Contribution</Label><Input type="number" step="any" {...register("monthlyContribution", { valueAsNumber: true })} /></div>
          <div className="space-y-1"><Label>Notes</Label><Textarea {...register("notes")} rows={2} /></div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function InvestmentsPage() {
  const { investments, loading, deleteInvestment, totalCurrentValue, totalInvested, totalGain, gainPercent, allocationByType } = useInvestments();
  const { household } = useHousehold();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editInv, setEditInv] = useState<Investment | undefined>();
  const currency = household?.currency ?? "KRW";
  const fmt = (n: number) => formatCurrency(n, currency);

  const allocationData = Object.entries(allocationByType).map(([type, value]) => ({
    name: INV_TYPE_LABELS[type as InvestmentType] ?? type, value,
  }));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Investments</h1>
        <Button size="sm" onClick={() => { setEditInv(undefined); setDialogOpen(true); }} data-testid="button-add-investment">
          <Plus className="w-4 h-4 mr-2" /> Add Investment
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total Value</p><p className="text-xl font-bold">{fmt(totalCurrentValue)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Invested</p><p className="text-xl font-bold">{fmt(totalInvested)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Gain/Loss</p><p className={`text-xl font-bold ${totalGain >= 0 ? "text-green-600" : "text-red-500"}`}>{totalGain >= 0 ? "+" : ""}{fmt(totalGain)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Return</p><p className={`text-xl font-bold ${gainPercent >= 0 ? "text-green-600" : "text-red-500"}`}>{gainPercent >= 0 ? "+" : ""}{gainPercent.toFixed(1)}%</p></CardContent></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Portfolio</CardTitle></CardHeader>
          <CardContent className="p-0">
            {loading ? <div className="p-4 space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div> :
            investments.length === 0 ? (
              <div className="flex flex-col items-center py-16"><TrendingUp className="w-10 h-10 text-muted-foreground mb-3" /><p className="text-muted-foreground">No investments yet</p></div>
            ) : investments.map((inv) => {
              const gain = inv.currentValue - inv.investedAmount;
              const gPct = inv.investedAmount > 0 ? (gain / inv.investedAmount) * 100 : 0;
              return (
                <div key={inv.id} className="flex items-center justify-between px-4 py-3 border-b border-border last:border-0">
                  <div>
                    <p className="text-sm font-medium">{inv.name}</p>
                    <div className="flex gap-2 mt-0.5">
                      <Badge variant="secondary" className="text-xs px-1">{INV_TYPE_LABELS[inv.type]}</Badge>
                      <span className="text-xs text-muted-foreground">{inv.currency}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatCurrency(inv.currentValue, inv.currency)}</p>
                    <p className={`text-xs ${gPct >= 0 ? "text-green-600" : "text-red-500"}`}>{gPct >= 0 ? "+" : ""}{gPct.toFixed(1)}%</p>
                  </div>
                  <div className="flex gap-1 ml-3">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditInv(inv); setDialogOpen(true); }} data-testid={`button-edit-inv-${inv.id}`}><Edit2 className="w-3 h-3" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={async () => { if (!confirm("Delete?")) return; await deleteInvestment(inv.id); toast.success("Deleted"); }} data-testid={`button-delete-inv-${inv.id}`}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Allocation</CardTitle></CardHeader>
          <CardContent>
            {allocationData.length === 0 ? <p className="text-sm text-muted-foreground text-center py-8">No data</p> : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={allocationData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}>
                    {allocationData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => fmt(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <InvDialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditInv(undefined); }} initial={editInv} />
    </div>
  );
}
