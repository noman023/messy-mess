import api from "../../api/axios";

import type { Member, CreateMemberInput, CreatedMember } from "./members.types";

export async function getMembers(): Promise<Member[]> {
  const { data } = await api.get<Member[]>("/users");
  return data;
}

export async function createMember(
  input: CreateMemberInput,
): Promise<CreatedMember> {
  const { data } = await api.post<CreatedMember>("/users", input);
  return data;
}

export async function activateMember(id: string): Promise<void> {
  await api.patch(`/users/${id}/activate`);
}

export async function deactivateMember(id: string): Promise<void> {
  await api.patch(`/users/${id}/deactivate`);
}
