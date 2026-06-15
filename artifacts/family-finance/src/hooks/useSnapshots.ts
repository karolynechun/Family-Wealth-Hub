import { MonthlySnapshot } from "@/types";
import { useFirebaseCollection } from "./useFirebaseCollection";

export function useSnapshots() {
  const { items: snapshots, loading, add } = useFirebaseCollection<MonthlySnapshot>("monthlySnapshots");

  const sorted = [...snapshots].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return a.month - b.month;
  });

  const createSnapshot = async (data: Omit<MonthlySnapshot, "id">) => {
    return add(data);
  };

  const last12 = sorted.slice(-12);

  return { snapshots: sorted, last12, loading, createSnapshot };
}
