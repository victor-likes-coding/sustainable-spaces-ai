import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import Home from "./home";

describe("Home Component", () => {
    it("renders the main heading", () => {
        render(
            <MemoryRouter>
                <Home />
            </MemoryRouter>
        );
        expect(
            screen.getByText(/Housing for the People/i)
        ).toBeInTheDocument();
    });

    it("renders the Get Started link", () => {
        render(
            <MemoryRouter>
                <Home />
            </MemoryRouter>
        );
        const link = screen.getByRole("link", { name: /^Get Started$/ });
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute("href", "/sign-up");
    });

    it("renders pricing section", () => {
        render(
            <MemoryRouter>
                <Home />
            </MemoryRouter>
        );
        expect(screen.getByRole("heading", { name: /Choose the right plan/i })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: /Free/i })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: /Plus/i })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: /Premium/i })).toBeInTheDocument();
    });
});
