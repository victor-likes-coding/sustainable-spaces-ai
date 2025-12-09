import { redirect, Form, useLoaderData, useNavigation, useActionData, Link } from "react-router";
import { useState } from "react";
import { prisma } from "~/services/db.server";
import { requireUser } from "~/services/auth.server";
import type { Route } from "./+types/edit";

export async function loader({ request, params }: Route.LoaderArgs) {
    const user = await requireUser(request);

    const property = await prisma.property.findUnique({
        where: { id: params.id }
    });

    if (!property) {
        throw new Response("Not Found", { status: 404 });
    }

    if (property.ownerId !== user.id) {
        throw new Response("Unauthorized", { status: 401 });
    }

    return { property, user };
}

export async function action({ request, params }: Route.ActionArgs) {
    const user = await requireUser(request);

    const property = await prisma.property.findUnique({ where: { id: params.id } });
    if (!property) throw new Response("Not Found", { status: 404 });
    if (property.ownerId !== user.id) throw new Response("Unauthorized", { status: 401 });

    const formData = await request.formData();
    const address = formData.get("address") as string;
    const city = formData.get("city") as string;
    const state = formData.get("state") as string;
    const zip = formData.get("zip") as string;
    const rentAmount = parseFloat(formData.get("rentAmount") as string);
    const monthlyExpenses = parseFloat(formData.get("monthlyExpenses") as string) || 0;
    const bedrooms = parseInt(formData.get("bedrooms") as string);
    const bathrooms = parseFloat(formData.get("bathrooms") as string);
    const sqFt = parseInt(formData.get("sqFt") as string);
    const garage = parseInt(formData.get("garage") as string);
    const description = formData.get("description") as string;
    const imageUrl = formData.get("imageUrl") as string; // Single URL for MVP

    const availableFromStr = formData.get("availableFrom") as string;
    const availableFrom = availableFromStr ? new Date(availableFromStr) : null;

    // Handle Amenities
    const amenityValues = formData.getAll("amenities") as string[];
    const amenities = JSON.stringify(amenityValues);

    if (!address || !city || !state || !zip || !rentAmount) {
        return { error: "Missing required fields" };
    }

    // Validation: 2 weeks minimum if currently renting
    if (property.status === 'RENTING' && availableFrom) {
        const twoWeeksFromNow = new Date();
        twoWeeksFromNow.setDate(twoWeeksFromNow.getDate() + 14);
        // Normalize comparison (ignore time) if needed, but simple comparison is okay
        if (availableFrom < twoWeeksFromNow) {
            return { error: "For currently rented properties, availability date must be at least 2 weeks from today." };
        }
    }

    const images = imageUrl ? JSON.stringify([imageUrl]) : property.images;

    await prisma.property.update({
        where: { id: params.id },
        data: {
            address,
            city,
            state,
            zip,
            rentAmount,
            monthlyExpenses,
            bedrooms,
            bathrooms,
            sqFt,
            garage,
            description,
            images,
            availableFrom,
            amenities,
        }
    });

    return redirect(`/dashboard/property/${params.id}`);
}

export default function EditProperty() {
    const { property, user } = useLoaderData<typeof loader>();
    const actionData = useActionData<{ error?: string }>();
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";

    const imageUrl = property.images ? JSON.parse(property.images)[0] : "";
    const isRenting = property.status === 'RENTING';

    return (
        <div className="max-w-3xl mx-auto bg-white dark:bg-slate-800 shadow sm:rounded-lg animate-fade-in">
            <div className="px-4 py-5 sm:p-6">
                <h3 className="text-xl font-bold leading-6 text-gray-900 dark:text-slate-100">Edit Property</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Update your listing details below.</p>

                {/* Calculator Helper - Only for Admin */}
                <RentCalculator defaultPiti={property.monthlyExpenses || 0} user={user} />


                {isRenting && (
                    <div className="mt-4 bg-yellow-50 dark:bg-yellow-900/30 border-l-4 border-yellow-400 p-4">
                        <div className="flex">
                            <div className="flex-shrink-0">
                                <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="ml-3">
                                <p className="text-sm text-yellow-700 dark:text-yellow-200">
                                    <span className="font-bold">Warning:</span> Tenants currently occupy this property.
                                    Significant edits (like Rent Amount) may affect active contracts or lease terms.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                <Form method="post" className="mt-6 space-y-6">
                    <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                        {/* Address Section */}
                        <div className="sm:col-span-6 border-b border-gray-200 dark:border-slate-700 pb-4 mb-2">
                            <h4 className="text-md font-medium text-gray-900 dark:text-white mb-4">Location</h4>
                            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                                <div className="sm:col-span-6">
                                    <label htmlFor="address" className="block text-sm font-medium text-gray-700 dark:text-slate-300">Street address</label>
                                    <div className="mt-1">
                                        <input type="text" name="address" id="address" defaultValue={property.address} required className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-slate-600 rounded-md py-2 px-3 border dark:bg-slate-700 dark:text-white" />
                                    </div>
                                </div>
                                <div className="sm:col-span-2">
                                    <label htmlFor="city" className="block text-sm font-medium text-gray-700 dark:text-gray-300">City</label>
                                    <input type="text" name="city" id="city" defaultValue={property.city} required className="mt-1 shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-slate-600 rounded-md py-2 px-3 border dark:bg-slate-700 dark:text-white" />
                                </div>
                                <div className="sm:col-span-2">
                                    <label htmlFor="state" className="block text-sm font-medium text-gray-700 dark:text-gray-300">State</label>
                                    <input type="text" name="state" id="state" defaultValue={property.state} required className="mt-1 shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-slate-600 rounded-md py-2 px-3 border dark:bg-slate-700 dark:text-white" />
                                </div>
                                <div className="sm:col-span-2">
                                    <label htmlFor="zip" className="block text-sm font-medium text-gray-700 dark:text-gray-300">ZIP</label>
                                    <input type="text" name="zip" id="zip" defaultValue={property.zip} required className="mt-1 shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-slate-600 rounded-md py-2 px-3 border dark:bg-slate-700 dark:text-white" />
                                </div>
                            </div>
                        </div>

                        {/* Details Section */}
                        <div className="sm:col-span-6 border-b border-gray-200 dark:border-slate-700 pb-4 mb-2">
                            <h4 className="text-md font-medium text-gray-900 dark:text-white mb-4">Property Details</h4>
                            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                                <div className="sm:col-span-2">
                                    <label htmlFor="rentAmount" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Monthly Rent ($)</label>
                                    <input type="number" name="rentAmount" id="rentAmount" min="0" step="1" defaultValue={property.rentAmount} required className="mt-1 shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-slate-600 rounded-md py-2 px-3 border dark:bg-slate-700 dark:text-white" />
                                </div>
                                <div className="sm:col-span-1">
                                    <label htmlFor="bedrooms" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Bedrooms</label>
                                    {/* @ts-ignore */}
                                    <input type="number" name="bedrooms" id="bedrooms" min="0" defaultValue={property.bedrooms} required className="mt-1 shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-slate-600 rounded-md py-2 px-3 border dark:bg-slate-700 dark:text-white" />
                                </div>
                                <div className="sm:col-span-1">
                                    <label htmlFor="bathrooms" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Bathrooms</label>
                                    {/* @ts-ignore */}
                                    <input type="number" name="bathrooms" id="bathrooms" min="0" step="0.5" defaultValue={property.bathrooms} required className="mt-1 shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-slate-600 rounded-md py-2 px-3 border dark:bg-slate-700 dark:text-white" />
                                </div>
                                <div className="sm:col-span-1">
                                    <label htmlFor="sqFt" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Sq Ft</label>
                                    {/* @ts-ignore */}
                                    <input type="number" name="sqFt" id="sqFt" min="0" defaultValue={property.sqFt} required className="mt-1 shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-slate-600 rounded-md py-2 px-3 border dark:bg-slate-700 dark:text-white" />
                                </div>
                                <div className="sm:col-span-1">
                                    <label htmlFor="garage" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Garage</label>
                                    {/* @ts-ignore */}
                                    <input type="number" name="garage" id="garage" min="0" defaultValue={property.garage} required className="mt-1 shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-slate-600 rounded-md py-2 px-3 border dark:bg-slate-700 dark:text-white" />
                                </div>
                                <div className="sm:col-span-2">
                                    <label htmlFor="availableFrom" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Available Date</label>
                                    {/* @ts-ignore */}
                                    <input
                                        type="date"
                                        name="availableFrom"
                                        id="availableFrom"
                                        // @ts-ignore
                                        defaultValue={property.availableFrom ? new Date(property.availableFrom).toISOString().split('T')[0] : (isRenting ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] : '')}
                                        className="mt-1 shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-slate-600 rounded-md py-2 px-3 border dark:bg-slate-700 dark:text-white"
                                    />
                                    {isRenting && <p className="mt-1 text-xs text-gray-500">Default: 30 days from now. Min: 2 weeks.</p>}
                                </div>
                            </div>
                        </div>

                        {/* Amenities */}
                        <div className="sm:col-span-6 border-b border-gray-200 dark:border-slate-700 pb-4 mb-2">
                            <h4 className="text-md font-medium text-gray-900 dark:text-white mb-4">Amenities</h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {['WIFI', 'ELECTRIC', 'WATER', 'GAS', 'POOL', 'CHARGING', 'AC', 'HEAT'].map((amenity) => (
                                    <div key={amenity} className="flex items-center">
                                        <input
                                            id={`amenity-${amenity}`}
                                            name="amenities"
                                            value={amenity}
                                            type="checkbox"
                                            // @ts-ignore
                                            defaultChecked={property.amenities ? JSON.parse(property.amenities).includes(amenity) : false}
                                            className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                                        />
                                        <label htmlFor={`amenity-${amenity}`} className="ml-2 text-sm text-gray-700 dark:text-gray-300 capitalize">
                                            {amenity.replace('_', ' ')}
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Media & Misc */}
                        <div className="sm:col-span-6">
                            <label htmlFor="imageUrl" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Primary Image URL</label>
                            <div className="mt-1">
                                <input type="url" name="imageUrl" id="imageUrl" defaultValue={imageUrl} placeholder="https://example.com/house.jpg" className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-slate-600 rounded-md py-2 px-3 border dark:bg-slate-700 dark:text-white" />
                            </div>
                        </div>

                        <div className="sm:col-span-6">
                            <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                            <div className="mt-1">
                                <textarea id="description" name="description" rows={4} defaultValue={property.description || ""} className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border border-gray-300 dark:border-slate-600 rounded-md p-3 dark:bg-slate-700 dark:text-white" />
                            </div>
                        </div>
                    </div>

                    {actionData?.error && (
                        <div className="text-red-500 text-sm">{actionData.error}</div>
                    )}

                    <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-slate-700">
                        <Link to={`/dashboard/property/${property.id}`} className="bg-white dark:bg-slate-700 py-2 px-4 border border-gray-300 dark:border-slate-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-white hover:bg-gray-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500">
                            Cancel
                        </Link>
                        <button type="submit" disabled={isSubmitting} className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50">
                            {isSubmitting ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </Form>
            </div>
        </div>
    );
}

function RentCalculator({ defaultPiti, user }: { defaultPiti: number, user: any }) {
    const [piti, setPiti] = useState(defaultPiti);
    const [calculatedRent, setCalculatedRent] = useState(0);

    // Check perm
    const showCalculator = user.role === "ADMIN" || user.role === "STAFF";

    // Initial calculation on mount
    useState(() => {
        calculateRecommendRent(defaultPiti);
    });

    function calculateRecommendRent(val: number) {
        // Formula: PITI * 1.28 (No markup)
        const total = val * 1.28;
        setCalculatedRent(Math.round(total));
    }

    if (!showCalculator) return <input type="hidden" name="monthlyExpenses" value={piti || 0} />;

    return (
        <div className="mt-6 bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-lg border border-emerald-100 dark:border-emerald-800">
            <h4 className="flex items-center text-sm font-semibold text-emerald-800 dark:text-emerald-300 mb-2">
                <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                Sustainable Rent Calculator
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                    <label htmlFor="piti-calc" className="block text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        Monthly Expenses (PITI)
                    </label>
                    <div className="mt-1 relative rounded-md shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <span className="text-gray-500 sm:text-xs">$</span>
                        </div>
                        <input
                            type="number"
                            id="piti-calc"
                            name="monthlyExpenses"
                            className="focus:ring-emerald-500 focus:border-emerald-500 block w-full pl-6 sm:text-sm border-gray-300 rounded-md py-1.5 dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                            placeholder="0.00"
                            value={piti || ''}
                            onChange={(e) => {
                                const val = parseFloat(e.target.value) || 0;
                                setPiti(val);
                                calculateRecommendRent(val);
                            }}
                        />
                    </div>
                </div>
                <div>
                    <div className="text-xs text-emerald-700 dark:text-emerald-400 mb-1">Recommended Rent:</div>
                    <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                        ${calculatedRent.toLocaleString()} <span className="text-xs font-normal">/mo</span>
                    </div>
                </div>
            </div>
            <p className="text-xs text-emerald-600/80 dark:text-emerald-400/70 mt-2">
                Includes buffers for CapEx (10%), Management (5%), Vacancy (5%).
            </p>
        </div>
    );
}