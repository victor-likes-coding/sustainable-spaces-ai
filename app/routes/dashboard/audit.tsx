import { type LoaderFunctionArgs, redirect } from "react-router";
import { useLoaderData } from "react-router";
import { requireStaff } from "~/services/auth.server";
import { prisma } from "~/services/db.server";

export async function loader({ request }: LoaderFunctionArgs) {
    await requireStaff(request);

    const logs = await prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            actor: { select: { name: true, email: true } },
            target: { select: { name: true, email: true } },
        },
        take: 100, // Limit for MVP
    });

    return { logs };
}

export default function AuditLogs() {
    const { logs } = useLoaderData<typeof loader>();

    return (
        <div className="max-w-6xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">System Audit Logs</h1>
            <div className="bg-white dark:bg-slate-800 shadow overflow-hidden sm:rounded-md">
                <ul className="divide-y divide-gray-200 dark:divide-slate-700">
                    {logs.map((log) => (
                        <li key={log.id} className="px-4 py-4 sm:px-6 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition">
                            <div className="flex items-center justify-between">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200">
                                            {log.action}
                                        </span>
                                        <span className="text-xs text-gray-500">
                                            {new Date(log.createdAt).toLocaleString()}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-900 dark:text-white">
                                        <span className="font-semibold text-emerald-600">
                                            {log.actor.name || log.actor.email}
                                        </span>
                                        {" "}performed action on{" "}
                                        <span className="font-semibold text-emerald-600">
                                            {log.target ? (log.target.name || log.target.email) : "System/Unknown"}
                                        </span>
                                    </p>
                                    {log.details && (
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 font-mono bg-gray-50 dark:bg-slate-900/50 p-1 rounded inline-block">
                                            {log.details}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </li>
                    ))}
                    {logs.length === 0 && (
                        <li className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                            No logs found.
                        </li>
                    )}
                </ul>
            </div>
        </div>
    );
}
