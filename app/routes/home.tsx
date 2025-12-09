import { Link, redirect } from "react-router";
import { getUser } from "~/services/auth.server";
import type { Route } from "./+types/home";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getUser(request);
  if (user) {
    return redirect("/dashboard");
  }
  return null;
}

export default function Home() {
  return (
    <div className="bg-white dark:bg-dark-bg">
      {/* Hero section */}

      <div className="relative isolate px-6 pt-14 lg:px-8">
        <div className="mx-auto max-w-2xl py-32 sm:py-48 lg:py-56">
          <div className="text-center">
            <h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-6xl">
              Housing for the People, <span className="text-emerald-600 dark:text-emerald-500">By the People</span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-gray-600 dark:text-gray-300">
              Rent stabilization through crowdfunding. Earn free rent, support your community, and find your sustainable space.
            </p>

            <div className="mt-10 flex items-center justify-center gap-x-6">
              <Link
                to="/sign-up"
                className="rounded-md bg-emerald-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                Get Started
              </Link>
              <Link to="/about" className="text-sm font-semibold leading-6 text-gray-900 dark:text-gray-100">
                Learn more <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
