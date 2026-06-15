import { useState } from "react";
import { Plus, Edit2, Trash2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccounts } from "@/hooks/useAccounts";
import { useHousehold } from "@/context/HouseholdContext";
import { useAuth } from "@/context/AuthContext";
import { Account, AccountType } from "@/types";
import { formatCurrency, todayISO } from "@/lib/format";
import { toast } from "sonner";
import { useForm } from "react-hook-form";

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: "checking", label: "Checking" },
  { value: "savings", label: "Savings" },
  { value: "isa", label: "ISA" },
  { value: "irp", label: "IRP" },
  { value: "brokerage", label: "Brokerage" },
  { value: "cash", label: "Cash" },
  { value: "money-market", label: "Money Market" },
  { value: "other", label: "Other" },
];

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#ec4899", "#06b6d4", "#6b7280"];

interface AccountForm {
  accountName: string;
  institution: string;
  accountType: AccountType;
  currentBalance: number;
  currency: string;
  color: string;
}

function AccountFormDialog({ open, onClose, initial }: {
  open: boolean; onClose: () => void; initial?: Account;
}) {
  const { addAccount, updateAccount } = useAccounts();
  const { household } = useHousehold();
  const { register, handleSubmit, watch, setValue, reset } = useForm<AccountForm>({
    defaultValues: initial
      ? { accountName: initial.accountName, institution: initial.institution, accountType: initial.accountType, currentBalance: initial.currentBalance, currency: initial.currency, color: initial.color }
      : { accountName: "", institution: "", accountType: "checking", currentBalance: 0, currency: household?.currency ?? "KRW", color: COLORS[0] },
  });

  const color = watch("color");

  const onSubmit = async (data: AccountForm) => {
    try {
      if (initial) {
        await updateAccount(initial.id, data);
        toast.success("Account updated");
      } else {
        await addAccount({ ...data, isActive: true, displayOrder: 0 });
        toast.success("Account added");
      }
      onClose();
      reset();
    } catch {
      toast.error("Failed to save account");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit Account" : "Add Account"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <Label>Account Name</Label>
            <Input {...register("accountName", { required: true })} placeholder="e.g. Kookmin Checking" data-testid="input-account-name" />
          </div>
          <div className="space-y-1">
            <Label>Institution</Label>
            <Input {...register("institution")} placeholder="e.g. KB Bank" data-testid="input-institution" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Type</Label>
              <Select defaultValue={initial?.accountType ?? "checking"} onValueChange={(v) => setValue("accountType", v as AccountType)}>
                <SelectTrigger data-testid="select-account-type"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ACCOUNT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Currency</Label>
              <Select defaultValue={initial?.currency ?? household?.currency ?? "KRW"} onValueChange={(v) => setValue("currency", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="KRW">KRW</SelectItem>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label>Current Balance</Label>
            <Input type="number" step="any" {...register("currentBalance", { valueAsNumber: true })} data-testid="input-balance" />
          </div>
          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map((c) => (
                <button key={c} type="button" onClick={() => setValue("color", c)}
                  className={`w-7 h-7 rounded-full border-2 transition-all ${color === c ? "border-foreground scale-110" : "border-transparent"}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" data-testid="button-save-account">Save</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AccountsPage() {
  const { accounts, loading, deleteAccount, totalBalance } = useAccounts();
  const { household } = useHousehold();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editAccount, setEditAccount] = useState<Account | undefined>();
  const currency = household?.currency ?? "KRW";

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this account?")) return;
    try { await deleteAccount(id); toast.success("Account deleted"); }
    catch { toast.error("Failed to delete account"); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Accounts</h1>
          <p className="text-sm text-muted-foreground">Total Balance: <span className="font-semibold text-foreground">{formatCurrency(totalBalance, currency)}</span></p>
        </div>
        <Button onClick={() => { setEditAccount(undefined); setDialogOpen(true); }} data-testid="button-add-account">
          <Plus className="w-4 h-4 mr-2" /> Add Account
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      ) : accounts.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16">
          <Wallet className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No accounts yet. Add your first account.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map((acc) => (
            <Card key={acc.id} className="relative">
              <div className="absolute top-0 left-0 w-1 h-full rounded-l-lg" style={{ backgroundColor: acc.color }} />
              <CardContent className="p-5 pl-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold">{acc.accountName}</p>
                    <p className="text-xs text-muted-foreground">{acc.institution}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditAccount(acc); setDialogOpen(true); }} data-testid={`button-edit-account-${acc.id}`}>
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(acc.id)} data-testid={`button-delete-account-${acc.id}`}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
                <p className="text-2xl font-bold mb-2">{formatCurrency(acc.currentBalance, acc.currency)}</p>
                <Badge variant="secondary" className="text-xs capitalize">{acc.accountType}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AccountFormDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditAccount(undefined); }}
        initial={editAccount}
      />
    </div>
  );
}
