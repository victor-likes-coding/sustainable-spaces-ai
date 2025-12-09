# Unit Testing Guide

This project uses [Vitest](https://vitest.dev/) and [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) for unit and component testing.

## Running Tests

- **Run all tests (Watch Mode)**: `npm test`
- **Run all tests (Single Run)**: `npm run test:run`
- **Run tests with UI**: `npm run test:ui`

## Writing Tests

Test files should be placed alongside the source files they test.
- Naming convention: `*.test.ts` for logic or `*.test.tsx` for components.

### Example Component Test

```tsx
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router"; // Use MemoryRouter if testing links
import MyComponent from "./MyComponent";

describe("MyComponent", () => {
  it("renders correctly", () => {
    render(
      <MemoryRouter>
        <MyComponent />
      </MemoryRouter>
    );
    expect(screen.getByText("Hello")).toBeInTheDocument();
  });
});
```

### Example Unit Test

```ts
import { describe, it, expect } from "vitest";
import { myUtility } from "./utils";

describe("myUtility", () => {
  it("returns expected value", () => {
    expect(myUtility(1)).toBe(2);
  });
});
```
