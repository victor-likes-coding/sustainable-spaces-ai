import { Link, useLoaderData } from "react-router";
import { prisma } from "~/services/db.server";
import { requireUser } from "~/services/auth.server";
import type { Route } from "./+types/inbox";

export async function loader({ request }: Route.LoaderArgs) {
    const user = await requireUser(request);

    // Fetch incoming requests (if homeowner)
    const incomingRequests = await prisma.rentRequest.findMany({
        where: {
            property: {
                ownerId: user.id
            }
        },
        include: {
            property: true,
            renter: true
        },
        orderBy: { createdAt: "desc" }
    });

    // Fetch outgoing requests (if renter)
    const outgoingRequests = await prisma.rentRequest.findMany({
        where: {
            renterId: user.id
        },
        include: {
            property: true
        },
        orderBy: { createdAt: "desc" }
    });

    return { user, incomingRequests, outgoingRequests };
}

export default function Inbox() {
    const { user, incomingRequests, outgoingRequests } = useLoaderData<typeof loader>();

    return (
        <div>
            <div className="md:flex md:items-center md:justify-between mb-6">
                <div className="min-w-0 flex-1">
                    <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-slate-100 sm:truncate sm:text-3xl sm:tracking-tight">
                        Inbox
                    </h2>
                </div>


            </div>

            <div className="space-y-8">
                {/* Incoming Requests (Homeowner view) */}
                {user.role === "HOMEOWNER" && (
                    <div className="bg-white dark:bg-slate-800 shadow overflow-hidden sm:rounded-md">
                        <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-slate-700">
                            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-slate-100">Incoming Rent Requests</h3>
                        </div>
                        <ul className="divide-y divide-gray-200 dark:divide-slate-700">

                            {incomingRequests.map((req) => (
                                <li key={req.id} className="px-4 py-4 sm:px-6">
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm font-medium text-emerald-600 truncate">
                                            {req.property.address}
                                        </p>
                                        <div className="ml-2 flex-shrink-0 flex">
                                            <p className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                                ${req.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                                                    req.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                                                        'bg-yellow-100 text-yellow-800'}`}>
                                                {req.status}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-2 sm:flex sm:justify-between">
                                        <div className="sm:flex">
                                            <p className="flex items-center text-sm text-gray-500 dark:text-slate-400">
                                                From: {req.renter.name} ({req.renter.email})
                                            </p>
                                        </div>
                                        <div className="mt-2 flex items-center text-sm text-gray-500 dark:text-slate-400 sm:mt-0">
                                            <p>{new Date(req.createdAt).toLocaleDateString()}</p>
                                        </div>
                                    </div>
                                    <div className="mt-2 text-sm text-gray-500 dark:text-slate-400">
                                        Message: {req.message || "No message"}
                                    </div>

                                    {/* Action buttons could go here (Approve/Reject) - MVP skip for now */}
                                </li>
                            ))}
                            {incomingRequests.length === 0 && (
                                <li className="px-4 py-6 text-center text-gray-500 text-sm">No incoming requests.</li>
                            )}
                        </ul>
                    </div>
                )}

                {/* Outgoing Requests (Renter view) */}
                <div className="bg-white dark:bg-slate-800 shadow overflow-hidden sm:rounded-md">
                    <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-slate-700">
                        <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-slate-100">Your Sent Requests</h3>
                    </div>
                    <ul className="divide-y divide-gray-200 dark:divide-slate-700">
                        {outgoingRequests.map((req) => (
                            <li key={req.id}>
                                <Link to={`/dashboard/property/${req.propertyId}`} className="block hover:bg-gray-50 dark:hover:bg-slate-700">

                                    <div className="px-4 py-4 sm:px-6">
                                        <div className="flex items-center justify-between">
                                            <p className="text-sm font-medium text-emerald-600 truncate">
                                                {req.property.address}
                                            </p>
                                            <div className="ml-2 flex-shrink-0 flex">
                                                <p className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                                    ${req.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                                                        req.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                                                            'bg-slate-100 text-slate-800'}`}>
                                                    {req.status}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="mt-2 sm:flex sm:justify-between">
                                            <div className="sm:flex">
                                                <p className="flex items-center text-sm text-gray-500 dark:text-slate-400">
                                                    Applied on {new Date(req.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>

                                    </div>
                                </Link>
                            </li>
                        ))}
                        {outgoingRequests.length === 0 && (
                            <li className="px-4 py-6 text-center text-gray-500 text-sm">No sent requests.</li>
                        )}
                    </ul>
                </div>
            </div>
        </div>
    );
}
