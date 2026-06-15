import { Insurance } from "@/types";
import { useFirebaseCollection } from "./useFirebaseCollection";
import { useAuth } from "@/context/AuthContext";

export function useInsurance() {
  const { user } = useAuth();
  const { items: policies, loading, add, updateItem, deleteItem } = useFirebaseCollection<Insurance>("insurance");

  const addPolicy = (data: Omit<Insurance, "id" | "ownerId">) =>
    add({ ...data, ownerId: user?.uid ?? "" } as Omit<Insurance, "id">);

  const updatePolicy = (id: string, data: Partial<Insurance>) => updateItem(id, data);
  const deletePolicy = (id: string) => deleteItem(id);

  const activePolicies = policies.filter((p) => p.isActive);
  const totalMonthlyPremium = activePolicies.reduce((sum, p) => sum + (p.monthlyPremium ?? 0), 0);

  return { policies: activePolicies, allPolicies: policies, loading, addPolicy, updatePolicy, deletePolicy, totalMonthlyPremium };
}
