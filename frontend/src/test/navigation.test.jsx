import { beforeAll, describe, expect, test, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { Suspense } from "react";
import { AuthContext } from "../Contex/AuthProvider";
import { router } from "../Routers/Router";

// The real route table and layout; only Firebase and the network are replaced.
vi.mock("../Firebase/firebase.config", () => ({ default: {} }));
vi.mock("../Axios Instance/axios", () => ({ default: { get: vi.fn(async () => ({ data: [] })) } }));

const open = (url, auth = {}) => {
  const memory = createMemoryRouter(router.routes, { initialEntries: [url] });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthContext.Provider value={{ user: null, authChecked: true, ...auth }}>
        <Suspense fallback="loading"><RouterProvider router={memory} /></Suspense>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
  return memory;
};

beforeAll(() => {
  globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} };
});

describe("routes", () => {
  test.each([
    ["/privacy-policy", "Privacy Policy"],
    ["/terms-of-service", "Terms of Service"],
    ["/safety-guidelines", "Safety Guidelines"],
    ["/no-such-page", "Page Not Found"],
  ])("%s opens directly", async (url, title) => {
    open(url);
    expect(await screen.findByRole("heading", { level: 1, name: title })).toBeInTheDocument();
  });

  test("footer links lead to the legal pages", async () => {
    const memory = open("/about");
    for (const [name, path] of [["Privacy Policy", "/privacy-policy"], ["Terms of Service", "/terms-of-service"], ["Safety Guidelines", "/safety-guidelines"]]) {
      await userEvent.click(await screen.findByRole("link", { name }));
      expect(memory.state.location.pathname).toBe(path);
    }
  });

  test("private pages remember where the visitor was going", async () => {
    for (const url of ["/biodata/7", "/checkout/7", "/userDashboard/favourites"]) {
      const memory = open(url);
      await vi.waitFor(() => expect(memory.state.location.pathname).toBe("/loginpage"));
      expect(memory.state.location.state.from.pathname).toBe(url);
    }
  });

  test("admin pages wait for the role instead of bouncing on refresh", async () => {
    const memory = open("/adminDashboard", { user: { email: "a" }, authUser: {}, authUserLoading: true });
    expect(memory.state.location.pathname).toBe("/adminDashboard");
    const other = open("/adminDashboard", { user: { email: "a" }, authUser: { role: "user" }, authUserLoading: false });
    await vi.waitFor(() => expect(other.state.location.pathname).toBe("/"));
  });

  test("the mobile menu opens and closes", async () => {
    open("/about");
    const toggle = await screen.findByRole("button", { name: "Open menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
