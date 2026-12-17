import api from "../../api/axios";

import type {
  MonthlyAccount,
  MonthlyAccountPreview,
} from "./monthly-accounts.types";

export async function getMonthlyAccountPreview(
  monthId: string,
): Promise<MonthlyAccountPreview> {
  const { data } = await api.get<MonthlyAccountPreview>(
    `/monthly-accounts/${monthId}/preview`,
  );

  return data;
}

export async function getMonthlyAccount(
  monthId: string,
): Promise<MonthlyAccount> {
  const { data } = await api.get<MonthlyAccount>(
    `/monthly-accounts/${monthId}`,
  );

  return data;
}

export async function finalizeMonthlyAccount(
  monthId: string,
): Promise<MonthlyAccount> {
  const { data } = await api.post<MonthlyAccount>(
    `/monthly-accounts/${monthId}/finalize`,
  );

  return data;
}
