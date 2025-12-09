import { useState } from "react";
import { Form, Link, redirect, useNavigate, useNavigation, useLoaderData } from "react-router";
import { getUser } from "~/services/auth.server";
import { prisma } from "~/services/db.server";
import type { Route } from "./+types/new";

export async function loader({ request }: Route.LoaderArgs) {
    const user = await getUser(request);
    if (!user) throw redirect("/login");
    // Ensure only homeowners can access
    // For MVP/Demo, allowing all logged in users to see this flow if they somehow get here, 
    // but ideally strict role check:
    // if (user.role !== "HOMEOWNER") throw redirect("/dashboard");
    return { user };
}

export async function action({ request }: Route.ActionArgs) {
    const user = await getUser(request);
    if (!user) throw redirect("/login");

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

    // Use the image provided by the mock scraper or fallback
    const image = formData.get("image") as string || 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80';
    const images = JSON.stringify([image]);

    // Handle Amenities (multiple checkboxes with same name)
    const amenityValues = formData.getAll("amenities") as string[];
    const amenities = JSON.stringify(amenityValues);

    await prisma.property.create({
        data: {
            ownerId: user.id,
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
            amenities,
            status: "ACTIVE"
        }
    });

    return redirect("/dashboard/property");
}

export default function AddProperty() {
    const { user } = useLoaderData<typeof loader>();
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";

    // Wizard State
    const [step, setStep] = useState<"SEARCH" | "VERIFY" | "REVIEW">("SEARCH");
    const [searchTerm, setSearchTerm] = useState("");
    const [mockLoading, setMockLoading] = useState(false);

    // Scraped Data State
    const [scrapedData, setScrapedData] = useState<any>(null);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchTerm) return;

        setMockLoading(true);
        setStep("VERIFY");

        // Simulate API delay for Zillow scraping
        setTimeout(() => {
            // Deterministic mock data based on input or random
            const mockResult = {
                address: searchTerm, // Use what they typed
                city: "San Francisco",
                state: "CA",
                zip: "94110",
                rentAmount: 3500,
                bedrooms: 3,
                bathrooms: 2,
                sqFt: 1450,
                garage: 1,
                description: "Beautiful Victorian home in the heart of the Mission District. High ceilings, hardwood floors, and a private garden.",
                image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80"
            };

            setScrapedData(mockResult);
            setMockLoading(false);
            setStep("REVIEW");
        }, 2000);
    };

    return (
        <div className="max-w-2xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
            {/* Progress Bar / Steps */}
            <div className="mb-8">
                <nav aria-label="Progress">
                    <ol role="list" className="flex items-center">
                        <li className={`relative pr-8 sm:pr-20 ${step === 'SEARCH' ? 'text-emerald-600' : 'text-emerald-600'}`}>
                            <div className="absolute inset-0 flex items-center" aria-hidden="true">
                                <div className="h-0.5 w-full bg-emerald-600"></div>
                            </div>
                            <span className="relative w-8 h-8 flex items-center justify-center bg-emerald-600 rounded-full hover:bg-emerald-900 transition-colors">
                                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </span>
                            <span className="absolute mt-2 text-xs font-medium uppercase text-emerald-600 -ml-2">Search</span>
                        </li>
                        <li className={`relative pr-8 sm:pr-20 ${step !== 'SEARCH' ? 'text-emerald-600' : 'text-gray-300'}`}>
                            <div className="absolute inset-0 flex items-center" aria-hidden="true">
                                <div className={`h-0.5 w-full ${step !== 'SEARCH' ? 'bg-emerald-600' : 'bg-gray-200'}`}></div>
                            </div>
                            <span className={`relative w-8 h-8 flex items-center justify-center rounded-full ${step !== 'SEARCH' ? 'bg-emerald-600' : 'bg-gray-200'}`}>
                                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </span>
                            <span className="absolute mt-2 text-xs font-medium uppercase -ml-2">Review</span>
                        </li>
                        <li className={`relative ${step === 'REVIEW' && !isSubmitting ? 'text-gray-300' : 'text-gray-300'}`}>
                            <span className={`relative w-8 h-8 flex items-center justify-center rounded-full ${isSubmitting ? 'bg-emerald-600 animate-pulse' : 'bg-gray-200'}`}>
                                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </span>
                            <span className="absolute mt-2 text-xs font-medium uppercase -ml-2">Publish</span>
                        </li>
                    </ol>
                </nav>
            </div>

            <div className="bg-white dark:bg-slate-800 shadow rounded-lg overflow-hidden">
                {step === "SEARCH" && (
                    <div className="p-8">
                        <div className="text-center">
                            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white">Add a Property</h2>
                            <p className="mt-4 text-lg text-gray-500 dark:text-gray-400">
                                Enter the address below and we'll automatically pull property details from public records.
                            </p>
                        </div>
                        <form onSubmit={handleSearch} className="mt-8">
                            <div>
                                <label htmlFor="address-search" className="sr-only">Property Address</label>
                                <div className="relative rounded-md shadow-sm">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                    </div>
                                    <input
                                        type="text"
                                        name="address-search"
                                        id="address-search"
                                        className="focus:ring-emerald-500 focus:border-emerald-500 block w-full pl-10 sm:text-lg border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-md py-4"
                                        placeholder="e.g. 123 Main St, San Francisco, CA"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="mt-6">
                                <button
                                    type="submit"
                                    className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-lg font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors"
                                >
                                    Find Property
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {step === "VERIFY" && (
                    <div className="p-12 flex flex-col items-center justify-center text-center">
                        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-emerald-600 mb-6"></div>
                        <h3 className="text-xl font-medium text-gray-900 dark:text-white">Verifying Address...</h3>
                        <p className="mt-2 text-gray-500 dark:text-gray-400">Querying property databases for {searchTerm}...</p>
                    </div>
                )}

                {step === "REVIEW" && scrapedData && (
                    <PropertyForm scrapedData={scrapedData} setStep={setStep} isSubmitting={isSubmitting} user={user} />
                )}
            </div>
        </div>
    );
}

function PropertyForm({ scrapedData, setStep, isSubmitting, user }: { scrapedData: any, setStep: (s: any) => void, isSubmitting: boolean, user: any }) {
    // Calculator State
    const [piti, setPiti] = useState<number>(0);
    const [calculatedRent, setCalculatedRent] = useState<number>(0);

    const calculateRecommendRent = (pitiVal: number) => {
        // Formula: PITI * 1.28 (No markup for general guidance)
        // Breakdown:
        // Base = PITI
        // Essential Fees = PITI * 0.28 (Capex 10% + Mgmt 5% + Vacancy 5% + Other ~8%)

        const total = pitiVal * 1.28;
        setCalculatedRent(Math.round(total));
    };

    const showCalculator = user.role === "ADMIN" || user.role === "STAFF";

    return (
        <Form method="post" className="p-8 space-y-6 animate-fade-in">
            <div className="border-b border-gray-200 dark:border-slate-700 pb-6 mb-6">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Review Property Details</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">We found these details. Please review and edit if necessary.</p>
            </div>

            {/* Rent Calculator Helper - Only for Staff/Admin */}
            {showCalculator && (
                <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-lg border border-emerald-100 dark:border-emerald-800 mb-6">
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
                                    name="monthlyExpenses" // Bind this to form submission too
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
            )}

            {!showCalculator && (
                <input type="hidden" name="monthlyExpenses" value="0" />
            )}

            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                {/* Address Fields */}
                <div className="sm:col-span-6">
                    <label htmlFor="address" className="block text-sm font-medium text-gray-700 dark:text-slate-300">Street Address</label>
                    <input type="text" name="address" id="address" defaultValue={scrapedData.address} required className="mt-1 block w-full border border-gray-300 dark:border-slate-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm dark:bg-slate-700 dark:text-white" />
                </div>

                <div className="sm:col-span-2">
                    <label htmlFor="city" className="block text-sm font-medium text-gray-700 dark:text-slate-300">City</label>
                    <input type="text" name="city" id="city" defaultValue={scrapedData.city} required className="mt-1 block w-full border border-gray-300 dark:border-slate-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm dark:bg-slate-700 dark:text-white" />
                </div>

                <div className="sm:col-span-2">
                    <label htmlFor="state" className="block text-sm font-medium text-gray-700 dark:text-slate-300">State</label>
                    <input type="text" name="state" id="state" defaultValue={scrapedData.state} required className="mt-1 block w-full border border-gray-300 dark:border-slate-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm dark:bg-slate-700 dark:text-white" />
                </div>

                <div className="sm:col-span-2">
                    <label htmlFor="zip" className="block text-sm font-medium text-gray-700 dark:text-slate-300">ZIP</label>
                    <input type="text" name="zip" id="zip" defaultValue={scrapedData.zip} required className="mt-1 block w-full border border-gray-300 dark:border-slate-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm dark:bg-slate-700 dark:text-white" />
                </div>

                {/* Details */}
                <div className="sm:col-span-2">
                    <label htmlFor="rentAmount" className="block text-sm font-medium text-gray-700 dark:text-slate-300">Rent Estimate ($)</label>
                    <input type="number" name="rentAmount" id="rentAmount" defaultValue={scrapedData.rentAmount} required className="mt-1 block w-full border border-gray-300 dark:border-slate-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm dark:bg-slate-700 dark:text-white" />
                </div>

                <div className="sm:col-span-1">
                    <label htmlFor="bedrooms" className="block text-sm font-medium text-gray-700 dark:text-slate-300">Beds</label>
                    <input type="number" name="bedrooms" id="bedrooms" defaultValue={scrapedData.bedrooms} required className="mt-1 block w-full border border-gray-300 dark:border-slate-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm dark:bg-slate-700 dark:text-white" />
                </div>

                <div className="sm:col-span-1">
                    <label htmlFor="bathrooms" className="block text-sm font-medium text-gray-700 dark:text-slate-300">Baths</label>
                    <input type="number" step="0.5" name="bathrooms" id="bathrooms" defaultValue={scrapedData.bathrooms} required className="mt-1 block w-full border border-gray-300 dark:border-slate-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm dark:bg-slate-700 dark:text-white" />
                </div>

                <div className="sm:col-span-2">
                    <label htmlFor="sqFt" className="block text-sm font-medium text-gray-700 dark:text-slate-300">Sq Ft</label>
                    <input type="number" name="sqFt" id="sqFt" defaultValue={scrapedData.sqFt} required className="mt-1 block w-full border border-gray-300 dark:border-slate-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm dark:bg-slate-700 dark:text-white" />
                </div>

                <div className="sm:col-span-2">
                    <label htmlFor="garage" className="block text-sm font-medium text-gray-700 dark:text-slate-300">Garage Spaces</label>
                    <input type="number" name="garage" id="garage" defaultValue={scrapedData.garage} required className="mt-1 block w-full border border-gray-300 dark:border-slate-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm dark:bg-slate-700 dark:text-white" />
                </div>

                <div className="sm:col-span-6">
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Amenities</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {['WIFI', 'ELECTRIC', 'WATER', 'GAS', 'POOL', 'CHARGING', 'AC', 'HEAT'].map((amenity) => (
                            <div key={amenity} className="flex items-center">
                                <input
                                    id={`amenity-${amenity}`}
                                    name="amenities"
                                    value={amenity}
                                    type="checkbox"
                                    className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                                />
                                <label htmlFor={`amenity-${amenity}`} className="ml-2 text-sm text-gray-700 dark:text-gray-300 capitalize">
                                    {amenity.replace('_', ' ')}
                                </label>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="sm:col-span-6">
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-slate-300">Description</label>
                    <textarea name="description" id="description" rows={3} defaultValue={scrapedData.description} className="mt-1 block w-full border border-gray-300 dark:border-slate-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm dark:bg-slate-700 dark:text-white"></textarea>
                </div>

                {/* Hidden Image Input */}
                <input type="hidden" name="image" value={scrapedData.image} />

                {/* Preview Image */}
                <div className="sm:col-span-6">
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Property Image (Fetched)</label>
                    <img src={scrapedData.image} alt="Property" className="h-48 w-full object-cover rounded-md" />
                </div>
            </div>

            <div className="pt-5 flex justify-end space-x-3">
                <button
                    type="button"
                    onClick={() => setStep("SEARCH")}
                    className="bg-white dark:bg-slate-700 py-2 px-4 border border-gray-300 dark:border-slate-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-white hover:bg-gray-50 dark:hover:bg-slate-600 focus:outline-none"
                >
                    Back
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                    {isSubmitting ? 'Publishing...' : 'Confirm & Publish'}
                </button>
            </div>
        </Form>
    )
}

