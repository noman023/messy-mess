import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AppLayout } from "../components/layout/app-layout";
import { useAuth } from "../features/auth/auth.context";

import { getMonths } from "../features/months/months.api";

import {
  finalizeMonthlyAccount,
  getMonthlyAccount,
  getMonthlyAccountPreview,
} from "../features/monthly-accounts/monthly-accounts.api";

import type { MonthlyAccountMember } from "../features/monthly-accounts/monthly-accounts.types";

import { getApiErrorMessage } from "../lib/api-error";

export const Route = createFileRoute("/accounts")({
  component: AccountsPage,
});

function formatPoisha(amountPoisha: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountPoisha / 100);
}

function AccountsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedMonthId, setSelectedMonthId] = useState("");

  const monthsQuery = useQuery({
    queryKey: ["months"],
    queryFn: getMonths,
  });

  useEffect(() => {
    const months = monthsQuery.data;

    if (!months?.length) return;

    const selectedExists = months.some(
      (month) => month._id === selectedMonthId,
    );

    if (!selectedMonthId || !selectedExists) {
      setSelectedMonthId(months[0]._id);
    }
  }, [monthsQuery.data, selectedMonthId]);

  const selectedMonth = monthsQuery.data?.find(
    (month) => month._id === selectedMonthId,
  );

  const isAdmin = user?.role === "admin";
  const isFinalized = selectedMonth?.status === "finalized";

  // Fetch preview for open months.
  const previewQuery = useQuery({
    queryKey: ["monthly-account-preview", selectedMonthId],
    queryFn: () => getMonthlyAccountPreview(selectedMonthId),
    enabled: Boolean(selectedMonthId && selectedMonth?.status === "open"),
  });

  // Fetch saved account for finalized months.
  const accountQuery = useQuery({
    queryKey: ["monthly-account", selectedMonthId],
    queryFn: () => getMonthlyAccount(selectedMonthId),
    enabled: Boolean(selectedMonthId && isFinalized),
  });

  const finalizeMutation = useMutation({
    mutationFn: finalizeMonthlyAccount,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["months"] }),
        queryClient.invalidateQueries({
          queryKey: ["monthly-account", selectedMonthId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["monthly-account-preview", selectedMonthId],
        }),
      ]);
    },
  });

  function handleFinalize() {
    if (!selectedMonthId || !previewQuery.data) return;

    const confirmed = window.confirm(
      "Have you reviewed all meal counts, expenses, and balances? Finalizing will lock this month's records.",
    );

    if (confirmed) {
      finalizeMutation.mutate(selectedMonthId);
    }
  }

  const monthLabel = selectedMonth
    ? new Date(selectedMonth.year, selectedMonth.month - 1).toLocaleString(
        "en",
        {
          month: "long",
          year: "numeric",
        },
      )
    : "";

  return (
    <AppLayout title="Monthly Accounts">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Monthly Accounts</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review monthly meal bills, bazar contributions, and member balances.
        </p>
      </div>

      {/* Month selector */}
      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <label
          htmlFor="account-month"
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
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="w-full sm:max-w-xs">
              <select
                id="account-month"
                value={selectedMonthId}
                onChange={(event) => setSelectedMonthId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {monthsQuery.data.map((month) => (
                  <option key={month._id} value={month._id}>
                    {new Date(month.year, month.month - 1).toLocaleString(
                      "en",
                      {
                        month: "long",
                        year: "numeric",
                      },
                    )}
                  </option>
                ))}
              </select>
            </div>

            {selectedMonth && (
              <span
                className={`inline-flex w-fit rounded-full px-3 py-1.5 text-xs font-medium ${
                  isFinalized
                    ? "bg-slate-100 text-slate-700"
                    : "bg-green-100 text-green-700"
                }`}
              >
                {selectedMonth.status}
              </span>
            )}
          </div>
        )}
      </section>

      {/* Open month: preview and finalization */}
      {selectedMonth && !isFinalized && (
        <>
          <section className="mb-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-800">
              {monthLabel} account preview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              This is a live calculation. Nothing has been finalized or saved
              yet.
            </p>
          </section>

          {previewQuery.isPending ? (
            <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              Calculating monthly account...
            </p>
          ) : previewQuery.isError ? (
            <p className="rounded-xl border border-red-200 bg-white p-6 text-sm text-red-600">
              Could not calculate preview:{" "}
              {getApiErrorMessage(previewQuery.error)}
            </p>
          ) : previewQuery.data ? (
            <>
              <AccountBreakdown
                totalExpensesPoisha={previewQuery.data.totalExpensesPoisha}
                totalMeals={previewQuery.data.totalMeals}
                members={previewQuery.data.members}
              />

              <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="font-semibold text-slate-800">
                  Review and finalize
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Check the meal counts, meal bills, bazar contributions, and
                  balances above. Finalization will save this account and lock
                  the month.
                </p>

                {isAdmin ? (
                  <>
                    <button
                      type="button"
                      onClick={handleFinalize}
                      disabled={finalizeMutation.isPending}
                      className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {finalizeMutation.isPending
                        ? "Finalizing..."
                        : "Finalize account"}
                    </button>

                    {finalizeMutation.isError && (
                      <p className="mt-3 text-sm text-red-600">
                        {getApiErrorMessage(finalizeMutation.error)}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">
                    Only the admin can finalize this month's account.
                  </p>
                )}
              </section>
            </>
          ) : null}
        </>
      )}

      {/* Finalized month: saved account */}
      {selectedMonth && isFinalized && (
        <>
          {accountQuery.isPending ? (
            <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              Loading finalized account...
            </p>
          ) : accountQuery.isError ? (
            <p className="rounded-xl border border-red-200 bg-white p-6 text-sm text-red-600">
              Could not load account: {getApiErrorMessage(accountQuery.error)}
            </p>
          ) : accountQuery.data ? (
            <>
              <AccountBreakdown
                totalExpensesPoisha={accountQuery.data.totalExpensesPoisha}
                totalMeals={accountQuery.data.totalMeals}
                members={accountQuery.data.members}
              />

              <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-semibold text-slate-800">
                  Finalization details
                </h2>

                <p className="mt-2 text-sm text-slate-600">
                  Finalized by:{" "}
                  <span className="font-medium">
                    {accountQuery.data.finalizedBy.name}
                  </span>
                </p>

                <p className="mt-1 text-sm text-slate-600">
                  Finalized at:{" "}
                  {new Date(accountQuery.data.finalizedAt).toLocaleString()}
                </p>
              </section>
            </>
          ) : null}
        </>
      )}
    </AppLayout>
  );
}

type AccountBreakdownProps = {
  totalExpensesPoisha: number;
  totalMeals: number;
  members: MonthlyAccountMember[];
};

function AccountBreakdown({
  totalExpensesPoisha,
  totalMeals,
  members,
}: AccountBreakdownProps) {
  const mealRatePoisha = totalMeals > 0 ? totalExpensesPoisha / totalMeals : 0;

  return (
    <>
      {/* Summary */}
      <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SummaryCard
          label="Total bazar expenses"
          value={formatPoisha(totalExpensesPoisha)}
        />

        <SummaryCard
          label="Total meals"
          value={totalMeals.toLocaleString("en")}
        />

        <SummaryCard label="Meal rate" value={formatPoisha(mealRatePoisha)} />
      </section>

      {/* Member breakdown */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-semibold text-slate-800">
            Member-wise breakdown
          </h2>
        </div>

        {members.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No member records found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Member</th>
                  <th className="px-5 py-3 font-medium">Lunch</th>
                  <th className="px-5 py-3 font-medium">Dinner</th>
                  <th className="px-5 py-3 font-medium">Total meals</th>
                  <th className="px-5 py-3 font-medium">Meal bill</th>
                  <th className="px-5 py-3 font-medium">Bazar contribution</th>
                  <th className="px-5 py-3 font-medium">Balance</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {members.map((member) => (
                  <tr key={member.userId._id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
                      {member.userId.name}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {member.totalLunch}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {member.totalDinner}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {member.totalMeals}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {formatPoisha(member.mealBillPoisha)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {formatPoisha(member.bazarContributionPoisha)}
                    </td>

                    <td
                      className={`whitespace-nowrap px-5 py-4 font-semibold ${
                        member.balancePoisha > 0
                          ? "text-green-700"
                          : member.balancePoisha < 0
                            ? "text-red-600"
                            : "text-slate-600"
                      }`}
                    >
                      {member.balancePoisha > 0 && "+"}
                      {formatPoisha(member.balancePoisha)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="mt-4 text-xs text-slate-500">
        Positive balance means receivable. Negative balance means payable.
        Individual settlements are not included.
      </p>
    </>
  );
}

type SummaryCardProps = {
  label: string;
  value: string;
};

function SummaryCard({ label, value }: SummaryCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
