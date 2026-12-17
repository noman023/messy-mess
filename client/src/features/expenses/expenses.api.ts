import api from "../../api/axios";
import type {
  Expense,
  CreateExpenseInput,
  UpdateExpenseInput,
} from "./expenses.types";

export async function getExpenses(monthId: string): Promise<Expense[]> {
  const { data } = await api.get<Expense[]>("/expenses", {
    params: { monthId },
  });

  return data;
}

export async function createExpense(input: CreateExpenseInput): Promise<void> {
  await api.post("/expenses", input);
}

export async function updateExpense(
  id: string,
  input: UpdateExpenseInput,
): Promise<void> {
  await api.patch(`/expenses/${id}`, input);
}
