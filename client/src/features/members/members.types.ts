export type Member = {
  _id: string;
  name: string;
  email: string;
  role: "admin" | "member";
  isActive: boolean;
  createdAt: string;
};

export type CreateMemberInput = {
  name: string;
  email: string;
  password: string;
};

export type CreatedMember = {
  id: string;
  name: string;
  email: string;
  role: "member";
  isActive: boolean;
};
