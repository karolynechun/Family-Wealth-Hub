import { useState } from "react";
import { Plus, Edit2, Trash2, PieChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useBudgets } from "@/hooks/useBudgets";
import { useCategories } from "@/hooks/useCategories";
import { useTransactions } from "@/hooks/useTransactions";
import { useHousehold } from "@/context/HouseholdContext";
import { Budget, BudgetPeriod } from "@/types";
import { formatCurrency } from "@/lib/format";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { format } from "date-fns";

interface BudgetForm {
  categoryId: string;
  amount: number;
  period: BudgetPeriod;
  alertThreshold: number;
}

function BudgetDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: Budget }) {
  const { addBudget, updateBudget } = useBudgets();
  const { expenseCategories } = useCategories();
  const { register, handleSubmit, setValue, reset } = useForm<BudgetForm>({
    defaultValues: initial ?? { categoryId: "", amount: 0, period: "monthly", alertThreshold: 80 },
  });

  const onSubmit = async (data: BudgetForm) => {
    try {
      const now = new Date();
      const payload = { ...data, year: now.getFullYear(), month: now.getMonth() + 1 };
      if (initial) { await updateBudget(initial.id, payload); toast.success("Budget updated"); }
      else { await addBudget(payload); toast.success("Budget created"); }
      onClose(); reset();
    } catch { toast.error("Failed to save budget"); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Edit" : "Set"} Budget</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="space-y-1">
            <Label>Category</Label>
            <Select defaultValue={initial?.categoryId ?? ""} onValueChange={(v) => setValue("categoryId", v)}>
              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>{expenseCategories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Budget Amount</Label><Input type="number" step="any" {...register("amount", { valueAsNumber: true })} /></div>
            <div className="space-y-1">
              <Label>Period</Label>
              <Select defaultValue={initial?.period ?? "monthly"} onValueChange={(v) => setValue("period", v as BudgetPeriod)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="annually">Annually</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1"><Label>Alert Threshold (%)</Label><Input type="number" min="0" max="100" {...register("alertThreshold", { valueAsNumber: true })} /></div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function BudgetsPage() {
  const now = new Date();
  const { getCurrentMonthBudgets, deleteBudget } = useBudgets();
  const { allTransactions } = useTransactions();
  const { getCategoryName, getCategoryColor } = useCategories();
  const { household } = useHousehold();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editBudget, setEditBudget] = useState<Budget | undefined>();
  const currency = household?.currency ?? "KRW";
  const fmt = (n: number) => formatCurrency(n, currency);

  const budgets = getCurrentMonthBudgets(now.getFullYear(), now.getMonth() + 1);
  const currentMonth = format(now, "yyyy-MM");

  const getBudgetSpend = (budget: Budget) => {
    const catTx = allTransactions.filter((t) =>
      t.categoryId === budget.categoryId && t.type === "expense" && t.date.startsWith(currentMonth)
    );
    return catTx.reduce((s, t) => s + t.amount, 0);
  };

  const totalBudget = budgets.reduce((s, b) => s + b.amount, 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Budgets</h1>
          <p className="text-sm text-muted-foreground">Total budget: {fmt(totalBudget)} / month</p>
        </div>
        <Button size="sm" onClick={() => { setEditBudget(undefined); setDialogOpen(true); }} data-testid="button-add-budget">
          <Plus className="w-4 h-4 mr-2" /> Set Budget
        </Button>
      </div>

      {budgets.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16">
          <PieChart className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No budgets set</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgets.map((b) => {
            const spent = getBudgetSpend(b);
            const pct = b.amount > 0 ? Math.min((spent / b.amount) * 100, 100) : 0;
            const isOver = spent > b.amount;
            const catColor = getCategoryColor(b.categoryId);
            return (
              <Card key={b.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: catColor }} />
                      <p className="font-medium text-sm">{getCategoryName(b.categoryId)}</p>
                    </div>
                    <div className="flex gap-1">
                      {isOver && <Badge variant="destructive" className="text-xs">Over budget</Badge>}
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditBudget(b); setDialogOpen(true); }} data-testid={`button-edit-budget-${b.id}`}><Edit2 className="w-3 h-3" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={async () => { if (!confirm("Delete budget?")) return; await deleteBudget(b.id); toast.success("Deleted"); }} data-testid={`button-delete-budget-${b.id}`}><Trash2 className="w-3 h-3" /></Button>
                    </div>
                  </div>
                  <Progress value={pct} className={`h-2 mb-2 ${isOver ? "[&>div]:bg-destructive" : ""}`} />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span className={isOver ? "text-destructive font-medium" : ""}>{fmt(spent)} spent</span>
                    <span>{fmt(b.amount)} budget</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <BudgetDialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditBudget(undefined); }} initial={editBudget} />
    </div>
  );
}
