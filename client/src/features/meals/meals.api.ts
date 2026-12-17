import api from "../../api/axios";

import type {
  MealRecord,
  CreateMealInput,
  UpdateMealInput,
} from "./meals.types";

export async function getMealRecords(monthId: string): Promise<MealRecord[]> {
  const { data } = await api.get<MealRecord[]>("/meal-records", {
    params: { monthId },
  });

  return data;
}

export async function createMealRecord(input: CreateMealInput): Promise<void> {
  await api.post("/meal-records", input);
}

export async function updateMealRecord(
  id: string,
  input: UpdateMealInput,
): Promise<void> {
  await api.patch(`/meal-records/${id}`, input);
}
