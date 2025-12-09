import { Link, Form, useLoaderData, useNavigation, useActionData, redirect } from "react-router";
import { prisma } from "~/services/db.server";
import { getUser, requireUser } from "~/services/auth.server";
import type { Route } from "./+types/crowdfund";

export async function loader({ request }: Route.LoaderArgs) {
    const user = await getUser(request);

    // Calculate total raised
    const contributions = await prisma.crowdFundContribution.aggregate({
        _sum: {
            amount: true
        }
    });

    const currentAmount = contributions._sum.amount || 0;
    const goalAmount = 75000;

    return {
        user,
        currentAmount,
        goalAmount,
        progress: (currentAmount / goalAmount) * 100
    };
}

export async function action({ request }: Route.ActionArgs) {
    const user = await requireUser(request);
    const formData = await request.formData();
    const amountStr = formData.get("amount");

    if (!amountStr || isNaN(Number(amountStr))) {
        return { error: "Please enter a valid amount." };
    }

    const amount = parseFloat(amountStr as string);
    if (amount < 1) {
        return { error: "Minimum contribution is $1." };
    }

    await prisma.crowdFundContribution.create({
        data: {
            amount,
            userId: user.id
        }
    });

    return { success: true };
}

export default function Crowdfund() {
    const { user, currentAmount, goalAmount, progress } = useLoaderData<typeof loader>();
    const actionData = useActionData<typeof action>();
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";

    return (
        <div className="py-24 sm:py-32">
            <div className="mx-auto max-w-7xl px-6 lg:px-8">
                <div className="mx-auto max-w-2xl lg:mx-0">
                    <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-slate-100 sm:text-4xl">Fund the Future of Housing</h2>
                    <p className="mt-6 text-lg leading-8 text-gray-600 dark:text-slate-300">
                        Help us purchase homes to provide rent stabilization. Your contribution grants you entry into our Free Rent Housing Sweepstakes.
                    </p>
                </div>

                <div className="mt-12 bg-gray-50 dark:bg-gray-800 rounded-lg p-8 shadow-sm">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">Current Progress</h3>
                    <div className="mt-4 relative pt-1">
                        <div className="overflow-hidden h-4 mb-4 text-xs flex rounded bg-emerald-200 dark:bg-emerald-900">
                            <div style={{ width: `${Math.min(progress, 100)}%` }} className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-emerald-500"></div>
                        </div>
                        <div className="flex justify-between text-sm font-medium text-gray-900 dark:text-gray-200">

                            <span>${currentAmount.toLocaleString()} raised</span>
                            <span>${goalAmount.toLocaleString()} goal</span>
                        </div>
                    </div>
                </div>

                <div className="mx-auto mt-10 max-w-2xl lg:mx-0 lg:max-w-none">
                    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-sm ring-1 ring-gray-900/5 dark:ring-white/10">
                        <div className="flex flex-col gap-y-4">
                            <div className="flex justify-between items-center text-sm leading-6">
                                <span className="text-gray-500 dark:text-slate-400">Progress</span>
                                <span className="font-semibold text-gray-900 dark:text-slate-100">{Math.round(progress)}%</span>
                            </div>
                            <div className="flex justify-between items-center text-sm leading-6">
                                <span className="text-gray-500 dark:text-slate-400">Raised of ${goalAmount.toLocaleString()}</span>
                                <span className="font-semibold text-emerald-600 dark:text-emerald-500">${currentAmount.toLocaleString()}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-2">
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">How it Works</h3>
                        <ul className="mt-4 space-y-4 text-gray-500 dark:text-gray-400 list-disc pl-5">
                            <li>Contribute a minimum of $100 to enter the sweepstakes.</li>
                            <li>One drawing entry for every $100 contributed (up to 40 entries).</li>
                            <li>Goal: Raise $75,000 to purchase a home.</li>
                            <li>Winner receives 4-12 months of free rent!</li>
                        </ul>
                        <p className="mt-4 text-sm text-gray-400 dark:text-gray-500 italic">
                            *The "Free Housing Sweepstakes" Mechanic is currently unavailable in Florida due to local regulations.
                        </p>
                    </div>

                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-6 flex flex-col justify-center items-center bg-gray-50 dark:bg-gray-800">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Make a Contribution</h3>

                        {!user ? (
                            <div className="mt-6 text-center">
                                <p className="text-gray-600 dark:text-gray-400 mb-4">You must be logged in to contribute.</p>

                                <Link to="/auth/login" className="inline-block bg-emerald-600 text-white px-4 py-2 rounded hover:bg-emerald-700">
                                    Log In
                                </Link>
                            </div>
                        ) : (
                            <Form method="post" className="mt-6 w-full max-w-xs">
                                <label htmlFor="amount" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Amount ($)</label>
                                <div className="mt-1 relative rounded-md shadow-sm">
                                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                        <span className="text-gray-500 dark:text-gray-400 sm:text-sm">$</span>
                                    </div>
                                    <input
                                        type="number"
                                        name="amount"
                                        id="amount"
                                        min="1"
                                        step="0.01"
                                        className="block w-full rounded-md border-gray-300 dark:border-gray-600 pl-7 pr-12 focus:border-emerald-500 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white sm:text-sm py-2 border"
                                        placeholder="100.00"
                                        required
                                    />

                                </div>
                                {actionData?.error && (
                                    <p className="mt-2 text-sm text-red-600">{actionData.error}</p>
                                )}
                                {actionData?.success && (
                                    <p className="mt-2 text-sm text-green-600">Thank you for your contribution!</p>
                                )}
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="mt-4 w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50"
                                >
                                    {isSubmitting ? "Processing..." : "Donate Now"}
                                </button>
                                <p className="mt-2 text-xs text-center text-gray-500 dark:text-gray-400">Secure payment processing</p>

                            </Form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
