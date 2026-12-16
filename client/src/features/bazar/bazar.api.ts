import api from "../../api/axios";

import type { BazarAssignment, GenerateAssignmentsInput } from "./bazar.types";

export async function getBazarAssignments(
  monthId: string,
): Promise<BazarAssignment[]> {
  const { data } = await api.get<BazarAssignment[]>("/bazar-assignments", {
    params: { monthId },
  });

  return data;
}

export async function generateBazarAssignments(
  input: GenerateAssignmentsInput,
): Promise<BazarAssignment[]> {
  const { data } = await api.post<BazarAssignment[]>(
    "/bazar-assignments/generate",
    input,
  );

  return data;
}
