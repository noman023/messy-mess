import { useEffect, useState, type SyntheticEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AppLayout } from "../components/layout/app-layout";
import { useAuth } from "../features/auth/auth.context";
import { getMonths } from "../features/months/months.api";
import { getBazarAssignments } from "../features/bazar/bazar.api";
import {
  createExpense,
  getExpenses,
  updateExpense,
} from "../features/expenses/expenses.api";
import type {
  CreateExpenseInput,
  Expense,
} from "../features/expenses/expenses.types";
import { getApiErrorMessage } from "../lib/api-error";

export const Route = createFileRoute("/expenses")({
  component: ExpensesPage,
});

function ExpensesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const isAdmin = user?.role === "admin";

  const [selectedMonthId, setSelectedMonthId] = useState("");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [amountTaka, setAmountTaka] = useState("");
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);

  const monthsQuery = useQuery({
    queryKey: ["months"],
    queryFn: getMonths,
  });

  const selectedMonth = monthsQuery.data?.find(
    (month) => month._id === selectedMonthId,
  );

  useEffect(() => {
    if (!selectedMonthId && monthsQuery.data?.length) {
      setSelectedMonthId(monthsQuery.data[0]._id);
    }
  }, [monthsQuery.data, selectedMonthId]);

  const assignmentsQuery = useQuery({
    queryKey: ["bazar-assignments", selectedMonthId],
    queryFn: () => getBazarAssignments(selectedMonthId),
    enabled: Boolean(selectedMonthId),
  });

  const expensesQuery = useQuery({
    queryKey: ["expenses", selectedMonthId],
    queryFn: () => getExpenses(selectedMonthId),
    enabled: Boolean(selectedMonthId),
  });

  const currentAssignment = assignmentsQuery.data?.find(
    (assignment) => assignment.userId._id === user?.id,
  );

  // Admin initially gets the first assignment.
  // A regular member automatically gets their own assignment.
  useEffect(() => {
    if (!assignmentsQuery.data) return;

    if (isAdmin) {
      setSelectedAssignmentId(assignmentsQuery.data[0]?._id ?? "");
    } else {
      setSelectedAssignmentId(currentAssignment?._id ?? "");
    }
  }, [selectedMonthId, assignmentsQuery.data, isAdmin, currentAssignment?._id]);

  const selectedAssignment = assignmentsQuery.data?.find(
    (assignment) => assignment._id === selectedAssignmentId,
  );

  const canManage =
    selectedMonth?.status === "open" &&
    (isAdmin
      ? Boolean(assignmentsQuery.data?.length)
      : Boolean(currentAssignment));

  const createMutation = useMutation({
    mutationFn: createExpense,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["expenses", selectedMonthId],
      });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Parameters<typeof updateExpense>[1];
    }) => updateExpense(id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["expenses", selectedMonthId],
      });
      resetForm();
    },
  });

  function resetForm() {
    setEditingExpenseId(null);
    setDate(selectedAssignment?.startDate ?? "");
    setDescription("");
    setAmountTaka("");
  }

  // Set the default date when the selected assignment changes.
  // Don't overwrite the date while editing an existing expense.
  useEffect(() => {
    if (!editingExpenseId) {
      setDate(selectedAssignment?.startDate ?? "");
    }
  }, [selectedAssignment?._id, editingExpenseId]);

  // Reset the form when changing months.
  useEffect(() => {
    setEditingExpenseId(null);
    setDate("");
    setDescription("");
    setAmountTaka("");
  }, [selectedMonthId]);

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedAssignment || !canManage) return;

    if (editingExpenseId) {
      updateMutation.mutate({
        id: editingExpenseId,
        input: {
          date,
          description,
          amountTaka: Number(amountTaka),
        },
      });
      return;
    }

    const input: CreateExpenseInput = {
      monthId: selectedMonthId,
      assignmentId: selectedAssignment._id,
      date,
      description,
      amountTaka: Number(amountTaka),
      paidBy: selectedAssignment.userId._id,
    };

    createMutation.mutate(input);
  }

  function startEditing(expense: Expense) {
    setEditingExpenseId(expense._id);
    setSelectedAssignmentId(expense.assignmentId);
    setDate(expense.date);
    setDescription(expense.description);
    setAmountTaka(String(expense.amountTaka));
  }

  function handleAssignmentChange(assignmentId: string) {
    setSelectedAssignmentId(assignmentId);
    setDate("");
    setDescription("");
    setAmountTaka("");
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const mutationError = createMutation.error || updateMutation.error;

  return (
    <AppLayout title="Bazar Expenses">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Bazar Expenses</h1>
        <p className="mt-1 text-sm text-slate-500">
          Track expenses made during bazar duties.
        </p>
      </div>

      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <label
          htmlFor="month"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Select month
        </label>

        <select
          id="month"
          value={selectedMonthId}
          onChange={(event) => setSelectedMonthId(event.target.value)}
          className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">Choose a month</option>
          {monthsQuery.data?.map((month) => (
            <option key={month._id} value={month._id}>
              {month.year}-{String(month.month).padStart(2, "0")}
            </option>
          ))}
        </select>
      </section>

      {selectedMonth && (
        <>
          {!canManage && (
            <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              {selectedMonth.status === "finalized"
                ? "This month is finalized. Expenses cannot be changed."
                : isAdmin
                  ? "No bazar assignments have been generated for this month."
                  : "You don't have a bazar assignment for this month."}
            </div>
          )}

          {canManage && selectedAssignment && (
            <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-slate-800">
                {editingExpenseId ? "Edit expense" : "Add expense"}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                {isAdmin ? (
                  <div>
                    <label
                      htmlFor="assignment"
                      className="mb-1 block text-sm font-medium text-slate-700"
                    >
                      Bazar assignment (Paid by)
                    </label>

                    <select
                      id="assignment"
                      value={selectedAssignmentId}
                      onChange={(event) =>
                        handleAssignmentChange(event.target.value)
                      }
                      disabled={Boolean(editingExpenseId)}
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                    >
                      {assignmentsQuery.data?.map((assignment) => (
                        <option key={assignment._id} value={assignment._id}>
                          {assignment.userId.name} ({assignment.startDate} to{" "}
                          {assignment.endDate})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      Paid by
                    </label>
                    <input
                      type="text"
                      value={selectedAssignment.userId.name}
                      readOnly
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="expense-date"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Date
                  </label>
                  <input
                    id="expense-date"
                    type="date"
                    value={date}
                    min={selectedAssignment.startDate}
                    max={selectedAssignment.endDate}
                    onChange={(event) => setDate(event.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Assigned dates: {selectedAssignment.startDate} to{" "}
                    {selectedAssignment.endDate}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="expense-description"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Description
                  </label>
                  <input
                    id="expense-description"
                    type="text"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="e.g. Vegetables, rice, oil"
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="expense-amount"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Amount (Taka)
                  </label>
                  <input
                    id="expense-amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={amountTaka}
                    onChange={(event) => setAmountTaka(event.target.value)}
                    placeholder="Enter amount"
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                {mutationError && (
                  <p className="text-sm text-red-600">
                    {getApiErrorMessage(mutationError)}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={isSaving || !selectedAssignment}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {isSaving
                      ? "Saving..."
                      : editingExpenseId
                        ? "Update expense"
                        : "Add expense"}
                  </button>

                  {editingExpenseId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>
          )}

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">
                Expense records
              </h2>
              <span className="text-sm text-slate-500">
                {expensesQuery.data?.length ?? 0} records
              </span>
            </div>

            {expensesQuery.isLoading ? (
              <p className="text-sm text-slate-500">
                Loading Bazar expenses...
              </p>
            ) : expensesQuery.isError ? (
              <p className="text-sm text-red-600">
                {getApiErrorMessage(
                  expensesQuery.error,
                  "Could not load expenses.",
                )}
              </p>
            ) : !expensesQuery.data?.length ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No expenses recorded for this month yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-162.5 text-left text-sm">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="px-3 py-3 font-medium">Date</th>
                      <th className="px-3 py-3 font-medium">Description</th>
                      <th className="px-3 py-3 font-medium">Paid by</th>
                      <th className="px-3 py-3 text-right font-medium">
                        Amount
                      </th>
                      <th className="px-3 py-3 text-right font-medium">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {expensesQuery.data.map((expense) => {
                      const canEdit =
                        canManage &&
                        (isAdmin ||
                          expense.assignmentId === currentAssignment?._id);

                      return (
                        <tr key={expense._id}>
                          <td className="px-3 py-3">{expense.date}</td>
                          <td className="px-3 py-3">{expense.description}</td>
                          <td className="px-3 py-3">{expense.paidBy.name}</td>
                          <td className="px-3 py-3 text-right font-medium">
                            ৳{expense.amountTaka.toFixed(2)}
                          </td>
                          <td className="px-3 py-3 text-right">
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => startEditing(expense)}
                                className="font-medium text-blue-600 hover:text-blue-800"
                              >
                                Edit
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>

                  <tfoot className="border-t border-slate-200">
                    <tr>
                      <td
                        colSpan={3}
                        className="px-3 py-3 font-semibold text-slate-700"
                      >
                        Total
                      </td>
                      <td className="px-3 py-3 text-right font-bold text-slate-900">
                        ৳
                        {expensesQuery.data
                          .reduce(
                            (total, expense) => total + expense.amountTaka,
                            0,
                          )
                          .toFixed(2)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </AppLayout>
  );
}
