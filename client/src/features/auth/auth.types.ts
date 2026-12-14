export type User = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "member";
};

export type LoginCredentials = {
  email: string;
  password: string;
};

export type LoginResponse = {
  user: User;
  accessToken: string;
};

export type RefreshResponse = {
  accessToken: string;
};
