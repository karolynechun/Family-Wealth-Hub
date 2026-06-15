import { useState } from "react";
import { Plus, Edit2, Trash2, Pin, PinOff, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useAnnouncements } from "@/hooks/useAnnouncements";
import { useHousehold } from "@/context/HouseholdContext";
import { Announcement } from "@/types";
import { formatTimestamp } from "@/lib/format";
import { toast } from "sonner";
import { useForm } from "react-hook-form";

interface AnnForm { title: string; content: string }

function AnnDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: Announcement }) {
  const { addAnnouncement, updateAnnouncement } = useAnnouncements();
  const { register, handleSubmit, reset } = useForm<AnnForm>({
    defaultValues: initial ? { title: initial.title, content: initial.content } : { title: "", content: "" },
  });

  const onSubmit = async (data: AnnForm) => {
    try {
      if (initial) { await updateAnnouncement(initial.id, data); toast.success("Updated"); }
      else { await addAnnouncement(data); toast.success("Announcement posted"); }
      onClose(); reset();
    } catch { toast.error("Failed to save"); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Edit" : "New"} Announcement</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="space-y-1"><Label>Title</Label><Input {...register("title", { required: true })} placeholder="Announcement title" data-testid="input-ann-title" /></div>
          <div className="space-y-1"><Label>Content</Label><Textarea {...register("content", { required: true })} rows={4} placeholder="Write your announcement..." data-testid="input-ann-content" /></div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit">Post</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AnnouncementsPage() {
  const { announcements, loading, deleteAnnouncement, pinAnnouncement } = useAnnouncements();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editAnn, setEditAnn] = useState<Announcement | undefined>();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Announcements</h1>
        <Button size="sm" onClick={() => { setEditAnn(undefined); setDialogOpen(true); }} data-testid="button-add-announcement">
          <Plus className="w-4 h-4 mr-2" /> Post
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
      ) : announcements.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16">
          <Megaphone className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No announcements yet</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {announcements.map((ann) => (
            <Card key={ann.id} className={ann.isPinned ? "border-primary/40 bg-primary/5" : ""}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {ann.isPinned && <Badge variant="default" className="text-xs">Pinned</Badge>}
                      <p className="font-semibold">{ann.title}</p>
                    </div>
                    <p className="text-sm text-foreground/80 whitespace-pre-wrap">{ann.content}</p>
                    <p className="text-xs text-muted-foreground mt-2">{ann.authorName} · {formatTimestamp(ann.createdAt)}</p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => pinAnnouncement(ann.id, !ann.isPinned)} title={ann.isPinned ? "Unpin" : "Pin"} data-testid={`button-pin-ann-${ann.id}`}>
                      {ann.isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditAnn(ann); setDialogOpen(true); }} data-testid={`button-edit-ann-${ann.id}`}><Edit2 className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={async () => { if (!confirm("Delete announcement?")) return; await deleteAnnouncement(ann.id); toast.success("Deleted"); }} data-testid={`button-delete-ann-${ann.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AnnDialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditAnn(undefined); }} initial={editAnn} />
    </div>
  );
}
