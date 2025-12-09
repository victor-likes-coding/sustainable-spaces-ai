import { type RouteConfig, index, route, layout } from "@react-router/dev/routes";

export default [
    index("routes/home.tsx"),
    route("about", "routes/about.tsx"),
    route("crowdfund", "routes/crowdfund.tsx"),

    // Auth
    route("login", "routes/auth/login.tsx"),
    route("sign-up", "routes/auth/signup.tsx"),
    route("logout", "routes/auth/logout.tsx"),


    // Inbox
    route("inbox", "routes/inbox.tsx"),

    // Property (Protected) - using layout for auth check eventually
    layout("routes/properties/layout.tsx", [
        route("property", "routes/properties/list.tsx"), // View all
        route("property/add", "routes/properties/new.tsx"), // Add new
        route("property/:id", "routes/properties/detail.tsx"), // View single
        route("property/:id/edit", "routes/properties/edit.tsx"), // Edit single
        route("property/:id/delete", "routes/properties/delete.tsx"), // Delete single
    ]),

    // User (Protected)
    route("user/:id", "routes/users/detail.tsx"),
    route("user/:id/edit", "routes/users/edit.tsx"),
    route("user/:id/property", "routes/users/properties.tsx"),

] satisfies RouteConfig;
