import { useState } from "react";
import { Plus, Edit2, Trash2, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useCards } from "@/hooks/useCards";
import { useHousehold } from "@/context/HouseholdContext";
import { Card as CardType } from "@/types";
import { formatCurrency } from "@/lib/format";
import { toast } from "sonner";
import { useForm } from "react-hook-form";

const CARD_COLORS = ["#1e40af", "#7c3aed", "#065f46", "#92400e", "#991b1b", "#374151"];

interface CardForm {
  cardName: string;
  issuer: string;
  spendingRequirement: number;
  currentSpend: number;
  statementDate: number;
  paymentDate: number;
  color: string;
  notes: string;
}

function CardDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: CardType }) {
  const { addCard, updateCard } = useCards();
  const { register, handleSubmit, watch, setValue, reset } = useForm<CardForm>({
    defaultValues: initial ?? { cardName: "", issuer: "", spendingRequirement: 0, currentSpend: 0, statementDate: 1, paymentDate: 25, color: CARD_COLORS[0], notes: "" },
  });
  const color = watch("color");

  const onSubmit = async (data: CardForm) => {
    try {
      if (initial) { await updateCard(initial.id, data); toast.success("Card updated"); }
      else { await addCard({ ...data, isActive: true }); toast.success("Card added"); }
      onClose(); reset();
    } catch { toast.error("Failed to save card"); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Edit" : "Add"} Card</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Card Name</Label><Input {...register("cardName", { required: true })} placeholder="e.g. KB Star" data-testid="input-card-name" /></div>
            <div className="space-y-1"><Label>Issuer</Label><Input {...register("issuer")} placeholder="e.g. KB Card" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Spending Requirement</Label><Input type="number" step="any" {...register("spendingRequirement", { valueAsNumber: true })} /></div>
            <div className="space-y-1"><Label>Current Spend</Label><Input type="number" step="any" {...register("currentSpend", { valueAsNumber: true })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Statement Date (day)</Label><Input type="number" min="1" max="31" {...register("statementDate", { valueAsNumber: true })} /></div>
            <div className="space-y-1"><Label>Payment Date (day)</Label><Input type="number" min="1" max="31" {...register("paymentDate", { valueAsNumber: true })} /></div>
          </div>
          <div className="space-y-2">
            <Label>Card Color</Label>
            <div className="flex gap-2">{CARD_COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setValue("color", c)} className={`w-7 h-7 rounded border-2 transition-all ${color === c ? "border-foreground scale-110" : "border-transparent"}`} style={{ backgroundColor: c }} />
            ))}</div>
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

export default function CardsPage() {
  const { cards, loading, deleteCard, getCardProgress } = useCards();
  const { household } = useHousehold();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editCard, setEditCard] = useState<CardType | undefined>();
  const currency = household?.currency ?? "KRW";
  const fmt = (n: number) => formatCurrency(n, currency);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Cards</h1>
        <Button size="sm" onClick={() => { setEditCard(undefined); setDialogOpen(true); }} data-testid="button-add-card">
          <Plus className="w-4 h-4 mr-2" /> Add Card
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}</div>
      ) : cards.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16">
          <CreditCard className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No cards tracked</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cards.map((card) => {
            const { progress, remaining } = getCardProgress(card);
            return (
              <Card key={card.id} className="overflow-hidden">
                <div className="p-5 text-white" style={{ backgroundColor: card.color || "#1e40af" }}>
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-lg">{card.cardName}</p>
                      <p className="text-sm opacity-80">{card.issuer}</p>
                    </div>
                    <CreditCard className="w-8 h-8 opacity-60" />
                  </div>
                  <div className="mt-3 flex gap-4 text-xs opacity-80">
                    <span>Statement: Day {card.statementDate}</span>
                    <span>Payment: Day {card.paymentDate}</span>
                  </div>
                </div>
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Spend Progress</span>
                      <Badge variant={progress >= 100 ? "default" : "secondary"} className="text-xs">
                        {progress >= 100 ? "Requirement Met" : `${progress.toFixed(0)}%`}
                      </Badge>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{fmt(card.currentSpend)} spent</span>
                      <span>{fmt(card.spendingRequirement)} required</span>
                    </div>
                    {remaining > 0 && <p className="text-xs font-medium">{fmt(remaining)} more to meet requirement</p>}
                  </div>
                  <div className="flex justify-end gap-1 mt-3">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditCard(card); setDialogOpen(true); }} data-testid={`button-edit-card-${card.id}`}><Edit2 className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={async () => { if (!confirm("Delete card?")) return; await deleteCard(card.id); toast.success("Deleted"); }} data-testid={`button-delete-card-${card.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CardDialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditCard(undefined); }} initial={editCard} />
    </div>
  );
}
