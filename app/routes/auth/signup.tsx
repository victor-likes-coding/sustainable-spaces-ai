import { redirect, Form, useActionData, useNavigation, Link } from "react-router";
import type { Route } from "./+types/signup";
import { register, createUserSession } from "~/services/auth.server";

export async function action({ request }: Route.ActionArgs) {
    const formData = await request.formData();
    const email = formData.get("email");
    const password = formData.get("password");
    const name = formData.get("name");
    const role = formData.get("role");

    if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        typeof name !== "string"
    ) {
        return { error: "Form not submitted correctly." };
    }

    const result = await register({ email, password, name, role });
    if (result.error) {
        return { error: result.error };
    }

    if (!result.user) {
        return { error: "Signup failed - no user returned." };
    }

    return createUserSession(result.user.id, "/");
}

export default function SignUp() {
    const actionData = useActionData<typeof action>();
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-dark-bg p-4">

            <div className="w-full max-w-md space-y-8 rounded-lg bg-white dark:bg-slate-800 p-6 shadow-md">
                <div>
                    <h2 className="text-center text-3xl font-extrabold text-gray-900 dark:text-slate-100">
                        Create an account
                    </h2>
                    <p className="mt-2 text-center text-sm text-gray-600 dark:text-slate-400">
                        Or <Link to="/login" className="font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400">sign in onto your existing account</Link>
                    </p>

                </div>
                <Form method="post" className="mt-8 space-y-6">
                    <div className="-space-y-px rounded-md shadow-sm">
                        <div className="mb-4">
                            <label htmlFor="name" className="sr-only">Full Name</label>
                            <input
                                id="name"
                                name="name"
                                type="text"
                                required
                                className="relative block w-full rounded-md border-0 py-1.5 text-gray-900 dark:text-white ring-1 ring-inset ring-gray-300 dark:ring-gray-600 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:z-10 focus:ring-2 focus:ring-inset focus:ring-emerald-600 dark:bg-gray-700 sm:text-sm sm:leading-6 px-3"
                                placeholder="Full Name"
                            />

                        </div>
                        <div className="mb-4">
                            <label htmlFor="email-address" className="sr-only">Email address</label>
                            <input
                                id="email-address"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                className="relative block w-full rounded-md border-0 py-1.5 text-gray-900 dark:text-white ring-1 ring-inset ring-gray-300 dark:ring-gray-600 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:z-10 focus:ring-2 focus:ring-inset focus:ring-emerald-600 dark:bg-gray-700 sm:text-sm sm:leading-6 px-3"
                                placeholder="Email address"
                            />

                        </div>
                        <div className="mb-4">
                            <label htmlFor="password" className="sr-only">Password</label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                required
                                className="relative block w-full rounded-md border-0 py-1.5 text-gray-900 dark:text-white ring-1 ring-inset ring-gray-300 dark:ring-gray-600 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:z-10 focus:ring-2 focus:ring-inset focus:ring-emerald-600 dark:bg-gray-700 sm:text-sm sm:leading-6 px-3"
                                placeholder="Password"
                            />

                        </div>
                        <div className="mb-4">
                            <label htmlFor="role" className="block text-sm font-medium leading-6 text-gray-900 dark:text-slate-300">I am a...</label>
                            <select id="role" name="role" className="mt-2 block w-full rounded-md border-0 py-1.5 pl-3 pr-10 text-gray-900 dark:text-slate-100 dark:bg-slate-700 ring-1 ring-inset ring-gray-300 dark:ring-gray-600 focus:ring-2 focus:ring-emerald-600 sm:text-sm sm:leading-6">

                                <option value="RENTER">Renter</option>
                                <option value="HOMEOWNER">Homeowner</option>
                            </select>
                        </div>
                    </div>

                    {actionData?.error ? (
                        <div className="text-red-500 text-sm text-center">{actionData.error}</div>
                    ) : null}

                    <div>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="group relative flex w-full justify-center rounded-md bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-50"
                        >
                            {isSubmitting ? "Signing up..." : "Sign up"}
                        </button>
                    </div>
                </Form>
            </div>
        </div>
    );
}
