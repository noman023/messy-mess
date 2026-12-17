export type MealRecord = {
  _id: string;
  monthId: string;
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  date: string;
  lunch: number;
  dinner: number;
  createdBy?: {
    _id: string;
    name: string;
  };
  updatedBy?: {
    _id: string;
    name: string;
  } | null;
};

export type CreateMealInput = {
  monthId: string;
  userId: string;
  date: string;
  lunch: number;
  dinner: number;
};

export type UpdateMealInput = {
  date?: string;
  lunch?: number;
  dinner?: number;
};
