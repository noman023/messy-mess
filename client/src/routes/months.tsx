import { useEffect, useState, type SyntheticEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AppLayout } from "../components/layout/app-layout";
import { useAuth } from "../features/auth/auth.context";

import {
  createMonth,
  getMonths,
  getNextMonthSuggestion,
} from "../features/months/months.api";
import { getApiErrorMessage } from "../lib/api-error";

export const Route = createFileRoute("/months")({
  component: MonthsPage,
});

function MonthsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");

  const monthsQuery = useQuery({
    queryKey: ["months"],
    queryFn: getMonths,
  });

  const suggestionQuery = useQuery({
    queryKey: ["months", "next-suggestion"],
    queryFn: getNextMonthSuggestion,
    enabled: user?.role === "admin",
  });

  useEffect(() => {
    if (suggestionQuery.data) {
      setYear(String(suggestionQuery.data.year));
      setMonth(String(suggestionQuery.data.month));
    }
  }, [suggestionQuery.data]);

  const createMutation = useMutation({
    mutationFn: createMonth,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["months"] });
    },
  });

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    createMutation.mutate({
      year: Number(year),
      month: Number(month),
    });
  }

  const isAdmin = user?.role === "admin";

  return (
    <AppLayout title="Months">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Mess Months</h1>
        <p className="mt-1 text-sm text-slate-500">
          View and manage your mess months.
        </p>
      </div>

      {isAdmin && (
        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">
            Create a month
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            The suggested month is editable before creation.
          </p>

          {suggestionQuery.isLoading ? (
            <p className="mt-4 text-sm text-slate-500">
              Loading next-month suggestion...
            </p>
          ) : suggestionQuery.isError ? (
            <p className="mt-4 text-sm text-red-600">
              Could not load the next-month suggestion.
            </p>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end"
            >
              <div className="w-full sm:max-w-40">
                <label
                  htmlFor="year"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Year
                </label>
                <input
                  id="year"
                  type="number"
                  min="2000"
                  required
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="w-full sm:max-w-40">
                <label
                  htmlFor="month"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Month (1–12)
                </label>
                <input
                  id="month"
                  type="number"
                  min="1"
                  max="12"
                  required
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <button
                type="submit"
                disabled={createMutation.isPending}
                className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {createMutation.isPending ? "Creating..." : "Create month"}
              </button>
            </form>
          )}

          {createMutation.error && (
            <p className="text-sm text-red-600">
              {getApiErrorMessage(createMutation.error)}
            </p>
          )}

          {createMutation.isSuccess && (
            <p className="mt-4 text-sm text-green-600">
              Month created successfully.
            </p>
          )}
        </section>
      )}

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-semibold text-slate-800">Existing months</h2>
        </div>

        {monthsQuery.isPending ? (
          <p className="p-6 text-sm text-slate-500">Loading months...</p>
        ) : monthsQuery.isError ? (
          <p className="p-6 text-sm text-red-600">
            Could not load months: {monthsQuery.error.message}
          </p>
        ) : monthsQuery.data.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No months have been created yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Month</th>
                  <th className="px-6 py-3 font-medium">Start date</th>
                  <th className="px-6 py-3 font-medium">End date</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {monthsQuery.data.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-800">
                      {new Date(item.year, item.month - 1).toLocaleString(
                        "en",
                        { month: "long", year: "numeric" },
                      )}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {item.startDate}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {item.endDate}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          item.status === "open"
                            ? "bg-green-100 text-green-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.status}
                      </span>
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
