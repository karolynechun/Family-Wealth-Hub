import { useState } from "react";
import { Plus, Edit2, Trash2, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useGoals } from "@/hooks/useGoals";
import { useHousehold } from "@/context/HouseholdContext";
import { Goal, GoalType } from "@/types";
import { formatCurrency } from "@/lib/format";
import { toast } from "sonner";
import { useForm } from "react-hook-form";

const GOAL_TYPES: { value: GoalType; label: string }[] = [
  { value: "emergency-fund", label: "Emergency Fund" },
  { value: "home-fund", label: "Home Fund" },
  { value: "retirement", label: "Retirement" },
  { value: "fire", label: "FIRE" },
  { value: "custom", label: "Custom" },
];
const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#ec4899"];

interface GoalForm {
  name: string;
  type: GoalType;
  targetAmount: number;
  currentAmount: number;
  currency: string;
  targetDate: string;
  color: string;
  priority: number;
}

function GoalDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: Goal }) {
  const { addGoal, updateGoal } = useGoals();
  const { household } = useHousehold();
  const { register, handleSubmit, watch, setValue, reset } = useForm<GoalForm>({
    defaultValues: initial ?? { name: "", type: "custom", targetAmount: 0, currentAmount: 0, currency: household?.currency ?? "KRW", targetDate: "", color: COLORS[0], priority: 0 },
  });
  const color = watch("color");

  const onSubmit = async (data: GoalForm) => {
    try {
      const payload = { ...data, icon: "target", isActive: true };
      if (initial) { await updateGoal(initial.id, payload); toast.success("Goal updated"); }
      else { await addGoal(payload); toast.success("Goal added"); }
      onClose(); reset();
    } catch { toast.error("Failed to save goal"); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Edit" : "Add"} Goal</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="space-y-1"><Label>Goal Name</Label><Input {...register("name", { required: true })} placeholder="e.g. Emergency Fund" data-testid="input-goal-name" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Type</Label>
              <Select defaultValue={initial?.type ?? "custom"} onValueChange={(v) => setValue("type", v as GoalType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{GOAL_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Currency</Label>
              <Select defaultValue={initial?.currency ?? household?.currency ?? "KRW"} onValueChange={(v) => setValue("currency", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="KRW">KRW</SelectItem><SelectItem value="USD">USD</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Target Amount</Label><Input type="number" step="any" {...register("targetAmount", { valueAsNumber: true })} /></div>
            <div className="space-y-1"><Label>Current Amount</Label><Input type="number" step="any" {...register("currentAmount", { valueAsNumber: true })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Target Date (optional)</Label><Input type="date" {...register("targetDate")} /></div>
            <div className="space-y-1"><Label>Priority (0=top)</Label><Input type="number" {...register("priority", { valueAsNumber: true })} /></div>
          </div>
          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex gap-2">{COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setValue("color", c)} className={`w-7 h-7 rounded-full border-2 transition-all ${color === c ? "border-foreground scale-110" : "border-transparent"}`} style={{ backgroundColor: c }} />
            ))}</div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function GoalsPage() {
  const { goals, loading, deleteGoal } = useGoals();
  const { household } = useHousehold();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editGoal, setEditGoal] = useState<Goal | undefined>();
  const currency = household?.currency ?? "KRW";
  const fmt = (n: number, cur?: string) => formatCurrency(n, cur ?? currency);

  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalCurrent = goals.reduce((s, g) => s + g.currentAmount, 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Financial Goals</h1>
          <p className="text-sm text-muted-foreground">{fmt(totalCurrent)} of {fmt(totalTarget)} reached</p>
        </div>
        <Button size="sm" onClick={() => { setEditGoal(undefined); setDialogOpen(true); }} data-testid="button-add-goal">
          <Plus className="w-4 h-4 mr-2" /> Add Goal
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 w-full" />)}</div>
      ) : goals.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16">
          <Target className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No goals yet. Set your first financial goal.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((g) => {
            const pct = g.targetAmount > 0 ? Math.min((g.currentAmount / g.targetAmount) * 100, 100) : 0;
            const remaining = Math.max(g.targetAmount - g.currentAmount, 0);
            return (
              <Card key={g.id} className="relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: g.color }} />
                <CardContent className="p-5 pl-6">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-semibold">{g.name}</p>
                      <div className="flex gap-2 mt-0.5">
                        <Badge variant="secondary" className="text-xs capitalize">{g.type.replace(/-/g, " ")}</Badge>
                        {g.targetDate && <span className="text-xs text-muted-foreground">Due {g.targetDate}</span>}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditGoal(g); setDialogOpen(true); }} data-testid={`button-edit-goal-${g.id}`}><Edit2 className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={async () => { if (!confirm("Delete goal?")) return; await deleteGoal(g.id); toast.success("Deleted"); }} data-testid={`button-delete-goal-${g.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </div>
                  <div className="space-y-1 mt-3">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold">{pct.toFixed(0)}% complete</span>
                      <span className="text-muted-foreground">{fmt(remaining, g.currency)} to go</span>
                    </div>
                    <Progress value={pct} className="h-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{fmt(g.currentAmount, g.currency)}</span>
                      <span>{fmt(g.targetAmount, g.currency)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <GoalDialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditGoal(undefined); }} initial={editGoal} />
    </div>
  );
}
