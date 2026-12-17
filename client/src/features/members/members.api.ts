import api from "../../api/axios";

import type { Member, CreateMemberInput, CreatedMember } from "./members.types";

export type ActiveMember = {
  _id: string;
  name: string;
  role: "admin" | "member";
};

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

export async function getActiveMembers(): Promise<ActiveMember[]> {
  const { data } = await api.get<ActiveMember[]>("/users/active-users");
  return data;
}
