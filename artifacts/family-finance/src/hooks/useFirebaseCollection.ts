import { useEffect, useState } from "react";
import { ref, onValue, push, set, update, remove, DatabaseReference } from "firebase/database";
import { db } from "@/lib/firebase/config";
import { useHousehold } from "@/context/HouseholdContext";

export function useFirebaseCollection<T extends { id: string }>(collectionPath: string) {
  const { householdId } = useHousehold();
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!householdId) {
      setItems([]);
      setLoading(false);
      return;
    }

    const collRef = ref(db, `households/${householdId}/${collectionPath}`);
    const unsubscribe = onValue(collRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const list = Object.values(data as Record<string, T>);
        setItems(list);
      } else {
        setItems([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [householdId, collectionPath]);

  const getRef = (): DatabaseReference | null => {
    if (!householdId) return null;
    return ref(db, `households/${householdId}/${collectionPath}`);
  };

  const add = async (data: Omit<T, "id">): Promise<string> => {
    const collRef = getRef();
    if (!collRef) throw new Error("No household");
    const newRef = push(collRef);
    const id = newRef.key!;
    await set(newRef, { ...data, id });
    return id;
  };

  const updateItem = async (id: string, data: Partial<T>): Promise<void> => {
    if (!householdId) throw new Error("No household");
    const itemRef = ref(db, `households/${householdId}/${collectionPath}/${id}`);
    await update(itemRef, data);
  };

  const deleteItem = async (id: string): Promise<void> => {
    if (!householdId) throw new Error("No household");
    const itemRef = ref(db, `households/${householdId}/${collectionPath}/${id}`);
    await remove(itemRef);
  };

  return { items, loading, add, updateItem, deleteItem };
}
