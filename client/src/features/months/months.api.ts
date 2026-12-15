import api from "../../api/axios";

import type {
  MessMonth,
  MonthInput,
  NextMonthSuggestion,
} from "./months.types";

export async function getMonths(): Promise<MessMonth[]> {
  const { data } = await api.get<MessMonth[]>("/months");
  return data;
}

export async function getNextMonthSuggestion(): Promise<NextMonthSuggestion> {
  const { data } = await api.get<NextMonthSuggestion>(
    "/months/next-suggestion",
  );
  return data;
}

export async function createMonth(input: MonthInput): Promise<MessMonth> {
  const { data } = await api.post<MessMonth>("/months", input);
  return data;
}
