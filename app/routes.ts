import { type RouteConfig, index, route, layout } from "@react-router/dev/routes";

export default [
    index("routes/home.tsx"),
    route("about", "routes/about.tsx"),
    // route("crowdfund", "routes/crowdfund.tsx"), // Moved to dashboard

    // Auth
    route("login", "routes/auth/login.tsx"),
    route("sign-up", "routes/auth/signup.tsx"),
    route("logout", "routes/auth/logout.tsx"),

    // Dashboard (Homeowner App Shell)
    route("dashboard", "routes/dashboard.tsx", [
        index("routes/dashboard/index.tsx"),

        // Inbox
        route("inbox", "routes/inbox.tsx"),

        // Crowdfund
        route("crowdfund", "routes/crowdfund.tsx"),

        // Properties
        layout("routes/properties/layout.tsx", [
            route("property", "routes/properties/list.tsx"), // View all -> /dashboard/property
            route("property/add", "routes/properties/new.tsx"), // /dashboard/property/add
            route("property/:id", "routes/properties/detail.tsx"),
            route("property/:id/edit", "routes/properties/edit.tsx"),
            route("property/:id/delete", "routes/properties/delete.tsx"),
        ]),

        // User Profile
        route("user/:id", "routes/users/detail.tsx"),
        route("user/:id/edit", "routes/users/edit.tsx"),
        route("user/:id/property", "routes/users/properties.tsx"),

        // New Feature Routes
        route("search", "routes/search.tsx"),
        route("tenants", "routes/tenants.tsx"),
        route("admin", "routes/dashboard/admin.tsx"),
        route("audit", "routes/dashboard/audit.tsx"),

        // Verifications
        route("verifications", "routes/dashboard.verifications._index.tsx"),
        route("verifications/:propertyId", "routes/dashboard.verifications.$propertyId.tsx"),
    ]),

] satisfies RouteConfig;
