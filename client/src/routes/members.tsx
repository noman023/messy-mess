import { useState, type SyntheticEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AppLayout } from "../components/layout/app-layout";
import { AuthGuard } from "../features/auth/auth-guard";

import {
  activateMember,
  createMember,
  deactivateMember,
  getMembers,
} from "../features/members/members.api";
import { getApiErrorMessage } from "../lib/api-error";

export const Route = createFileRoute("/members")({
  component: MembersPage,
});

function MembersPage() {
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const membersQuery = useQuery({
    queryKey: ["members"],
    queryFn: getMembers,
  });

  async function refreshMembers() {
    await queryClient.invalidateQueries({ queryKey: ["members"] });
  }

  const createMutation = useMutation({
    mutationFn: createMember,
    onSuccess: async () => {
      setName("");
      setEmail("");
      setPassword("");
      await refreshMembers();
    },
  });

  const activateMutation = useMutation({
    mutationFn: activateMember,
    onSuccess: refreshMembers,
  });

  const deactivateMutation = useMutation({
    mutationFn: deactivateMember,
    onSuccess: refreshMembers,
  });

  function handleCreate(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    createMutation.mutate({ name, email, password });
  }

  const members = membersQuery.data ?? [];
  const activeCount = members.filter((member) => member.isActive).length;
  const isBusy = activateMutation.isPending || deactivateMutation.isPending;

  return (
    <AuthGuard allowedRoles={["admin"]}>
      <AppLayout title="Members">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Mess Members</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage the people living in your mess.
          </p>
        </div>

        {/* Active seats */}
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">Active occupants</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {membersQuery.isSuccess ? activeCount : "—"}
                <span className="text-base font-medium text-slate-400">
                  {" "}
                  / 10
                </span>
              </p>
            </div>

            <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{
                  width: `${Math.min((activeCount / 10) * 100, 100)}%`,
                }}
              />
            </div>
          </div>
        </section>

        {/* Create member */}
        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">Add a member</h2>
          <p className="mt-1 text-sm text-slate-500">
            New members are added as active mess members.
          </p>

          <form
            onSubmit={handleCreate}
            className="mt-5 grid gap-4 sm:grid-cols-2"
          >
            <div>
              <label
                htmlFor="member-name"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Name
              </label>
              <input
                id="member-name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                placeholder="Member name"
              />
            </div>

            <div>
              <label
                htmlFor="member-email"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Email
              </label>
              <input
                id="member-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                placeholder="member@example.com"
              />
            </div>

            <div>
              <label
                htmlFor="member-password"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Initial password
              </label>
              <input
                id="member-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                placeholder="At least 8 characters"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={
                  createMutation.isPending ||
                  (membersQuery.isSuccess && activeCount >= 10)
                }
                className="w-full rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {createMutation.isPending ? "Adding..." : "Add member"}
              </button>
            </div>
          </form>

          {membersQuery.isSuccess && activeCount >= 10 && (
            <p className="mt-3 text-sm text-amber-700">
              All 10 seats are occupied. Deactivate a member before adding a
              replacement.
            </p>
          )}

          {createMutation.error && (
            <p className="text-sm text-red-600">
              {getApiErrorMessage(createMutation.error)}
            </p>
          )}

          {createMutation.isSuccess && (
            <p className="mt-3 text-sm text-green-600">
              Member added successfully.
            </p>
          )}
        </section>

        {/* Members list */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="font-semibold text-slate-800">All members</h2>
          </div>

          {membersQuery.isPending ? (
            <p className="p-6 text-sm text-slate-500">Loading members...</p>
          ) : membersQuery.isError ? (
            <p className="p-6 text-sm text-red-600">
              Could not load members: {membersQuery.error.message}
            </p>
          ) : members.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No members found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-medium">Name</th>
                    <th className="px-6 py-3 font-medium">Email</th>
                    <th className="px-6 py-3 font-medium">Role</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {members.map((member) => {
                    const isUpdating =
                      isBusy &&
                      (activateMutation.variables === member._id ||
                        deactivateMutation.variables === member._id);

                    return (
                      <tr key={member._id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-800">
                          {member.name}
                        </td>

                        <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                          {member.email}
                        </td>

                        <td className="px-6 py-4 capitalize text-slate-600">
                          {member.role}
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              member.isActive
                                ? "bg-green-100 text-green-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {member.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-6 py-4">
                          {member.role === "admin" ? (
                            <span className="text-xs text-slate-400">
                              Admin account
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                member.isActive
                                  ? deactivateMutation.mutate(member._id)
                                  : activateMutation.mutate(member._id)
                              }
                              className={`font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                                member.isActive
                                  ? "text-red-600 hover:text-red-700"
                                  : "text-blue-600 hover:text-blue-700"
                              }`}
                            >
                              {isUpdating
                                ? "Updating..."
                                : member.isActive
                                  ? "Deactivate"
                                  : "Activate"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {(activateMutation.isError || deactivateMutation.isError) && (
            <p className="border-t border-slate-100 px-6 py-3 text-sm text-red-600">
              {activateMutation.error?.message ??
                deactivateMutation.error?.message}
            </p>
          )}
        </section>
      </AppLayout>
    </AuthGuard>
  );
}
