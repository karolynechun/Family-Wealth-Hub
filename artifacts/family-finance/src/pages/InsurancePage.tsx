import { useState } from "react";
import { Plus, Edit2, Trash2, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useInsurance } from "@/hooks/useInsurance";
import { useHousehold } from "@/context/HouseholdContext";
import { Insurance, InsuranceType } from "@/types";
import { formatCurrency } from "@/lib/format";
import { toast } from "sonner";
import { useForm } from "react-hook-form";

const INS_TYPES: { value: InsuranceType; label: string }[] = [
  { value: "life", label: "Life" }, { value: "health", label: "Health" }, { value: "auto", label: "Auto" },
  { value: "home", label: "Home" }, { value: "critical-illness", label: "Critical Illness" }, { value: "other", label: "Other" },
];

interface InsForm {
  type: InsuranceType;
  provider: string;
  productName: string;
  insuredPerson: string;
  monthlyPremium: number;
  coverageType: string;
  policyStartDate: string;
  notes: string;
}

function InsuranceDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: Insurance }) {
  const { addPolicy, updatePolicy } = useInsurance();
  const { register, handleSubmit, setValue, reset } = useForm<InsForm>({
    defaultValues: initial ?? { type: "health", provider: "", productName: "", insuredPerson: "", monthlyPremium: 0, coverageType: "", policyStartDate: "", notes: "" },
  });

  const onSubmit = async (data: InsForm) => {
    try {
      if (initial) { await updatePolicy(initial.id, data); toast.success("Updated"); }
      else { await addPolicy({ ...data, isActive: true }); toast.success("Policy added"); }
      onClose(); reset();
    } catch { toast.error("Failed to save policy"); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Edit" : "Add"} Insurance Policy</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="space-y-1">
            <Label>Type</Label>
            <Select defaultValue={initial?.type ?? "health"} onValueChange={(v) => setValue("type", v as InsuranceType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{INS_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Provider</Label><Input {...register("provider", { required: true })} placeholder="e.g. Samsung Life" /></div>
            <div className="space-y-1"><Label>Product Name</Label><Input {...register("productName")} placeholder="Plan name" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Insured Person</Label><Input {...register("insuredPerson")} placeholder="Name" /></div>
            <div className="space-y-1"><Label>Monthly Premium</Label><Input type="number" step="any" {...register("monthlyPremium", { valueAsNumber: true })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Coverage Type</Label><Input {...register("coverageType")} placeholder="e.g. Comprehensive" /></div>
            <div className="space-y-1"><Label>Start Date</Label><Input type="date" {...register("policyStartDate")} /></div>
          </div>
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

export default function InsurancePage() {
  const { policies, loading, deletePolicy, totalMonthlyPremium } = useInsurance();
  const { household } = useHousehold();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editPolicy, setEditPolicy] = useState<Insurance | undefined>();
  const currency = household?.currency ?? "KRW";
  const fmt = (n: number) => formatCurrency(n, currency);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Insurance</h1>
          <p className="text-sm text-muted-foreground">Total monthly premium: <span className="font-semibold text-foreground">{fmt(totalMonthlyPremium)}</span></p>
        </div>
        <Button size="sm" onClick={() => { setEditPolicy(undefined); setDialogOpen(true); }} data-testid="button-add-insurance">
          <Plus className="w-4 h-4 mr-2" /> Add Policy
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
      ) : policies.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16">
          <Shield className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No insurance policies tracked</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {policies.map((p) => (
            <Card key={p.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{p.provider}</p>
                      <Badge variant="secondary" className="text-xs capitalize">{p.type}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{p.productName}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditPolicy(p); setDialogOpen(true); }} data-testid={`button-edit-ins-${p.id}`}><Edit2 className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={async () => { if (!confirm("Delete policy?")) return; await deletePolicy(p.id); toast.success("Deleted"); }} data-testid={`button-delete-ins-${p.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm mt-3">
                  <div><p className="text-xs text-muted-foreground">Insured</p><p className="font-medium">{p.insuredPerson || "—"}</p></div>
                  <div><p className="text-xs text-muted-foreground">Monthly Premium</p><p className="font-semibold">{fmt(p.monthlyPremium)}</p></div>
                  <div><p className="text-xs text-muted-foreground">Coverage</p><p>{p.coverageType || "—"}</p></div>
                  <div><p className="text-xs text-muted-foreground">Start Date</p><p>{p.policyStartDate || "—"}</p></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <InsuranceDialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditPolicy(undefined); }} initial={editPolicy} />
    </div>
  );
}
