import { Link, redirect } from "react-router";
import { useState } from "react";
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
    <>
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

      {/* Pricing / Tiers Section */}
      <PricingSection />
    </>
  );
}

function PricingSection() {
  const [hoveredTier, setHoveredTier] = useState<"free" | "plus" | "premium" | null>(null);
  const activeTier = hoveredTier || "plus";

  return (
    <div className="py-24 sm:py-32 bg-gray-50 dark:bg-slate-900/50">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
            Choose the right plan for you
          </h2>
          <p className="mt-6 text-lg leading-8 text-gray-600 dark:text-gray-300">
            Whether you're finding your first home or managing a portfolio, we have a tier that fits.
          </p>
        </div>
        <div className="mx-auto mt-16 grid max-w-lg grid-cols-1 gap-y-6 sm:mt-20 sm:gap-y-0 lg:max-w-4xl lg:grid-cols-3">
          {/* Free Tier */}
          <div
            className={`rounded-2xl p-8 xl:p-10 lg:rounded-r-none lg:rounded-l-2xl transition-all duration-300 ease-in-out ${activeTier === "free"
              ? "lg:scale-110 lg:z-10 shadow-xl border-emerald-500 border-2 bg-white dark:bg-slate-800"
              : "ring-1 ring-gray-200 dark:ring-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700/50"
              }`}
            onMouseEnter={() => setHoveredTier("free")}
            onMouseLeave={() => setHoveredTier(null)}
          >
            <h3 className="text-lg font-semibold leading-8 text-gray-900 dark:text-white">Free</h3>
            <p className="mt-4 text-sm leading-6 text-gray-600 dark:text-gray-400">Essential tools for renters and single-home owners.</p>
            <div className="mt-6 flex items-baseline gap-x-1">
              <span className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white">$0</span>
              <span className="text-sm font-semibold leading-6 text-gray-600 dark:text-gray-400">/month</span>
            </div>
            <ul role="list" className="mt-8 space-y-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
              <li className="flex gap-x-3">
                <span className="text-emerald-600">✓</span> Listing Search
              </li>
              <li className="flex gap-x-3">
                <span className="text-emerald-600">✓</span> Basic Listing (1 Property)
              </li>
              <li className="flex gap-x-3">
                <span className="text-emerald-600">✓</span> 5% Transaction Fee
              </li>
            </ul>
            <Link to="/sign-up" className="mt-8 block rounded-md py-2 px-3 text-center text-sm font-semibold leading-6 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-slate-700 dark:text-emerald-400 dark:hover:bg-slate-600 ring-1 ring-inset ring-emerald-200 dark:ring-emerald-900">
              Sign up for free
            </Link>
          </div>

          {/* Plus Tier (Formerly Premium) */}
          <div
            className={`rounded-2xl p-8 xl:p-10 lg:rounded-none transition-all duration-300 ease-in-out ${activeTier === "plus"
              ? "lg:scale-110 lg:z-10 shadow-xl border-emerald-500 border-2 bg-white dark:bg-slate-800"
              : "ring-1 ring-gray-200 dark:ring-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700/50"
              }`}
            onMouseEnter={() => setHoveredTier("plus")}
            onMouseLeave={() => setHoveredTier(null)}
          >
            <div className="flex items-center justify-between gap-x-4">
              <h3 className="text-lg font-semibold leading-8 text-emerald-600 dark:text-emerald-400">Plus</h3>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold leading-5 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">Most Popular</span>
            </div>
            <p className="mt-4 text-sm leading-6 text-gray-600 dark:text-gray-400">For growing portfolios and active landlords.</p>
            <div className="mt-6 flex items-baseline gap-x-1">
              <span className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white">$49</span>
              <span className="text-sm font-semibold leading-6 text-gray-600 dark:text-gray-400">/month</span>
            </div>
            <ul role="list" className="mt-8 space-y-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
              <li className="flex gap-x-3">
                <span className="text-emerald-600">✓</span> Up to 5 Property Listings
              </li>
              <li className="flex gap-x-3">
                <span className="text-emerald-600">✓</span> <strong>4% Transaction Fee</strong>
              </li>
              <li className="flex gap-x-3">
                <span className="text-emerald-600">✓</span> Advanced Analytics
              </li>
              <li className="flex gap-x-3">
                <span className="text-emerald-600">✓</span> Priority Support
              </li>
            </ul>
            <Link to="/sign-up?plan=plus" className="mt-8 block rounded-md bg-emerald-600 px-3.5 py-2.5 text-center text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600">
              Get started
            </Link>
          </div>

          {/* Premium Tier (Formerly Enterprise) */}
          <div
            className={`rounded-2xl p-8 xl:p-10 lg:rounded-l-none lg:rounded-r-2xl transition-all duration-300 ease-in-out ${activeTier === "premium"
              ? "lg:scale-110 lg:z-10 shadow-xl border-emerald-500 border-2 bg-white dark:bg-slate-800"
              : "ring-1 ring-gray-200 dark:ring-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700/50"
              }`}
            onMouseEnter={() => setHoveredTier("premium")}
            onMouseLeave={() => setHoveredTier(null)}
          >
            <h3 className="text-lg font-semibold leading-8 text-gray-900 dark:text-white">Premium</h3>
            <p className="mt-4 text-sm leading-6 text-gray-600 dark:text-gray-400">Maximum savings and automation for professionals.</p>
            <div className="mt-6 flex items-baseline gap-x-1">
              <span className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white">$499</span>
              <span className="text-sm font-semibold leading-6 text-gray-600 dark:text-gray-400">/month</span>
            </div>
            <ul role="list" className="mt-8 space-y-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
              <li className="flex gap-x-3">
                <span className="text-emerald-600">✓</span> Unlimited Listings
              </li>
              <li className="flex gap-x-3">
                <span className="text-emerald-600">✓</span> <strong>2.5% Transaction Fee</strong>
              </li>
              <li className="flex gap-x-3">
                <span className="text-emerald-600">✓</span> Automated Rent Collection
              </li>
              <li className="flex gap-x-3">
                <span className="text-emerald-600">✓</span> "Bank" Account Features
              </li>
            </ul>
            <Link to="/contact" className="mt-8 block rounded-md py-2 px-3 text-center text-sm font-semibold leading-6 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-slate-700 dark:text-emerald-400 dark:hover:bg-slate-600 ring-1 ring-inset ring-emerald-200 dark:ring-emerald-900">
              Contact sales
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

