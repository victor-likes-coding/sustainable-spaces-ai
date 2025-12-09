import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  Link,
  useLoaderData,
  useRouteLoaderData,
  useLocation
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import { getUser } from "~/services/auth.server";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
];

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getUser(request);
  return { user };
}

function Navbar({ user }: { user: Awaited<ReturnType<typeof getUser>> | null }) {
  // Use a slightly lighter/distinct header background or match the body if desired. 
  // User liked #1B283A for navbar, which is now the global dark-bg.
  // We can keep it slate-800 (lighter) or make it transparent/dark-bg to match.
  // Let's use dark-bg to match the user's specific request for that color on navbar.
  return (
    <nav className="bg-white border-b border-gray-200 dark:bg-dark-bg dark:border-slate-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <div className="flex-shrink-0 flex items-center">
              <Link to="/" className="text-xl font-bold text-emerald-600 dark:text-emerald-500">Sustainable Spaces</Link>
            </div>
            <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
              <Link to="/" className="border-transparent text-gray-500 hover:border-emerald-300 hover:text-gray-700 dark:text-slate-100 dark:hover:text-white inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                Home
              </Link>
              <Link to="/about" className="border-transparent text-gray-500 hover:border-emerald-300 hover:text-gray-700 dark:text-slate-100 dark:hover:text-white inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                About
              </Link>
              {user && (
                <Link to="/dashboard/property" className="border-transparent text-gray-500 hover:border-emerald-300 hover:text-gray-700 dark:text-slate-100 dark:hover:text-white inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium">
                  Properties
                </Link>
              )}
            </div>
          </div>
          <div className="hidden sm:ml-6 sm:flex sm:items-center">
            {user ? (
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-700 dark:text-slate-100">Hello, {user.name}</span>
                <Form action="/logout" method="post">
                  <button type="submit" className="text-gray-500 hover:text-gray-700 dark:text-slate-300 dark:hover:text-white font-medium">Logout</button>
                </Form>
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <Link to="/login" className="text-gray-500 hover:text-gray-700 dark:text-slate-100 dark:hover:text-white px-3 py-2 rounded-md text-sm font-medium">Log in</Link>
                <Link to="/sign-up" className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-md text-sm font-medium">Sign up</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}

// Needed for the logout button
import { Form } from "react-router";

export function Layout({ children }: { children: React.ReactNode }) {
  // Access the loader data from the root route
  // In v7, useRouteLoaderData can access parent data
  const data = useRouteLoaderData<typeof loader>("root");
  const location = useLocation();
  const isDashboard = location.pathname.startsWith("/dashboard");

  return (
    <html lang="en" className="dark">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {!isDashboard && <Navbar user={data?.user ?? null} />}
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>{message}</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
