import { type Route } from "./+types/logout";
import { logout } from "~/services/auth.server";
import { redirect } from "react-router";

export async function action({ request }: Route.ActionArgs) {
    return logout(request);
}

export async function loader() {
    return redirect("/");
}
