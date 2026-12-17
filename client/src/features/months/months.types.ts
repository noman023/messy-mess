export type MessMonth = {
  _id: string;
  year: number;
  month: number;
  startDate: string;
  endDate: string;
  status: "open" | "finalized";
  bazarEntryPermissionUserId?: string | null;
};

export type MonthInput = {
  year: number;
  month: number;
};

export type NextMonthSuggestion = {
  year: number;
  month: number;
};
