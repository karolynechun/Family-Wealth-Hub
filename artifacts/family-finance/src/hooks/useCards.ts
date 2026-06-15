import { Card } from "@/types";
import { useFirebaseCollection } from "./useFirebaseCollection";
import { useAuth } from "@/context/AuthContext";

export function useCards() {
  const { user } = useAuth();
  const { items: cards, loading, add, updateItem, deleteItem } = useFirebaseCollection<Card>("cards");

  const addCard = (data: Omit<Card, "id" | "ownerId">) =>
    add({ ...data, ownerId: user?.uid ?? "" } as Omit<Card, "id">);

  const updateCard = (id: string, data: Partial<Card>) => updateItem(id, data);
  const deleteCard = (id: string) => deleteItem(id);

  const activeCards = cards.filter((c) => c.isActive);

  const getCardProgress = (card: Card) => {
    const progress = card.spendingRequirement > 0
      ? Math.min((card.currentSpend / card.spendingRequirement) * 100, 100)
      : 0;
    const remaining = Math.max(card.spendingRequirement - card.currentSpend, 0);
    return { progress, remaining };
  };

  return { cards: activeCards, allCards: cards, loading, addCard, updateCard, deleteCard, getCardProgress };
}
