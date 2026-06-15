import { Announcement } from "@/types";
import { useFirebaseCollection } from "./useFirebaseCollection";
import { useAuth } from "@/context/AuthContext";

export function useAnnouncements() {
  const { user } = useAuth();
  const { items: announcements, loading, add, updateItem, deleteItem } = useFirebaseCollection<Announcement>("announcements");

  const addAnnouncement = (data: { title: string; content: string }) =>
    add({
      ...data,
      authorId: user?.uid ?? "",
      authorName: user?.displayName ?? user?.email ?? "Unknown",
      isPinned: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } as Omit<Announcement, "id">);

  const updateAnnouncement = (id: string, data: Partial<Announcement>) =>
    updateItem(id, { ...data, updatedAt: Date.now() });

  const deleteAnnouncement = (id: string) => deleteItem(id);

  const pinAnnouncement = (id: string, pinned: boolean) =>
    updateItem(id, { isPinned: pinned, updatedAt: Date.now() });

  const sorted = [...announcements]
    .filter((a) => !a.expiresAt || a.expiresAt > Date.now())
    .sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return b.createdAt - a.createdAt;
    });

  return { announcements: sorted, loading, addAnnouncement, updateAnnouncement, deleteAnnouncement, pinAnnouncement };
}
