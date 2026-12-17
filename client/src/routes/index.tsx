import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { AppLayout } from "../components/layout/app-layout";
import { useAuth } from "../features/auth/auth.context";

import { getMonths } from "../features/months/months.api";
import { getBazarAssignments } from "../features/bazar/bazar.api";
import { getMealRecords } from "../features/meals/meals.api";
import { getExpenses } from "../features/expenses/expenses.api";
import { getMonthlyAccount } from "../features/monthly-accounts/monthly-accounts.api";

export const Route = createFileRoute("/")({
  component: HomePage,
});

const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  minimumFractionDigits: 2,
});

function formatMoney(amount: number) {
  return currencyFormatter.format(amount);
}

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function HomePage() {
  const { user } = useAuth();

  // Get all months and select the latest one.
  const monthsQuery = useQuery({
    queryKey: ["months"],
    queryFn: getMonths,
  });

  const months = monthsQuery.data ?? [];

  const currentMonth = [...months].sort(
    (a, b) => b.year - a.year || b.month - a.month,
  )[0];

  const monthId = currentMonth?._id;

  // Load the selected month's data.
  const bazarQuery = useQuery({
    queryKey: ["bazar-assignments", monthId],
    queryFn: () => getBazarAssignments(monthId!),
    enabled: !!monthId,
  });

  const mealsQuery = useQuery({
    queryKey: ["meal-records", monthId],
    queryFn: () => getMealRecords(monthId!),
    enabled: !!monthId,
  });

  const expensesQuery = useQuery({
    queryKey: ["expenses", monthId],
    queryFn: () => getExpenses(monthId!),
    enabled: !!monthId,
  });

  const accountQuery = useQuery({
    queryKey: ["monthly-account", monthId],
    queryFn: () => getMonthlyAccount(monthId!),
    enabled: !!monthId && currentMonth?.status === "finalized",
  });

  const bazarAssignments = bazarQuery.data ?? [];
  const mealRecords = mealsQuery.data ?? [];
  const expenses = expensesQuery.data ?? [];

  // Find this user's bazar assignments.
  const myAssignments = bazarAssignments.filter(
    (assignment) => assignment.userId._id === user?.id,
  );

  // Calculate this user's meal totals.
  const myMeals = mealRecords.filter(
    (record) => record.userId._id === user?.id,
  );

  const totalLunch = myMeals.reduce((total, record) => total + record.lunch, 0);

  const totalDinner = myMeals.reduce(
    (total, record) => total + record.dinner,
    0,
  );

  const totalMeals = totalLunch + totalDinner;

  // Calculate bazar expenses.
  const totalExpenses = expenses.reduce(
    (total, expense) => total + expense.amountTaka,
    0,
  );

  const myContribution = expenses
    .filter((expense) => expense.paidBy._id === user?.id)
    .reduce((total, expense) => total + expense.amountTaka, 0);

  const recentExpenses = [...expenses]
    .sort(
      (a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime() ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 5);

  // Find this user's finalized monthly balance.
  const myAccount = accountQuery.data?.members.find(
    (member) => member.userId._id === user?.id,
  );

  const isLoading =
    monthsQuery.isPending ||
    bazarQuery.isPending ||
    mealsQuery.isPending ||
    expensesQuery.isPending;

  const hasError =
    monthsQuery.isError ||
    bazarQuery.isError ||
    mealsQuery.isError ||
    expensesQuery.isError;

  return (
    <AppLayout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome, {user?.name}!
        </h1>
        <p className="mt-1 text-slate-500">Here's your mess overview.</p>
      </div>

      {monthsQuery.isPending && (
        <p className="text-sm text-slate-500">Loading dashboard...</p>
      )}

      {monthsQuery.isError && (
        <ErrorMessage message="Could not load months. Please try again." />
      )}

      {!monthsQuery.isPending && !monthsQuery.isError && !currentMonth && (
        <EmptyState message="No month has been created yet." />
      )}

      {currentMonth && (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-slate-800">
                {new Date(
                  currentMonth.year,
                  currentMonth.month - 1,
                ).toLocaleDateString("en-BD", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <p className="mt-1 text-sm text-slate-500">Monthly overview</p>
            </div>

            <span
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                currentMonth.status === "open"
                  ? "bg-green-100 text-green-700"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {currentMonth.status === "open" ? "Open" : "Finalized"}
            </span>
          </div>

          {hasError && (
            <ErrorMessage message="Some dashboard information could not be loaded." />
          )}

          {isLoading ? (
            <p className="mb-6 text-sm text-slate-500">
              Loading monthly information...
            </p>
          ) : (
            <>
              {/* Summary cards */}
              <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                  title="My Total Meals"
                  value={totalMeals.toString()}
                  description={`${totalLunch} lunch · ${totalDinner} dinner`}
                />

                <SummaryCard
                  title="Total Bazar Expenses"
                  value={formatMoney(totalExpenses)}
                  description="All members combined"
                />

                <SummaryCard
                  title="My Bazar Contribution"
                  value={formatMoney(myContribution)}
                  description="Total paid by you"
                />

                <SummaryCard
                  title="My Monthly Balance"
                  value={
                    currentMonth.status === "finalized" && myAccount
                      ? formatMoney(Math.abs(myAccount.balancePoisha) / 100)
                      : "Not available"
                  }
                  description={
                    currentMonth.status !== "finalized"
                      ? "Available after finalization"
                      : myAccount
                        ? myAccount.balancePoisha > 0
                          ? "Receivable"
                          : myAccount.balancePoisha < 0
                            ? "Payable"
                            : "Settled"
                        : "No account entry found"
                  }
                  valueClassName={
                    myAccount && myAccount.balancePoisha > 0
                      ? "text-green-600"
                      : myAccount && myAccount.balancePoisha < 0
                        ? "text-red-600"
                        : ""
                  }
                />
              </div>

              {/* Bazar routine */}
              <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold text-slate-800">
                    My Bazar Duty
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Your assigned dates this month
                  </p>
                </div>

                {myAssignments.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No bazar duty assigned to you yet.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {myAssignments.map((assignment) => (
                      <div
                        key={assignment._id}
                        className="rounded-lg bg-slate-50 p-4"
                      >
                        <p className="font-semibold text-slate-800">
                          {formatDate(assignment.startDate)}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          to {formatDate(assignment.endDate)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Recent expenses */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold text-slate-800">
                    Recent Bazar Expenses
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Latest five expense entries
                  </p>
                </div>

                {recentExpenses.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No expenses recorded for this month yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-3 pr-4 font-medium">Date</th>
                          <th className="py-3 pr-4 font-medium">Description</th>
                          <th className="py-3 pr-4 font-medium">Paid by</th>
                          <th className="py-3 text-right font-medium">
                            Amount
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {recentExpenses.map((expense) => (
                          <tr
                            key={expense._id}
                            className="border-b border-slate-100 last:border-0"
                          >
                            <td className="py-3 pr-4 whitespace-nowrap text-slate-600">
                              {formatDate(expense.date)}
                            </td>
                            <td className="py-3 pr-4 text-slate-800">
                              {expense.description}
                            </td>
                            <td className="py-3 pr-4 text-slate-600">
                              {expense.paidBy.name}
                            </td>
                            <td className="py-3 text-right font-medium text-slate-800">
                              {formatMoney(expense.amountTaka)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {accountQuery.isError && currentMonth.status === "finalized" && (
            <ErrorMessage message="Could not load your finalized monthly account." />
          )}
        </>
      )}
    </AppLayout>
  );
}

function SummaryCard({
  title,
  value,
  description,
  valueClassName = "",
}: {
  title: string;
  value: string;
  description: string;
  valueClassName?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className={`mt-2 text-2xl font-bold text-slate-900 ${valueClassName}`}>
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <p className="text-slate-500">{message}</p>
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      {message}
    </div>
  );
}
