import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AppLayout } from "../components/layout/app-layout";
import { useAuth } from "../features/auth/auth.context";
import { getMonths } from "../features/months/months.api";
import { getBazarAssignments } from "../features/bazar/bazar.api";
import { getActiveMembers } from "../features/members/members.api";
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

  const [selectedMonthId, setSelectedMonthId] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [amountTaka, setAmountTaka] = useState("");
  const [paidBy, setPaidBy] = useState(user?.id ?? "");
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);

  const monthsQuery = useQuery({
    queryKey: ["months"],
    queryFn: getMonths,
  });

  console.log(monthsQuery.data);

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

  const membersQuery = useQuery({
    queryKey: ["active-members"],
    queryFn: getActiveMembers,
  });

  const currentAssignment = assignmentsQuery.data?.find(
    (assignment) => assignment.userId._id === user?.id,
  );

  const isAdmin = user?.role === "admin";

  const hasPermission = selectedMonth?.bazarEntryPermissionUserId === user?.id;

  const canManage =
    selectedMonth?.status === "open" &&
    (isAdmin || (hasPermission && Boolean(currentAssignment)));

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
    setDate(currentAssignment?.startDate ?? "");
    setDescription("");
    setAmountTaka("");
    setPaidBy(user?.id ?? "");
  }

  useEffect(() => {
    resetForm();
  }, [selectedMonthId, currentAssignment?._id]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!currentAssignment || !canManage) return;

    if (editingExpenseId) {
      updateMutation.mutate({
        id: editingExpenseId,
        input: {
          date,
          description,
          amountTaka: Number(amountTaka),
          paidBy,
        },
      });
      return;
    }

    const input: CreateExpenseInput = {
      monthId: selectedMonthId,
      assignmentId: currentAssignment._id,
      date,
      description,
      amountTaka: Number(amountTaka),
      paidBy,
    };

    createMutation.mutate(input);
  }

  function startEditing(expense: Expense) {
    setEditingExpenseId(expense._id);
    setDate(expense.date);
    setDescription(expense.description);
    setAmountTaka(String(expense.amountTaka));
    setPaidBy(expense.paidBy._id);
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
                : !hasPermission
                  ? "You don't currently have bazar-entry permission for this month."
                  : "You don't have a bazar assignment for this month."}
            </div>
          )}

          {canManage && (
            <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-slate-800">
                {editingExpenseId ? "Edit expense" : "Add expense"}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    min={currentAssignment?.startDate}
                    max={currentAssignment?.endDate}
                    onChange={(event) => setDate(event.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Your assigned dates: {currentAssignment?.startDate} to{" "}
                    {currentAssignment?.endDate}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="e.g. Vegetables, rice, oil"
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Amount (Taka)
                  </label>
                  <input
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

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Paid by
                  </label>
                  <select
                    value={paidBy}
                    onChange={(event) => setPaidBy(event.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Select member</option>
                    {membersQuery.data?.map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>

                {mutationError && (
                  <p className="text-sm text-red-600">
                    {getApiErrorMessage(mutationError)}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={isSaving}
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
              <p className="text-sm text-slate-500">Loading expenses...</p>
            ) : expensesQuery.isError ? (
              <p className="text-sm text-red-600">Could not load expenses.</p>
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
                        expense.assignmentId === currentAssignment?._id;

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
