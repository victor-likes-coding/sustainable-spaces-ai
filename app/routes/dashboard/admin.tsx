import { type LoaderFunctionArgs, type ActionFunctionArgs, redirect } from "react-router";
import { Form, useLoaderData, useNavigation } from "react-router";
import { useState, useEffect } from "react";
import { requireAdmin } from "~/services/auth.server";
import { prisma } from "~/services/db.server";

export async function loader({ request }: LoaderFunctionArgs) {
    await requireAdmin(request);
    const users = await prisma.user.findMany({
        orderBy: { createdAt: "desc" },
    });
    return { users };
}

export async function action({ request }: ActionFunctionArgs) {
    const admin = await requireAdmin(request);
    const formData = await request.formData();
    const intent = formData.get("intent");
    const userId = formData.get("userId") as string;

    if (intent === "updateRole") {
        const newRole = formData.get("role") as string;

        await prisma.$transaction([
            prisma.user.update({
                where: { id: userId },
                data: { role: newRole },
            }),
            prisma.auditLog.create({
                data: {
                    action: "ROLE_UPDATE",
                    actorId: admin.id,
                    targetId: userId,
                    details: `Role updated to ${newRole}`,
                },
            })
        ]);
    } else if (intent === "deactivate") {
        await prisma.$transaction([
            prisma.user.update({
                where: { id: userId },
                data: { isActive: false },
            }),
            prisma.auditLog.create({
                data: {
                    action: "USER_DEACTIVATE",
                    actorId: admin.id,
                    targetId: userId,
                    details: "User deactivated by admin",
                },
            })
        ]);
    } else if (intent === "reactivate") {
        await prisma.$transaction([
            prisma.user.update({
                where: { id: userId },
                data: { isActive: true },
            }),
            prisma.auditLog.create({
                data: {
                    action: "USER_REACTIVATE",
                    actorId: admin.id,
                    targetId: userId,
                    details: "User reactivated by admin",
                },
            })
        ]);
    }

    return null;
}


export default function AdminDashboard() {
    const { users } = useLoaderData<typeof loader>();
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";

    // Deactivation Modal State
    const [userToDeactivate, setUserToDeactivate] = useState<typeof users[0] | null>(null);

    // Close modal on ESC
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape") setUserToDeactivate(null);
        };
        window.addEventListener("keydown", handleEsc);
        return () => window.removeEventListener("keydown", handleEsc);
    }, []);

    return (
        <div className="max-w-6xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Admin User Management</h1>
            <div className="bg-white dark:bg-slate-800 shadow overflow-hidden sm:rounded-md">
                <ul className="divide-y divide-gray-200 dark:divide-slate-700">
                    {users.map((user) => (
                        <li key={user.id}>
                            <div className="px-4 py-4 sm:px-6 flex items-center justify-between">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className={`text-sm font-medium truncate ${user.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400 line-through'}`}>
                                            {user.name || "No Name"}
                                        </p>
                                        {!user.isActive && <span className="text-xs bg-red-100 text-red-800 px-2 py-0.5 rounded-full">Inactive</span>}
                                    </div>
                                    <p className="text-sm text-gray-500 truncate">{user.email}</p>
                                    <p className="text-xs text-gray-400 mt-1">Joined: {new Date(user.createdAt).toLocaleDateString()}</p>
                                </div>
                                <div className="flex items-center space-x-4">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.role === "ADMIN" ? "bg-purple-100 text-purple-800" :
                                        user.role === "STAFF" ? "bg-blue-100 text-blue-800" :
                                            "bg-gray-100 text-gray-800"
                                        }`}>
                                        {user.role}
                                    </span>

                                    <div className="flex items-center space-x-2">
                                        {/* Edit Role */}
                                        <Form method="post" className="flex items-center space-x-1">
                                            <input type="hidden" name="intent" value="updateRole" />
                                            <input type="hidden" name="userId" value={user.id} />
                                            <select
                                                name="role"
                                                defaultValue={user.role}
                                                className="block w-24 pl-2 pr-6 py-1 text-xs border-gray-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 rounded-md dark:bg-slate-700 dark:text-white"
                                            >
                                                <option value="RENTER">Renter</option>
                                                <option value="HOMEOWNER">Homeowner</option>
                                                <option value="STAFF">Staff</option>
                                                <option value="ADMIN">Admin</option>
                                            </select>
                                            <button
                                                title="Save Role"
                                                type="submit"
                                                disabled={isSubmitting}
                                                className="text-emerald-600 hover:text-emerald-900 dark:text-emerald-400 dark:hover:text-emerald-300 p-1"
                                            >
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                </svg>
                                            </button>
                                        </Form>

                                        {/* Deactivate / Reactivate */}
                                        {user.isActive ? (
                                            <button
                                                type="button"
                                                onClick={() => setUserToDeactivate(user)}
                                                title="Deactivate User"
                                                className="p-1 rounded-full text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                                            >
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            </button>
                                        ) : (
                                            <Form method="post" onSubmit={(e) => !confirm("Reactivate this user?") && e.preventDefault()}>
                                                <input type="hidden" name="intent" value="reactivate" />
                                                <input type="hidden" name="userId" value={user.id} />
                                                <button
                                                    type="submit"
                                                    disabled={isSubmitting}
                                                    title="Reactivate User"
                                                    className="p-1 rounded-full text-emerald-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                                                >
                                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                                    </svg>
                                                </button>
                                            </Form>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>

            {/* Deactivation Confirmation Modal */}
            {userToDeactivate && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6" role="dialog" aria-modal="true">
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
                        onClick={() => setUserToDeactivate(null)}
                    ></div>

                    {/* Modal Panel */}
                    <div className="relative transform overflow-hidden rounded-lg bg-white dark:bg-slate-800 px-4 pb-4 pt-5 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6">
                        <div className="absolute right-0 top-0 hidden pr-4 pt-4 sm:block">
                            <button
                                type="button"
                                className="rounded-md bg-white dark:bg-slate-800 text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                                onClick={() => setUserToDeactivate(null)}
                            >
                                <span className="sr-only">Close</span>
                                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="sm:flex sm:items-start">
                            <div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
                                <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                                </svg>
                            </div>
                            <div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
                                <h3 className="text-base font-semibold leading-6 text-gray-900 dark:text-white">Deactivate User</h3>
                                <div className="mt-2">
                                    <p className="text-sm text-gray-500 dark:text-gray-300">
                                        Are you sure you want to deactivate <span className="font-bold">{userToDeactivate.name || userToDeactivate.email}</span>?
                                        They will lose access to the platform immediately. This action can be undone later.
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
                            <Form method="post" onSubmit={() => setUserToDeactivate(null)}>
                                <input type="hidden" name="intent" value="deactivate" />
                                <input type="hidden" name="userId" value={userToDeactivate.id} />
                                <button
                                    type="submit"
                                    className="inline-flex w-full justify-center rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-500 sm:ml-3 sm:w-auto"
                                >
                                    Deactivate
                                </button>
                            </Form>
                            <button
                                type="button"
                                className="mt-3 inline-flex w-full justify-center rounded-md bg-white dark:bg-slate-700 px-3 py-2 text-sm font-semibold text-gray-900 dark:text-gray-200 shadow-sm ring-1 ring-inset ring-gray-300 dark:ring-slate-600 hover:bg-gray-50 dark:hover:bg-slate-600 sm:mt-0 sm:w-auto"
                                onClick={() => setUserToDeactivate(null)}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
