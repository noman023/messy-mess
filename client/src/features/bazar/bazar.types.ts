export type BazarAssignment = {
  _id: string;
  monthId: string;
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  startDate: string;
  endDate: string;
  drawPosition: number;
};

export type GenerateAssignmentsInput = {
  monthId: string;
};
