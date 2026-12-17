export type Expense = {
  _id: string;
  monthId: string;
  assignmentId: string;
  paidBy: {
    _id: string;
    name: string;
  };
  createdBy: {
    _id: string;
    name: string;
  };
  date: string;
  description: string;
  amountTaka: number;
  createdAt: string;
};

export type CreateExpenseInput = {
  monthId: string;
  assignmentId: string;
  paidBy: string;
  date: string;
  description: string;
  amountTaka: number;
};

export type UpdateExpenseInput = {
  paidBy?: string;
  date?: string;
  description?: string;
  amountTaka?: number;
};
