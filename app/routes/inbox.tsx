import { Form, Link, useLoaderData } from "react-router";
import { prisma } from "~/services/db.server";
import { requireUser } from "~/services/auth.server";
import { useState } from "react";
import type { Route } from "./+types/inbox";

export async function loader({ request }: Route.LoaderArgs) {
    const user = await requireUser(request);

    // Fetch incoming requests (if homeowner)
    // We fetch these regardless of role to allow "accidental" homeowners (renters who listed a property) to see requests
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

export async function action({ request }: Route.ActionArgs) {
    const user = await requireUser(request);
    const formData = await request.formData();
    const intent = formData.get("intent");
    const requestId = formData.get("requestId") as string;

    if (!requestId) return null;

    if (intent === "approve") {
        const rentRequest = await prisma.rentRequest.findUnique({
            where: { id: requestId },
            include: { property: true }
        });

        if (!rentRequest || rentRequest.property.ownerId !== user.id) {
            throw new Response("Unauthorized", { status: 401 });
        }

        await prisma.$transaction([
            prisma.rentRequest.update({
                where: { id: requestId },
                data: { status: "APPROVED" }
            }),
            prisma.property.update({
                where: { id: rentRequest.propertyId },
                data: { status: "RENTING" }
            })
        ]);

        return { success: true };
    }

    if (intent === "reject") {
        const rentRequest = await prisma.rentRequest.findUnique({
            where: { id: requestId },
            include: { property: true }
        });

        if (!rentRequest || rentRequest.property.ownerId !== user.id) {
            throw new Response("Unauthorized", { status: 401 });
        }

        await prisma.rentRequest.update({
            where: { id: requestId },
            data: { status: "REJECTED" }
        });

        return { success: true };
    }

    return null;
}

export default function Inbox() {
    const { user, incomingRequests, outgoingRequests } = useLoaderData<typeof loader>();
    const [activeTab, setActiveTab] = useState<"REQUESTS" | "APPROVALS">("REQUESTS");

    // Filter Logic
    const now = new Date();
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(now.getFullYear() - 1);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);

    const filteredIncomingRequests = incomingRequests.filter(req => {
        if (activeTab === "REQUESTS") {
            // Show PENDING
            if (req.status === "PENDING") return true;
            // Show REJECTED only if dismissed < 7 days ago (using updatedAt)
            if (req.status === "REJECTED") {
                const rejectedDate = new Date(req.updatedAt);
                return rejectedDate > sevenDaysAgo;
            }
            return false;
        } else {
            // Show APPROVED
            if (req.status === "APPROVED") {
                // Keep for 1 year
                const approvedDate = new Date(req.updatedAt);
                return approvedDate > oneYearAgo;
            }
            return false;
        }
    });

    const hasRequests = filteredIncomingRequests.length > 0;

    // Logic update: Show incoming section if user is marked as HOMEOWNER OR has any incoming requests
    const showIncoming = user.role === "HOMEOWNER" || incomingRequests.length > 0;

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Inbox</h1>
            </div>

            {/* Incoming Requests Section (Homeowner) */}
            {showIncoming && (
                <div className="mb-10">
                    {/* Tabs */}
                    <div className="border-b border-gray-200 dark:border-slate-700 mb-6">
                        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                            <button
                                onClick={() => setActiveTab("REQUESTS")}
                                className={`${activeTab === "REQUESTS"
                                    ? "border-emerald-500 text-emerald-600"
                                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
                            >
                                Requests
                                {incomingRequests.filter(r => r.status === 'PENDING').length > 0 && (
                                    <span className="ml-2 bg-emerald-100 text-emerald-600 py-0.5 px-2 rounded-full text-xs">
                                        {incomingRequests.filter(r => r.status === 'PENDING').length}
                                    </span>
                                )}
                            </button>
                            <button
                                onClick={() => setActiveTab("APPROVALS")}
                                className={`${activeTab === "APPROVALS"
                                    ? "border-emerald-500 text-emerald-600"
                                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
                            >
                                Approvals
                            </button>
                        </nav>
                    </div>

                    <div className="bg-white dark:bg-slate-800 shadow overflow-hidden sm:rounded-md animate-fade-in">
                        <ul className="divide-y divide-gray-200 dark:divide-slate-700">
                            {hasRequests ? (
                                filteredIncomingRequests.map((req) => (
                                    <li key={req.id} className="px-4 py-4 sm:px-6 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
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

                                        <div className="mt-2 sm:flex sm:justify-between items-center bg-gray-50 dark:bg-slate-900/50 p-3 rounded-md">
                                            <div>
                                                <span className="text-xs text-gray-500 uppercase font-semibold">Offer</span>
                                                <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                                    ${req.offerAmount?.toLocaleString() ?? req.property.rentAmount.toLocaleString()}
                                                    <span className="text-sm font-normal text-gray-500">/mo</span>
                                                </p>
                                                {req.offerAmount && req.offerAmount < req.property.rentAmount && (
                                                    <p className="text-xs text-yellow-600 dark:text-yellow-400 font-medium">
                                                        (${req.property.rentAmount - req.offerAmount} below asking)
                                                    </p>
                                                )}
                                            </div>
                                            <div className="mt-2 sm:mt-0 text-sm italic text-gray-600 dark:text-gray-400 max-w-xs">
                                                "{req.message || 'No message provided'}"
                                            </div>
                                        </div>

                                        {req.status === 'PENDING' && (
                                            <div className="mt-4 flex justify-end space-x-3">
                                                <Form method="post">
                                                    <input type="hidden" name="requestId" value={req.id} />
                                                    <input type="hidden" name="intent" value="reject" />
                                                    <button
                                                        type="submit"
                                                        className="inline-flex items-center px-3 py-1.5 border border-gray-300 dark:border-slate-600 shadow-sm text-xs font-medium rounded text-gray-700 dark:text-gray-200 bg-white dark:bg-slate-700 hover:bg-gray-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                                                    >
                                                        Reject
                                                    </button>
                                                </Form>
                                                <Form method="post">
                                                    <input type="hidden" name="requestId" value={req.id} />
                                                    <input type="hidden" name="intent" value="approve" />
                                                    <button
                                                        type="submit"
                                                        className="inline-flex items-center px-3 py-1.5 border border-transparent shadow-sm text-xs font-medium rounded text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
                                                    >
                                                        Approve & Rent
                                                    </button>
                                                </Form>
                                            </div>
                                        )}
                                    </li>
                                ))
                            ) : (
                                <li className="px-4 py-8 text-center text-gray-500 text-sm">
                                    {activeTab === "REQUESTS" ? "No pending or recent requests." : "No approved leases."}
                                </li>
                            )}
                        </ul>
                    </div>
                </div>
            )}

            {/* Outgoing (Renter) - Always visible if they have them */}
            {outgoingRequests.length > 0 && (
                <div>
                    <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Your Sent Applications</h2>
                    <div className="bg-white dark:bg-slate-800 shadow overflow-hidden sm:rounded-md">
                        <ul className="divide-y divide-gray-200 dark:divide-slate-700">
                            {outgoingRequests.map((req) => (
                                <li key={req.id}>
                                    <Link to={`/dashboard/property/${req.propertyId}`} className="block hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors">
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
                                            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                                                Applied on {new Date(req.createdAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}
        </div>
    );
}
