import { useState, useRef } from "react";
import { Plus, Upload, Trash2, Edit2, Filter, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useTransactions } from "@/hooks/useTransactions";
import { useCategories } from "@/hooks/useCategories";
import { useAccounts } from "@/hooks/useAccounts";
import { useHousehold } from "@/context/HouseholdContext";
import { useAuth } from "@/context/AuthContext";
import { Transaction, TransactionType } from "@/types";
import { formatCurrency, todayISO } from "@/lib/format";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import Papa from "papaparse";

const TYPE_COLORS: Record<TransactionType, string> = {
  income: "text-green-600", expense: "text-red-500",
  transfer: "text-blue-500", investment: "text-purple-500", dividend: "text-emerald-600",
};

interface TxForm {
  type: TransactionType;
  amount: number;
  accountId: string;
  categoryId: string;
  date: string;
  memo: string;
}

function TransactionDialog({ open, onClose, initial }: {
  open: boolean; onClose: () => void; initial?: Transaction;
}) {
  const { addTransaction, updateTransaction } = useTransactions();
  const { categories } = useCategories();
  const { accounts } = useAccounts();
  const { household } = useHousehold();
  const { register, handleSubmit, watch, setValue, reset } = useForm<TxForm>({
    defaultValues: initial
      ? { type: initial.type, amount: initial.amount, accountId: initial.accountId, categoryId: initial.categoryId ?? "", date: initial.date, memo: initial.memo }
      : { type: "expense", amount: 0, accountId: accounts[0]?.id ?? "", categoryId: "", date: todayISO(), memo: "" },
  });
  const type = watch("type");

  const onSubmit = async (data: TxForm) => {
    try {
      if (initial) {
        await updateTransaction(initial.id, data);
        toast.success("Transaction updated");
      } else {
        await addTransaction({ ...data, currency: household?.currency ?? "KRW", tags: [], source: "manual" });
        toast.success("Transaction added");
      }
      onClose(); reset();
    } catch { toast.error("Failed to save transaction"); }
  };

  const relevantCategories = categories.filter((c) =>
    type === "income" || type === "dividend" ? c.type === "income" : c.type === "expense"
  );

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Edit" : "Add"} Transaction</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="space-y-1">
            <Label>Type</Label>
            <Select defaultValue={initial?.type ?? "expense"} onValueChange={(v) => setValue("type", v as TransactionType)}>
              <SelectTrigger data-testid="select-tx-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
                <SelectItem value="transfer">Transfer</SelectItem>
                <SelectItem value="investment">Investment</SelectItem>
                <SelectItem value="dividend">Dividend</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Amount</Label>
              <Input type="number" step="any" min="0" {...register("amount", { valueAsNumber: true })} data-testid="input-tx-amount" />
            </div>
            <div className="space-y-1">
              <Label>Date</Label>
              <Input type="date" {...register("date")} data-testid="input-tx-date" />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Account</Label>
            <Select defaultValue={initial?.accountId ?? accounts[0]?.id ?? ""} onValueChange={(v) => setValue("accountId", v)}>
              <SelectTrigger><SelectValue placeholder="Select account" /></SelectTrigger>
              <SelectContent>
                {accounts.map((a) => <SelectItem key={a.id} value={a.id}>{a.accountName}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Category</Label>
            <Select defaultValue={initial?.categoryId ?? ""} onValueChange={(v) => setValue("categoryId", v)}>
              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">No Category</SelectItem>
                {relevantCategories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Memo</Label>
            <Input {...register("memo")} placeholder="Description" data-testid="input-tx-memo" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" data-testid="button-save-tx">Save</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function TransactionsPage() {
  const { transactions, loading, deleteTransaction, filterType, setFilterType, filterMonth, setFilterMonth, monthlyIncome, monthlyExpenses } = useTransactions();
  const { getCategoryName, getCategoryColor } = useCategories();
  const { accounts } = useAccounts();
  const { household } = useHousehold();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTx, setEditTx] = useState<Transaction | undefined>();
  const [search, setSearch] = useState("");
  const currency = household?.currency ?? "KRW";
  const fmt = (n: number) => formatCurrency(n, currency);

  const filtered = transactions.filter((t) =>
    !search || t.memo.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this transaction?")) return;
    try { await deleteTransaction(id); toast.success("Deleted"); }
    catch { toast.error("Failed to delete"); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Transactions</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => window.location.href = "/transactions/import"} data-testid="button-import-tx">
            <Upload className="w-4 h-4 mr-2" /> Import
          </Button>
          <Button size="sm" onClick={() => { setEditTx(undefined); setDialogOpen(true); }} data-testid="button-add-tx">
            <Plus className="w-4 h-4 mr-2" /> Add
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Monthly Income</p><p className="text-xl font-bold text-green-600">{fmt(monthlyIncome)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Monthly Expenses</p><p className="text-xl font-bold text-red-500">{fmt(monthlyExpenses)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Net</p><p className={`text-xl font-bold ${monthlyIncome - monthlyExpenses >= 0 ? "text-green-600" : "text-red-500"}`}>{fmt(monthlyIncome - monthlyExpenses)}</p></CardContent></Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Input className="max-w-48 h-8 text-sm" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-tx-search" />
        <Input type="month" className="w-36 h-8 text-sm" value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)} data-testid="input-tx-month" />
        <Select value={filterType} onValueChange={(v) => setFilterType(v as TransactionType | "all")}>
          <SelectTrigger className="w-32 h-8 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="income">Income</SelectItem>
            <SelectItem value="expense">Expense</SelectItem>
            <SelectItem value="transfer">Transfer</SelectItem>
            <SelectItem value="investment">Investment</SelectItem>
            <SelectItem value="dividend">Dividend</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <ScrollArea className="h-[calc(100vh-380px)]">
          {loading ? (
            <div className="p-4 space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <ArrowLeftRight className="w-10 h-10 text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No transactions found</p>
            </div>
          ) : (
            filtered.map((tx) => {
              const catColor = tx.categoryId ? getCategoryColor(tx.categoryId) : "#6b7280";
              const catName = tx.categoryId ? getCategoryName(tx.categoryId) : "Uncategorized";
              const acc = accounts.find((a) => a.id === tx.accountId);
              const isCredit = tx.type === "income" || tx.type === "dividend";
              return (
                <div key={tx.id} className="flex items-center justify-between px-4 py-3 border-b border-border last:border-0 hover:bg-muted/30">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-2 h-10 rounded-full flex-shrink-0" style={{ backgroundColor: catColor }} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{tx.memo || "No description"}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-muted-foreground">{tx.date}</span>
                        {catName && <Badge variant="secondary" className="text-xs px-1 py-0">{catName}</Badge>}
                        {acc && <span className="text-xs text-muted-foreground">{acc.accountName}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`text-sm font-semibold ${TYPE_COLORS[tx.type]}`}>
                      {isCredit ? "+" : "-"}{fmt(tx.amount)}
                    </span>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditTx(tx); setDialogOpen(true); }} data-testid={`button-edit-tx-${tx.id}`}>
                      <Edit2 className="w-3 h-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(tx.id)} data-testid={`button-delete-tx-${tx.id}`}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </ScrollArea>
      </Card>

      <TransactionDialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditTx(undefined); }} initial={editTx} />
    </div>
  );
}
