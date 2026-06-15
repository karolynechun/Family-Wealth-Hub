import { useState } from "react";
import { Plus, Edit2, Trash2, CheckSquare, Circle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useChecklist } from "@/hooks/useChecklist";
import { useHousehold } from "@/context/HouseholdContext";
import { ChecklistItem, ChecklistPeriod, Priority } from "@/types";
import { toast } from "sonner";
import { useForm } from "react-hook-form";

const PRIORITY_COLORS: Record<Priority, string> = {
  low: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  medium: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  high: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

interface ItemForm {
  title: string;
  description: string;
  period: ChecklistPeriod;
  assignedTo: string;
  dueDate: string;
  priority: Priority;
  isTemplate: boolean;
}

function ItemDialog({ open, onClose, initial, period }: { open: boolean; onClose: () => void; initial?: ChecklistItem; period: ChecklistPeriod }) {
  const { addItem, updateItem, getCurrentPeriodKey } = useChecklist();
  const { register, handleSubmit, watch, setValue, reset } = useForm<ItemForm>({
    defaultValues: initial ?? { title: "", description: "", period, assignedTo: "", dueDate: "", priority: "medium", isTemplate: true },
  });
  const isTemplate = watch("isTemplate");

  const onSubmit = async (data: ItemForm) => {
    try {
      const periodKey = getCurrentPeriodKey(data.period);
      if (initial) { await updateItem(initial.id, data); toast.success("Updated"); }
      else { await addItem({ ...data, periodKey }); toast.success("Task added"); }
      onClose(); reset();
    } catch { toast.error("Failed to save task"); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Edit" : "Add"} Task</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="space-y-1"><Label>Title</Label><Input {...register("title", { required: true })} placeholder="Task title" data-testid="input-checklist-title" /></div>
          <div className="space-y-1"><Label>Description (optional)</Label><Textarea {...register("description")} rows={2} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Period</Label>
              <Select defaultValue={initial?.period ?? period} onValueChange={(v) => setValue("period", v as ChecklistPeriod)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="annual">Annual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Priority</Label>
              <Select defaultValue={initial?.priority ?? "medium"} onValueChange={(v) => setValue("priority", v as Priority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1"><Label>Due Date (optional)</Label><Input type="date" {...register("dueDate")} /></div>
          <div className="flex items-center justify-between">
            <Label>Recurring template</Label>
            <Switch checked={isTemplate} onCheckedChange={(v) => setValue("isTemplate", v)} />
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

function ChecklistTab({ period }: { period: ChecklistPeriod }) {
  const { getItemsForPeriod, completeItem, uncompleteItem, deleteItem } = useChecklist();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<ChecklistItem | undefined>();
  const items = getItemsForPeriod(period);
  const completed = items.filter((i) => i.isCompleted).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">{completed}/{items.length} complete</span>
          {items.length > 0 && (
            <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${items.length > 0 ? (completed / items.length) * 100 : 0}%` }} />
            </div>
          )}
        </div>
        <Button size="sm" onClick={() => { setEditItem(undefined); setDialogOpen(true); }} data-testid={`button-add-${period}`}>
          <Plus className="w-4 h-4 mr-2" /> Add Task
        </Button>
      </div>

      {items.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-12">
          <CheckSquare className="w-10 h-10 text-muted-foreground mb-3" />
          <p className="text-muted-foreground text-sm">No {period} tasks. Add your first task.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {[...items].sort((a, b) => {
            const order = { high: 0, medium: 1, low: 2 };
            if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
            return (order[a.priority] ?? 1) - (order[b.priority] ?? 1);
          }).map((item) => (
            <Card key={item.id} className={item.isCompleted ? "opacity-60" : ""}>
              <CardContent className="p-3 flex items-start gap-3">
                <button
                  onClick={() => item.isCompleted ? uncompleteItem(item.id) : completeItem(item.id)}
                  className="mt-0.5 flex-shrink-0 text-muted-foreground hover:text-primary transition-colors"
                  data-testid={`button-check-${item.id}`}
                >
                  {item.isCompleted ? <CheckCircle2 className="w-5 h-5 text-primary" /> : <Circle className="w-5 h-5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${item.isCompleted ? "line-through" : ""}`}>{item.title}</p>
                  {item.description && <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>}
                  <div className="flex gap-2 mt-1">
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[item.priority]}`}>{item.priority}</span>
                    {item.dueDate && <span className="text-xs text-muted-foreground">Due {item.dueDate}</span>}
                    {item.isTemplate && <Badge variant="outline" className="text-xs px-1 py-0">Recurring</Badge>}
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditItem(item); setDialogOpen(true); }} data-testid={`button-edit-checklist-${item.id}`}><Edit2 className="w-3 h-3" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={async () => { await deleteItem(item.id); toast.success("Deleted"); }} data-testid={`button-delete-checklist-${item.id}`}><Trash2 className="w-3 h-3" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ItemDialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditItem(undefined); }} initial={editItem} period={period} />
    </div>
  );
}

export default function ChecklistPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">Checklist</h1>
      <Tabs defaultValue="weekly">
        <TabsList>
          <TabsTrigger value="weekly">Weekly</TabsTrigger>
          <TabsTrigger value="monthly">Monthly</TabsTrigger>
          <TabsTrigger value="annual">Annual</TabsTrigger>
        </TabsList>
        <TabsContent value="weekly" className="mt-4"><ChecklistTab period="weekly" /></TabsContent>
        <TabsContent value="monthly" className="mt-4"><ChecklistTab period="monthly" /></TabsContent>
        <TabsContent value="annual" className="mt-4"><ChecklistTab period="annual" /></TabsContent>
      </Tabs>
    </div>
  );
}
