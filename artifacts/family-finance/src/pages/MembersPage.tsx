import { useState } from "react";
import { Users, UserPlus, Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ref, set, push } from "firebase/database";
import { db } from "@/lib/firebase/config";
import { useHousehold } from "@/context/HouseholdContext";
import { useAuth } from "@/context/AuthContext";
import { hasPermission } from "@/lib/permissions";
import { Member, UserRole } from "@/types";
import { formatTimestamp } from "@/lib/format";
import { toast } from "sonner";
import { useForm } from "react-hook-form";

const ROLE_COLORS: Record<UserRole, string> = {
  owner: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  admin: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  member: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  viewer: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
};

interface EditRoleForm { role: UserRole }

function EditMemberDialog({ open, onClose, member }: { open: boolean; onClose: () => void; member: Member }) {
  const { householdId } = useHousehold();
  const { setValue, handleSubmit } = useForm<EditRoleForm>({ defaultValues: { role: member.role } });

  const onSubmit = async (data: EditRoleForm) => {
    if (!householdId) return;
    try {
      await set(ref(db, `households/${householdId}/members/${member.uid}/role`), data.role);
      toast.success("Role updated");
      onClose();
    } catch { toast.error("Failed to update role"); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Edit Member Role</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
            <Avatar className="w-10 h-10">
              <AvatarImage src={member.photoURL} />
              <AvatarFallback>{member.displayName.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-sm">{member.displayName}</p>
              <p className="text-xs text-muted-foreground">{member.email}</p>
            </div>
          </div>
          <div className="space-y-1">
            <Label>Role</Label>
            <Select defaultValue={member.role} onValueChange={(v) => setValue("role", v as UserRole)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="member">Member</SelectItem>
                <SelectItem value="viewer">Viewer</SelectItem>
              </SelectContent>
            </Select>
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

export default function MembersPage() {
  const { members, loading, householdId, role } = useHousehold();
  const { user } = useAuth();
  const [editMember, setEditMember] = useState<Member | undefined>();

  const canManage = role ? hasPermission(role, "canManageMembers") : false;

  const handleRemove = async (member: Member) => {
    if (!householdId) return;
    if (member.role === "owner") { toast.error("Cannot remove the owner"); return; }
    if (!confirm(`Remove ${member.displayName} from the household?`)) return;
    try {
      await set(ref(db, `households/${householdId}/members/${member.uid}/isActive`), false);
      toast.success("Member removed");
    } catch { toast.error("Failed to remove member"); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Family Members</h1>
      </div>

      <div className="bg-muted/50 rounded-lg p-4 text-sm">
        <p className="font-medium mb-1">Invite members</p>
        <p className="text-muted-foreground">To invite family members, share your household ID: <strong className="text-foreground font-mono text-xs">{householdId}</strong></p>
        <p className="text-muted-foreground mt-1 text-xs">Members can join by creating an account and entering this ID during onboarding.</p>
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : (
        <div className="space-y-3">
          {members.filter((m) => m.isActive !== false).map((member) => (
            <Card key={member.uid}>
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={member.photoURL} />
                    <AvatarFallback>{member.displayName.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{member.displayName}</p>
                      {member.uid === user?.uid && <Badge variant="outline" className="text-xs">You</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">{member.email}</p>
                    <p className="text-xs text-muted-foreground">Joined {formatTimestamp(member.joinedAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${ROLE_COLORS[member.role]}`}>{member.role}</span>
                  {canManage && member.role !== "owner" && (
                    <>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditMember(member)} data-testid={`button-edit-member-${member.uid}`}><Edit2 className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemove(member)} data-testid={`button-remove-member-${member.uid}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {editMember && <EditMemberDialog open={!!editMember} onClose={() => setEditMember(undefined)} member={editMember} />}
    </div>
  );
}
