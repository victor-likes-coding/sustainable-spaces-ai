import { Link, useLoaderData, Form, redirect } from "react-router";
import { prisma } from "~/services/db.server";
import { getUser } from "~/services/auth.server";
import type { Route } from "./+types/detail";

export async function loader({ request, params }: Route.LoaderArgs) {
    const user = await getUser(request);
    const property = await prisma.property.findUnique({
        where: { id: params.id },
        include: { owner: true }
    });

    if (!property) {
        throw new Response("Not Found", { status: 404 });
    }

    return { property, user };
}

export async function action({ request, params }: Route.ActionArgs) {
    const user = await getUser(request);
    if (!user) throw redirect("/login");

    const property = await prisma.property.findUnique({ where: { id: params.id } });
    if (!property) throw new Response("Not Found", { status: 404 });

    if (property.ownerId !== user.id) {
        throw new Response("Unauthorized", { status: 401 });
    }

    await prisma.property.update({
        where: { id: params.id },
        data: { status: "INACTIVE" } // Soft delete or actual delete
    });
    // actually let's just delete for MVP to keep it clean, or update status? 
    // Requirement says "Removes property / mark as inactive".
    // Let's do delete for now to unclutter.
    await prisma.property.delete({ where: { id: params.id } });

    return redirect("/property");
}

export default function PropertyDetail() {
    const { property, user } = useLoaderData<typeof loader>();
    const isOwner = user?.id === property.ownerId;
    const images = property.images ? JSON.parse(property.images) : [];

    return (
        <div className="bg-white dark:bg-slate-800 shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
                <div>
                    <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-slate-100">Property Details</h3>
                    <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-slate-400">{property.address}</p>
                </div>

                {isOwner && (
                    <div className="flex space-x-2">
                        <Link to={`/property/${property.id}/edit`} className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none">
                            Edit
                        </Link>
                        <Form method="post" onSubmit={(e) => !confirm("Are you sure?") && e.preventDefault()}>
                            <button type="submit" className="inline-flex items-center px-3 py-2 border border-transparent shadow-sm text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none">
                                Delete
                            </button>
                        </Form>
                    </div>
                )}
            </div>
            <div className="border-t border-gray-200 dark:border-slate-700">
                <dl>
                    {images.length > 0 && (
                        <div className="bg-gray-50 dark:bg-slate-900 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                            <dt className="text-sm font-medium text-gray-500 dark:text-slate-400">Images</dt>
                            <dd className="mt-1 text-sm text-gray-900 dark:text-slate-100 sm:mt-0 sm:col-span-2">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">

                                    {images.map((img: string, idx: number) => (
                                        <img key={idx} src={img} alt={`Property ${idx}`} className="h-48 w-full object-cover rounded" />
                                    ))}
                                </div>
                            </dd>
                        </div>
                    )}
                    <div className="bg-white dark:bg-slate-800 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                        <dt className="text-sm font-medium text-gray-500 dark:text-slate-400">Owner</dt>
                        <dd className="mt-1 text-sm text-gray-900 dark:text-slate-100 sm:mt-0 sm:col-span-2">{property.owner.name || property.owner.email}</dd>
                    </div>
                    <div className="bg-gray-50 dark:bg-slate-900 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                        <dt className="text-sm font-medium text-gray-500 dark:text-slate-400">Monthly Rent</dt>
                        <dd className="mt-1 text-sm text-gray-900 dark:text-slate-100 sm:mt-0 sm:col-span-2">${property.rentAmount}</dd>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-900 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                        <dt className="text-sm font-medium text-gray-500 dark:text-slate-400">Location</dt>
                        <dd className="mt-1 text-sm text-gray-900 dark:text-slate-100 sm:mt-0 sm:col-span-2">{property.city}, {property.state} {property.zip}</dd>
                    </div>


                    <div className="bg-white dark:bg-slate-800 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                        <dt className="text-sm font-medium text-gray-500 dark:text-slate-400">Description</dt>
                        <dd className="mt-1 text-sm text-gray-900 dark:text-slate-100 sm:mt-0 sm:col-span-2 whitespace-pre-wrap">{property.description}</dd>
                    </div>
                </dl>
            </div>
        </div>
    );
}
