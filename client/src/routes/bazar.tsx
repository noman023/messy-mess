import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AppLayout } from "../components/layout/app-layout";
import { useAuth } from "../features/auth/auth.context";

import { getMonths } from "../features/months/months.api";
import {
  generateBazarAssignments,
  getBazarAssignments,
} from "../features/bazar/bazar.api";

import type { MessMonth } from "../features/months/months.types";

export const Route = createFileRoute("/bazar")({
  component: BazarPage,
});

function formatMonth(month: MessMonth) {
  return new Date(month.year, month.month - 1).toLocaleString("en", {
    month: "long",
    year: "numeric",
  });
}

function BazarPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedMonthId, setSelectedMonthId] = useState("");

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

  const generateMutation = useMutation({
    mutationFn: generateBazarAssignments,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["bazar-assignments", selectedMonthId],
      });
    },
  });

  const isAdmin = user?.role === "admin";
  const canGenerate =
    isAdmin &&
    selectedMonth?.status === "open" &&
    assignmentsQuery.isSuccess &&
    assignmentsQuery.data.length === 0;

  function handleGenerate() {
    if (!selectedMonthId) return;

    generateMutation.mutate({ monthId: selectedMonthId });
  }

  return (
    <AppLayout title="Bazar">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Bazar Assignments</h1>
        <p className="mt-1 text-sm text-slate-500">
          View who is responsible for bazar on each date.
        </p>
      </div>

      {/* Month selector */}
      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <label
          htmlFor="bazar-month"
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
          <p className="text-sm text-slate-500">
            No months have been created yet.
          </p>
        ) : (
          <select
            id="bazar-month"
            value={selectedMonthId}
            onChange={(event) => {
              setSelectedMonthId(event.target.value);
              generateMutation.reset();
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

      {/* Generate assignments */}
      {isAdmin && selectedMonth && (
        <section className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-800">
              Generate assignments
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Randomly assign the active members to this month's dates.
            </p>
          </div>

          {selectedMonth.status !== "open" ? (
            <span className="text-sm text-slate-500">
              This month is finalized.
            </span>
          ) : assignmentsQuery.isSuccess && assignmentsQuery.data.length > 0 ? (
            <span className="text-sm font-medium text-green-700">
              Assignments already generated
            </span>
          ) : (
            <button
              type="button"
              onClick={handleGenerate}
              disabled={
                !canGenerate ||
                generateMutation.isPending ||
                assignmentsQuery.isPending
              }
              className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generateMutation.isPending
                ? "Generating..."
                : "Generate assignments"}
            </button>
          )}
        </section>
      )}

      {generateMutation.isError && (
        <p className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          Could not generate assignments: {generateMutation.error.message}
        </p>
      )}

      {/* Assignment list */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-semibold text-slate-800">
            {selectedMonth ? formatMonth(selectedMonth) : "Assignments"}
          </h2>
        </div>

        {!selectedMonthId || assignmentsQuery.isPending ? (
          <p className="p-6 text-sm text-slate-500">Loading assignments...</p>
        ) : assignmentsQuery.isError ? (
          <p className="p-6 text-sm text-red-600">
            Could not load assignments: {assignmentsQuery.error.message}
          </p>
        ) : assignmentsQuery.data.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No assignments generated for this month yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Position</th>
                  <th className="px-6 py-3 font-medium">Member</th>
                  <th className="px-6 py-3 font-medium">Start date</th>
                  <th className="px-6 py-3 font-medium">End date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {assignmentsQuery.data.map((assignment) => (
                  <tr key={assignment._id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 text-slate-500">
                      {assignment.drawPosition}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-800">
                      {assignment.userId.name}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {assignment.startDate}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {assignment.endDate}
                    </td>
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
