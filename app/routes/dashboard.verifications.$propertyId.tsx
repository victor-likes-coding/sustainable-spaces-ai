import { data, redirect } from "react-router";
import { Form, useLoaderData, useActionData, Link } from "react-router";
import { prisma } from "~/services/db.server";
import { requireStaff } from "~/services/auth.server";

// Interfaces for document parsing
interface PropertyDocument {
    type: string;
    url: string;
    uploadedAt: string;
}

export async function loader({ request, params }: { request: Request; params: { propertyId: string } }) {
    const admin = await requireStaff(request);

    const property = await prisma.property.findUnique({
        where: { id: params.propertyId },
        include: {
            owner: true,
            verificationLogs: {
                orderBy: { createdAt: "desc" },
                take: 5,
                include: {
                    admin: {
                        select: { name: true, email: true }
                    }
                }
            }
        }
    });

    if (!property) {
        throw new Response("Not Found", { status: 404 });
    }

    // Parse documents safely
    let documents: PropertyDocument[] = [];
    try {
        documents = property.documents ? JSON.parse(property.documents) : [];
    } catch (e) {
        console.error("Error parsing property documents:", e);
        documents = [];
    }

    return data({ property, documents, admin });
}

export async function action({ request, params }: { request: Request; params: { propertyId: string } }) {
    const admin = await requireStaff(request);
    const formData = await request.formData();
    const intent = formData.get("intent");
    const notes = formData.get("notes") as string || "";
    const issues = formData.getAll("issues");

    if (intent === "approve") {
        await prisma.$transaction([
            prisma.property.update({
                where: { id: params.propertyId },
                data: {
                    verificationStatus: "VERIFIED",
                    verifiedAt: new Date(),
                    verifiedById: admin.id,
                    requiresReview: false
                }
            }),
            prisma.verificationLog.create({
                data: {
                    propertyId: params.propertyId,
                    adminId: admin.id,
                    action: "APPROVED",
                    notes,
                    metadata: JSON.stringify({ issues: issues.length > 0 ? issues : null })
                }
            }),
            // Send email to owner
            prisma.notification.create({
                data: {
                    userId: (await prisma.property.findUniqueOrThrow({
                        where: { id: params.propertyId }
                    })).ownerId,
                    type: "PROPERTY_VERIFIED",
                    title: "Property Verified!",
                    message: `Your property listing has been verified and is now live on the platform.`,
                    metadata: JSON.stringify({ propertyId: params.propertyId })
                }
            })
        ]);

        return redirect("/dashboard/verifications");
    }

    if (intent === "reject") {
        const reason = formData.get("reason");

        await prisma.$transaction([
            prisma.property.update({
                where: { id: params.propertyId },
                data: {
                    verificationStatus: "REJECTED",
                    requiresReview: false,
                    reviewNotes: reason as string
                }
            }),
            prisma.verificationLog.create({
                data: {
                    propertyId: params.propertyId,
                    adminId: admin.id,
                    action: "REJECTED",
                    notes: `${reason}: ${notes}`,
                    metadata: JSON.stringify({ issues })
                }
            }),
            prisma.notification.create({
                data: {
                    userId: (await prisma.property.findUniqueOrThrow({
                        where: { id: params.propertyId }
                    })).ownerId,
                    type: "PROPERTY_REJECTED",
                    title: "Property Verification Required",
                    message: `Your property listing needs additional verification. Reason: ${reason}`,
                    metadata: JSON.stringify({ propertyId: params.propertyId, reason })
                }
            })
        ]);

        return redirect("/dashboard/verifications");
    }

    if (intent === "request_more") {
        const requestedDocs = formData.getAll("requestedDocs");

        await prisma.$transaction([
            prisma.property.update({
                where: { id: params.propertyId },
                data: {
                    verificationStatus: "UNDER_REVIEW",
                    requiresReview: true
                }
            }),
            prisma.verificationLog.create({
                data: {
                    propertyId: params.propertyId,
                    adminId: admin.id,
                    action: "REQUESTED_INFO",
                    notes: `Requested additional documents: ${requestedDocs.join(", ")}. ${notes}`,
                    metadata: JSON.stringify({ requestedDocs })
                }
            }),
            prisma.notification.create({
                data: {
                    userId: (await prisma.property.findUniqueOrThrow({
                        where: { id: params.propertyId }
                    })).ownerId,
                    type: "MORE_INFO_NEEDED",
                    title: "Additional Documents Required",
                    message: `We need additional documents to verify your property: ${requestedDocs.join(", ")}`,
                    metadata: JSON.stringify({ propertyId: params.propertyId, requestedDocs })
                }
            })
        ]);

        return redirect("/dashboard/verifications");
    }

    if (intent === "flag") {
        // Flagging doesn't require transaction (unless we add log)
        await prisma.property.update({
            where: { id: params.propertyId },
            data: {
                verificationStatus: "FLAGGED",
                requiresReview: true,
                reviewNotes: notes
            }
        });

        await prisma.verificationLog.create({
            data: {
                propertyId: params.propertyId,
                adminId: admin.id,
                action: "FLAGGED",
                notes: notes,
            }
        });

        return redirect("/dashboard/verifications");
    }

    return null;
}

export default function VerificationReview() {
    const { property, documents, admin } = useLoaderData<typeof loader>();
    const actionData = useActionData();

    return (
        <div className="p-6 max-w-6xl mx-auto">
            {/* Header */}
            <div className="mb-6">
                <div className="flex justify-between items-start">
                    <div>
                        <div className="flex items-center gap-3">
                            <Link to="/dashboard/verifications" className="text-sm text-gray-500 hover:text-emerald-600">← Back to Queue</Link>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Verify Property</h1>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400 mt-2">
                            {property.address}, {property.city}, {property.state} {property.zip}
                        </p>
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                        Submitted: {new Date(property.createdAt).toLocaleDateString()}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Property Info */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Document Viewer */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                        <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100">Verification Documents</h2>
                        {documents.length > 0 ? (
                            <div className="space-y-4">
                                {documents.map((doc, index) => (
                                    <div key={index} className="border dark:border-gray-700 rounded-lg p-4">
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <h3 className="font-medium text-gray-900 dark:text-gray-100">
                                                    Document {index + 1}: {doc.type || "Proof of Ownership"}
                                                </h3>
                                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                                    Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                            <a
                                                href={doc.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-emerald-600 hover:text-emerald-800 text-sm font-medium"
                                            >
                                                View Full Size →
                                            </a>
                                        </div>

                                        {/* Document Preview */}
                                        <div className="mt-2 border dark:border-gray-700 rounded overflow-hidden">
                                            {doc.url.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                                                <img
                                                    src={doc.url}
                                                    alt={`Document ${index + 1}`}
                                                    className="w-full h-48 object-contain bg-gray-50 dark:bg-gray-900"
                                                />
                                            ) : (
                                                <div className="p-8 bg-gray-50 dark:bg-gray-900 text-center">
                                                    <div className="text-gray-400 mb-2">
                                                        <svg className="h-12 w-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                    </div>
                                                    <p className="text-sm text-gray-600 dark:text-gray-300">PDF Document</p>
                                                    <a
                                                        href={doc.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-block mt-2 text-emerald-600 hover:text-emerald-800 text-sm"
                                                    >
                                                        Download PDF
                                                    </a>
                                                </div>
                                            )}
                                        </div>

                                        {/* Document Analysis */}
                                        <div className="mt-4">
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                Document Analysis
                                            </label>
                                            <div className="space-y-2">
                                                <div className="flex items-center">
                                                    <input
                                                        type="checkbox"
                                                        id={`doc-${index}-clear`}
                                                        name={`doc-${index}-clear`}
                                                        className="h-4 w-4 text-emerald-600"
                                                    />
                                                    <label htmlFor={`doc-${index}-clear`} className="ml-2 text-sm text-gray-600 dark:text-gray-300">
                                                        Clear and legible
                                                    </label>
                                                </div>
                                                <div className="flex items-center">
                                                    <input
                                                        type="checkbox"
                                                        id={`doc-${index}-matches`}
                                                        name={`doc-${index}-matches`}
                                                        className="h-4 w-4 text-emerald-600"
                                                    />
                                                    <label htmlFor={`doc-${index}-matches`} className="ml-2 text-sm text-gray-600 dark:text-gray-300">
                                                        Address matches listing
                                                    </label>
                                                </div>
                                                <div className="flex items-center">
                                                    <input
                                                        type="checkbox"
                                                        id={`doc-${index}-name`}
                                                        name={`doc-${index}-name`}
                                                        className="h-4 w-4 text-emerald-600"
                                                    />
                                                    <label htmlFor={`doc-${index}-name`} className="ml-2 text-sm text-gray-600 dark:text-gray-300">
                                                        Name matches owner
                                                    </label>
                                                </div>
                                                <div className="flex items-center">
                                                    <input
                                                        type="checkbox"
                                                        id={`doc-${index}-recent`}
                                                        name={`doc-${index}-recent`}
                                                        className="h-4 w-4 text-emerald-600"
                                                    />
                                                    <label htmlFor={`doc-${index}-recent`} className="ml-2 text-sm text-gray-600 dark:text-gray-300">
                                                        Document is recent (within 3 months)
                                                    </label>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                                <svg className="h-12 w-12 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <p>No documents uploaded for verification</p>
                            </div>
                        )}
                    </div>

                    {/* Property Details */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                        <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100">Property Details</h2>
                        <div className="grid grid-cols-2 gap-4 text-gray-900 dark:text-gray-100">
                            <div>
                                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Rent Amount</label>
                                <p className="font-medium">${property.rentAmount}/month</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Bed/Bath</label>
                                <p className="font-medium">{property.bedrooms} bed, {property.bathrooms} bath</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Square Feet</label>
                                <p className="font-medium">{property.sqFt.toLocaleString()} sq ft</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Garage</label>
                                <p className="font-medium">{property.garage} car{property.garage !== 1 ? 's' : ''}</p>
                            </div>
                        </div>

                        <div className="mt-4">
                            <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Description</label>
                            <p className="mt-1 text-gray-700 dark:text-gray-300">{property.description}</p>
                        </div>
                    </div>
                </div>

                {/* Right Column: Review Panel */}
                <div className="space-y-6">
                    {/* Owner Information */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                        <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100">Owner Information</h2>
                        <div className="space-y-3 text-gray-900 dark:text-gray-100">
                            <div>
                                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Name</label>
                                <p className="font-medium">{property.owner.name}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Email</label>
                                <p className="font-medium">{property.owner.email}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">User Since</label>
                                <p className="font-medium">
                                    {new Date(property.owner.createdAt).toLocaleDateString()}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Verification Checklist */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                        <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100">Verification Checklist</h2>
                        <Form method="post" className="space-y-4">
                            <div className="space-y-2">
                                <label className="font-medium text-gray-700 dark:text-gray-300">Common Issues</label>
                                <div className="space-y-2">
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="issue-address"
                                            name="issues"
                                            value="address_mismatch"
                                            className="h-4 w-4 text-red-600"
                                        />
                                        <label htmlFor="issue-address" className="ml-2 text-sm text-gray-600 dark:text-gray-300">
                                            Address doesn't match documents
                                        </label>
                                    </div>
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="issue-name"
                                            name="issues"
                                            value="name_mismatch"
                                            className="h-4 w-4 text-red-600"
                                        />
                                        <label htmlFor="issue-name" className="ml-2 text-sm text-gray-600 dark:text-gray-300">
                                            Name doesn't match documents
                                        </label>
                                    </div>
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="issue-blurry"
                                            name="issues"
                                            value="document_quality"
                                            className="h-4 w-4 text-red-600"
                                        />
                                        <label htmlFor="issue-blurry" className="ml-2 text-sm text-gray-600 dark:text-gray-300">
                                            Document is blurry/unreadable
                                        </label>
                                    </div>
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="issue-dated"
                                            name="issues"
                                            value="document_dated"
                                            className="h-4 w-4 text-red-600"
                                        />
                                        <label htmlFor="issue-dated" className="ml-2 text-sm text-gray-600 dark:text-gray-300">
                                            Document is outdated
                                        </label>
                                    </div>
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="issue-suspicious"
                                            name="issues"
                                            value="suspicious_activity"
                                            className="h-4 w-4 text-red-600"
                                        />
                                        <label htmlFor="issue-suspicious" className="ml-2 text-sm text-gray-600 dark:text-gray-300">
                                            Suspicious activity detected
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label htmlFor="notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Review Notes
                                </label>
                                <textarea
                                    id="notes"
                                    name="notes"
                                    rows={3}
                                    className="w-full border border-gray-300 dark:border-gray-600 rounded-md p-2 text-sm dark:bg-gray-700 dark:text-white"
                                    placeholder="Add any notes about this verification..."
                                />
                            </div>

                            {/* Action Buttons */}
                            <div className="space-y-2 pt-4 border-t dark:border-gray-700">
                                <button
                                    type="submit"
                                    name="intent"
                                    value="approve"
                                    className="w-full bg-emerald-600 text-white py-2 px-4 rounded-md hover:bg-emerald-700 transition-colors"
                                >
                                    ✅ Approve & Publish
                                </button>

                                <button
                                    type="submit"
                                    name="intent"
                                    value="request_more"
                                    className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
                                >
                                    📄 Request More Documents
                                </button>

                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="submit"
                                        name="intent"
                                        value="flag"
                                        className="bg-yellow-600 text-white py-2 px-4 rounded-md hover:bg-yellow-700 transition-colors"
                                    >
                                        🚩 Flag for Review
                                    </button>
                                    <button
                                        type="submit"
                                        name="intent"
                                        value="reject"
                                        className="bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 transition-colors"
                                    >
                                        ❌ Reject Listing
                                    </button>
                                </div>

                                {/* Script for simple toggling of extra fields */}
                                {/* Note: In Remix/React, we should use state, but user provided script. 
                     We will use React state instead for cleaner implementation. 
                  */}
                            </div>
                        </Form>
                    </div>

                    {/* Previous Verification Logs */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                        <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100">History</h2>
                        <div className="space-y-4">
                            {property.verificationLogs.map((log) => (
                                <div key={log.id} className="text-sm border-l-2 border-gray-300 pl-3">
                                    <p className="font-medium dark:text-gray-200">{log.action}</p>
                                    <p className="text-gray-500 dark:text-gray-400">{log.notes}</p>
                                    <p className="text-xs text-gray-400">{new Date(log.createdAt).toLocaleString()} by {log.admin.name}</p>
                                </div>
                            ))}
                        </div>
                    </div>


                </div>
            </div>

            {/* Client-side logic for showing reasons/requests could be added here with React state 
          For now, we rely on the buttons submitting directly. 
          Ideally, we'd add `onClick` to set visual state manifestions. 
      */}
            <script dangerouslySetInnerHTML={{
                __html: `
          // Basic interactivity if needed for non-React
        `
            }} />
        </div>
    );
}
