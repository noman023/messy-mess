import { useEffect, useState, type SyntheticEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AppLayout } from "../components/layout/app-layout";
import { useAuth } from "../features/auth/auth.context";

import { getMonths } from "../features/months/months.api";
import { getMembers } from "../features/members/members.api";
import {
  createMealRecord,
  getMealRecords,
  updateMealRecord,
} from "../features/meals/meals.api";

import type { MessMonth } from "../features/months/months.types";
import type { MealRecord } from "../features/meals/meals.types";
import { getApiErrorMessage } from "../lib/api-error";

export const Route = createFileRoute("/meals")({
  component: MealsPage,
});

function formatMonth(month: MessMonth) {
  return new Date(month.year, month.month - 1).toLocaleString("en", {
    month: "long",
    year: "numeric",
  });
}

function MealsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === "admin";

  const [selectedMonthId, setSelectedMonthId] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [date, setDate] = useState("");
  const [lunch, setLunch] = useState("1");
  const [dinner, setDinner] = useState("1");
  const [editingRecord, setEditingRecord] = useState<MealRecord | null>(null);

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

  useEffect(() => {
    if (selectedMonth) {
      setDate(selectedMonth.startDate);
      setEditingRecord(null);
    }
  }, [selectedMonthId, selectedMonth]);

  const membersQuery = useQuery({
    queryKey: ["members"],
    queryFn: getMembers,
    enabled: isAdmin,
  });

  const recordsQuery = useQuery({
    queryKey: ["meal-records", selectedMonthId],
    queryFn: () => getMealRecords(selectedMonthId),
    enabled: Boolean(selectedMonthId),
  });

  async function refreshRecords() {
    await queryClient.invalidateQueries({
      queryKey: ["meal-records", selectedMonthId],
    });
  }

  const createMutation = useMutation({
    mutationFn: createMealRecord,
    onSuccess: async () => {
      setSelectedUserId("");
      setLunch("1");
      setDinner("1");
      await refreshRecords();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      date,
      lunch,
      dinner,
    }: {
      id: string;
      date: string;
      lunch: number;
      dinner: number;
    }) => updateMealRecord(id, { date, lunch, dinner }),
    onSuccess: async () => {
      setEditingRecord(null);
      setSelectedUserId("");
      setLunch("1");
      setDinner("1");
      await refreshRecords();
    },
  });

  const activeMembers = (membersQuery.data ?? []).filter(
    (member) => member.isActive,
  );

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedMonth || !selectedUserId) return;

    const mealData = {
      date,
      lunch: Number(lunch),
      dinner: Number(dinner),
    };

    if (editingRecord) {
      updateMutation.mutate({
        id: editingRecord._id,
        ...mealData,
      });
    } else {
      createMutation.mutate({
        monthId: selectedMonthId,
        userId: selectedUserId,
        ...mealData,
      });
    }
  }

  function startEditing(record: MealRecord) {
    setEditingRecord(record);
    setSelectedUserId(record.userId._id);
    setDate(record.date);
    setLunch(String(record.lunch));
    setDinner(String(record.dinner));
  }

  function cancelEditing() {
    setEditingRecord(null);
    setSelectedUserId("");
    setLunch("1");
    setDinner("1");
    if (selectedMonth) setDate(selectedMonth.startDate);
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const mutationError = createMutation.error ?? updateMutation.error;

  return (
    <AppLayout title="Meals">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Meal Records</h1>
        <p className="mt-1 text-sm text-slate-500">
          View daily lunch and dinner counts for each member.
        </p>
      </div>

      {/* Month selector */}
      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <label
          htmlFor="meal-month"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Select month
        </label>

        {monthsQuery.isPending ? (
          <p className="text-sm text-slate-500">Loading months...</p>
        ) : monthsQuery.isError ? (
          <p className="text-sm text-red-600">
            Could not load months: {monthsQuery.error.message}
          </p>
        ) : monthsQuery.data.length === 0 ? (
          <p className="text-sm text-slate-500">No months available.</p>
        ) : (
          <select
            id="meal-month"
            value={selectedMonthId}
            onChange={(event) => {
              setSelectedMonthId(event.target.value);
              setEditingRecord(null);
            }}
            className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            {monthsQuery.data.map((month) => (
              <option key={month._id} value={month._id}>
                {formatMonth(month)}
              </option>
            ))}
          </select>
        )}
      </section>

      {/* Admin meal form */}
      {isAdmin && selectedMonth && (
        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">
            {editingRecord ? "Edit meal record" : "Add meal record"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Enter the total meal counts, including any guest meals.
          </p>

          {selectedMonth.status !== "open" ? (
            <p className="mt-4 text-sm text-amber-700">
              This month is finalized. Meal records cannot be changed.
            </p>
          ) : membersQuery.isPending ? (
            <p className="mt-4 text-sm text-slate-500">Loading members...</p>
          ) : membersQuery.isError ? (
            <p className="mt-4 text-sm text-red-600">
              Could not load members: {membersQuery.error.message}
            </p>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div>
                <label
                  htmlFor="meal-member"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Member
                </label>
                <select
                  id="meal-member"
                  required
                  disabled={Boolean(editingRecord)}
                  value={selectedUserId}
                  onChange={(event) => setSelectedUserId(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                >
                  <option value="">Select member</option>
                  {activeMembers.map((member) => (
                    <option key={member._id} value={member._id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="meal-date"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Date
                </label>
                <input
                  id="meal-date"
                  type="date"
                  required
                  min={selectedMonth.startDate}
                  max={selectedMonth.endDate}
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="meal-lunch"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Lunch count
                </label>
                <input
                  id="meal-lunch"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={lunch}
                  onChange={(event) => setLunch(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="meal-dinner"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Dinner count
                </label>
                <input
                  id="meal-dinner"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={dinner}
                  onChange={(event) => setDinner(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
                <button
                  type="submit"
                  disabled={
                    isSaving || !selectedUserId || activeMembers.length === 0
                  }
                  className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving
                    ? "Saving..."
                    : editingRecord
                      ? "Update record"
                      : "Add record"}
                </button>

                {editingRecord && (
                  <button
                    type="button"
                    onClick={cancelEditing}
                    className="rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}

          {mutationError && (
            <p className="text-sm text-red-600">
              {getApiErrorMessage(mutationError)}
            </p>
          )}

          {createMutation.isSuccess && !editingRecord && (
            <p className="mt-4 text-sm text-green-600">
              Meal record saved successfully.
            </p>
          )}
        </section>
      )}

      {/* Meal records table */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-semibold text-slate-800">
            {selectedMonth ? formatMonth(selectedMonth) : "Meal records"}
          </h2>
        </div>

        {!selectedMonthId || recordsQuery.isPending ? (
          <p className="p-6 text-sm text-slate-500">Loading meal records...</p>
        ) : recordsQuery.isError ? (
          <p className="p-6 text-sm text-red-600">
            Could not load meal records: {recordsQuery.error.message}
          </p>
        ) : recordsQuery.data.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No meal records found for this month.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium">Member</th>
                  <th className="px-6 py-3 font-medium">Lunch</th>
                  <th className="px-6 py-3 font-medium">Dinner</th>
                  {isAdmin && <th className="px-6 py-3 font-medium">Action</th>}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {recordsQuery.data.map((record) => (
                  <tr key={record._id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {record.date}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-800">
                      {record.userId.name}
                    </td>
                    <td className="px-6 py-4 text-slate-600">{record.lunch}</td>
                    <td className="px-6 py-4 text-slate-600">
                      {record.dinner}
                    </td>

                    {isAdmin && (
                      <td className="px-6 py-4">
                        {selectedMonth?.status === "open" ? (
                          <button
                            type="button"
                            onClick={() => startEditing(record)}
                            className="font-medium text-blue-600 hover:text-blue-700"
                          >
                            Edit
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Finalized
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppLayout>
  );
}
