export type MonthlyAccountMember = {
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  totalLunch: number;
  totalDinner: number;
  totalMeals: number;
  mealBillPoisha: number;
  bazarContributionPoisha: number;
  balancePoisha: number;
};

export type MonthlyAccountCalculation = {
  monthId: string;
  totalExpensesPoisha: number;
  totalMeals: number;
  members: MonthlyAccountMember[];
};

export type MonthlyAccountPreview = MonthlyAccountCalculation;

export type MonthlyAccount = MonthlyAccountCalculation & {
  _id: string;
  finalizedAt: string;
  finalizedBy: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
};
