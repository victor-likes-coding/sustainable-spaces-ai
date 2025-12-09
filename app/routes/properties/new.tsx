import { redirect, Form, useNavigation, useActionData } from "react-router";
import { prisma } from "~/services/db.server";
import { requireUser } from "~/services/auth.server";
import type { Route } from "./+types/new";


// Action to handle property creation
export async function action({ request }: Route.ActionArgs) {
    const user = await requireUser(request);

    if (user.role !== "HOMEOWNER") {
        throw new Response("Unauthorized", { status: 401 });
    }

    const formData = await request.formData();
    const address = formData.get("address");
    const city = formData.get("city");
    const state = formData.get("state");
    const zip = formData.get("zip");
    const rentAmount = formData.get("rentAmount");
    const description = formData.get("description");
    const imageUrl = formData.get("imageUrl"); // Single URL for MVP

    // Basic validation
    if (!address || !city || !state || !zip || !rentAmount) {
        return { error: "Missing required fields" };
    }

    const images = imageUrl ? JSON.stringify([imageUrl]) : null;

    const property = await prisma.property.create({
        data: {
            address: address as string,
            city: city as string,
            state: state as string,
            zip: zip as string,
            rentAmount: parseFloat(rentAmount as string),
            description: description as string,
            images,
            ownerId: user.id
        }
    });

    return redirect(`/property/${property.id}`);
}

export async function loader({ request }: Route.LoaderArgs) {
    const user = await requireUser(request);
    if (user.role !== "HOMEOWNER") {
        throw redirect("/property");
    }
    return {};
}

export default function NewProperty() {
    const navigation = useNavigation();
    const actionData = useActionData<{ error?: string }>();
    const isSubmitting = navigation.state === "submitting";

    return (
        <div className="max-w-2xl mx-auto bg-white dark:bg-slate-800 shadow sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6">
                <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-slate-100">List a New Property</h3>
                <div className="mt-2 max-w-xl text-sm text-gray-500 dark:text-slate-400">
                    <p>List your property for rent.</p>
                </div>

                <Form method="post" className="mt-5 space-y-6">
                    <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                        <div className="sm:col-span-6">
                            <label htmlFor="address" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Street address</label>
                            <div className="mt-1">
                                <input type="text" name="address" id="address" autoComplete="street-address" required className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-gray-600 rounded-md py-2 px-3 border dark:bg-gray-700 dark:text-white" />
                            </div>
                        </div>


                        <div className="sm:col-span-2">
                            <label htmlFor="city" className="block text-sm font-medium text-gray-700 dark:text-gray-300">City</label>
                            <div className="mt-1">
                                <input type="text" name="city" id="city" autoComplete="address-level2" required className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-gray-600 rounded-md py-2 px-3 border dark:bg-gray-700 dark:text-white" />
                            </div>
                        </div>


                        <div className="sm:col-span-2">
                            <label htmlFor="state" className="block text-sm font-medium text-gray-700 dark:text-gray-300">State / Province</label>
                            <div className="mt-1">
                                <input type="text" name="state" id="state" autoComplete="address-level1" required className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-gray-600 rounded-md py-2 px-3 border dark:bg-gray-700 dark:text-white" />
                            </div>
                        </div>


                        <div className="sm:col-span-2">
                            <label htmlFor="zip" className="block text-sm font-medium text-gray-700 dark:text-gray-300">ZIP / Postal code</label>
                            <div className="mt-1">
                                <input type="text" name="zip" id="zip" autoComplete="postal-code" required className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-gray-600 rounded-md py-2 px-3 border dark:bg-gray-700 dark:text-white" />
                            </div>
                        </div>


                        <div className="sm:col-span-6">
                            <label htmlFor="rentAmount" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Monthly Rent ($)</label>
                            <div className="mt-1">
                                <input type="number" name="rentAmount" id="rentAmount" min="0" step="0.01" required className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-gray-600 rounded-md py-2 px-3 border dark:bg-gray-700 dark:text-white" />
                            </div>
                        </div>


                        <div className="sm:col-span-6">
                            <label htmlFor="imageUrl" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Image URL</label>
                            <div className="mt-1">
                                <input type="url" name="imageUrl" id="imageUrl" placeholder="https://example.com/house.jpg" className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-gray-600 rounded-md py-2 px-3 border dark:bg-gray-700 dark:text-white" />
                            </div>
                        </div>


                        <div className="sm:col-span-6">
                            <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                            <div className="mt-1">
                                <textarea id="description" name="description" rows={3} className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border border-gray-300 dark:border-gray-600 rounded-md p-3 dark:bg-gray-700 dark:text-white" defaultValue={""} />
                            </div>
                        </div>

                    </div>

                    {actionData?.error && (
                        <div className="text-red-500 text-sm">{actionData.error}</div>
                    )}

                    <div className="flex justify-end">
                        <button type="submit" disabled={isSubmitting} className="ml-3 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50">
                            {isSubmitting ? "Creating..." : "Create Property"}
                        </button>
                    </div>
                </Form>
            </div>
        </div>
    );
}
