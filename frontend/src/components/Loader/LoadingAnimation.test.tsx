import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AuthProvider } from "@/app/providers/AuthProvider";
import { QueryProvider } from "@/app/providers/QueryProvider";
import { appRoutes } from "@/app/router";
import { LoadingAnimation } from "@/components/Loader/LoadingAnimation";

describe("LoadingAnimation", () => {
  it("renders full-page pill wave loader with all 4 DSWD colors", () => {
    const { container } = render(<LoadingAnimation label="Signing in..." />);

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByText("Signing in...")).toBeInTheDocument();
    expect(
      screen.getByAltText("Department of Social Welfare and Development"),
    ).toBeInTheDocument();

    const bars = Array.from(container.querySelectorAll("[data-wave-bar]"));
    expect(bars.map((b) => b.getAttribute("data-wave-bar"))).toEqual([
      "red",
      "yellow",
      "blue",
      "white",
    ]);
    expect(bars.map((b) => (b as HTMLElement).style.backgroundColor)).toEqual([
      "var(--dswd-red)",
      "var(--dswd-yellow)",
      "var(--dswd-primary)",
      "var(--dswd-surface)",
    ]);
  });

  it("does not show artificial loader on normal link navigation", async () => {
    const user = userEvent.setup();
    const memoryRouter = createMemoryRouter(appRoutes, {
      initialEntries: ["/login"],
    });

    render(
      <QueryProvider>
        <AuthProvider>
          <RouterProvider router={memoryRouter} />
        </AuthProvider>
      </QueryProvider>,
    );

    const registerLink = screen.getByRole("link", {
      name: /create an account|register/i,
    });
    await user.click(registerLink);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
