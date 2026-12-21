import { beforeEach, describe, expect, test, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import axiosInstance from "../Axios Instance/axios";
import HeroSlider from "../Components/HeroSlider";
import BiodatasPage from "../Pages/BiodatasPage/BiodatasPage";
import { EMPTY_FILTERS, changeLocation, filtersFromParams, filtersToParams, locationOptions } from "../Utils/biodataFilters";
import { renderApp } from "./utils";

vi.mock("../Axios Instance/axios", () => ({ default: { get: vi.fn() } }));

const locations = [
  { country: "India", state: "Kerala", district: "Ernakulam", city: "Kochi" },
  { country: "India", state: "Kerala", district: "Thrissur", city: "" },
  { country: "India", state: "Karnataka", district: "", city: "Bengaluru" },
  { country: "Qatar", state: "Doha", district: "", city: "" },
];
const card = { _id: "1", bioId: 1, name: "Anu", age: 30, maritalStatus: "Widowed" };

let listing;
beforeEach(() => {
  listing = { biodatas: [card], total: 1, page: 1, totalPages: 1 };
  axiosInstance.get.mockReset().mockImplementation(async (url) => {
    if (url === "/biodatas/locations") return { data: locations };
    if (listing instanceof Error) throw listing;
    return { data: listing };
  });
});
const lastQuery = () => axiosInstance.get.mock.calls.filter(([url]) => url === "/biodatas").at(-1)?.[1].params;

const pages = (
  <Routes>
    <Route path="/" element={<HeroSlider />} />
    <Route path="/biodataspage" element={<BiodatasPage />} />
  </Routes>
);

describe("filter <-> URL", () => {
  test("round-trips every criterion and omits defaults", () => {
    const filters = { ...EMPTY_FILTERS, biodataType: "Female", minAge: 26, maxAge: 35, religion: "Hindu", country: "India", city: "Kochi" };
    const params = filtersToParams(filters);
    expect(params.toString()).toBe("biodataType=Female&minAge=26&maxAge=35&religion=Hindu&country=India&city=Kochi");
    expect(filtersFromParams(params)).toEqual(filters);
    expect(filtersToParams(EMPTY_FILTERS).toString()).toBe("");
  });

  test("survives nonsense in the URL", () => {
    const parse = (q) => filtersFromParams(new URLSearchParams(q));
    expect(parse("minAge=abc&maxAge=-4&region=mars&biodataType=x")).toEqual({ ...EMPTY_FILTERS, maxAge: 18 });
    expect(parse("minAge=50&maxAge=20")).toMatchObject({ minAge: 20, maxAge: 50 });
  });
});

describe("location cascade", () => {
  test("changing a parent clears only incompatible children", () => {
    const kochi = { ...EMPTY_FILTERS, state: "Kerala", district: "Ernakulam", city: "Kochi" };
    expect(changeLocation(locations, kochi, "country", "India")).toEqual({ ...kochi, country: "India" });
    expect(changeLocation(locations, kochi, "country", "Qatar")).toMatchObject({ state: "", district: "", city: "" });
    expect(changeLocation(locations, kochi, "district", "Thrissur")).toMatchObject({ state: "Kerala", city: "" });
    expect(changeLocation(locations, { ...EMPTY_FILTERS, country: "Qatar" }, "region", "india").country).toBe("");
  });

  test("offers only values that fit the parents", () => {
    expect(locationOptions(locations, EMPTY_FILTERS, "state")).toEqual(["Doha", "Karnataka", "Kerala"]);
    expect(locationOptions(locations, { ...EMPTY_FILTERS, region: "global" }, "country")).toEqual(["Qatar"]);
    expect(locationOptions(locations, { ...EMPTY_FILTERS, state: "Kerala" }, "city")).toEqual(["Kochi"]);
  });
});

describe("homepage search", () => {
  test("passes every choice to the listing, which queries with all of them", async () => {
    const user = userEvent.setup();
    renderApp(pages);
    await user.selectOptions(screen.getByLabelText("I'm looking for"), "Bride");
    await user.selectOptions(screen.getByLabelText("Age"), "26-35");
    await user.selectOptions(screen.getByLabelText("Religion"), "Hindu");
    await user.selectOptions(screen.getByLabelText("Location"), "Kerala");
    await user.click(screen.getByRole("button", { name: "Find Your Match" }));

    expect(screen.getByTestId("url")).toHaveTextContent(
      "/biodataspage?biodataType=Female&minAge=26&maxAge=35&religion=Hindu&region=kerala"
    );
    await screen.findByText("Anu");
    expect(lastQuery()).toEqual({
      biodataType: "Female", minAge: "26", maxAge: "35", religion: "Hindu", region: "kerala", page: 1, limit: 12,
    });
    expect(screen.getByLabelText("Religion")).toHaveValue("Hindu"); // shown in the filter form
  });

  test("46+ has no upper limit, and an empty search adds nothing", async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp(pages);
    await user.selectOptions(screen.getByLabelText("Age"), "46+");
    await user.click(screen.getByRole("button", { name: "Find Your Match" }));
    expect(screen.getByTestId("url").textContent).toBe("/biodataspage?minAge=46");
    unmount();

    renderApp(pages);
    await user.click(screen.getByRole("button", { name: "Find Your Match" }));
    expect(screen.getByTestId("url").textContent).toBe("/biodataspage");
  });
});

describe("listing", () => {
  test("applies, paginates with, and clears filters", async () => {
    listing = { ...listing, total: 30, totalPages: 3 };
    const user = userEvent.setup();
    renderApp(pages, { url: "/biodataspage?religion=Hindu" });
    await screen.findByText("Anu");

    await waitFor(() => expect(screen.getByLabelText("State").options.length).toBe(4));
    await user.selectOptions(screen.getByLabelText("State"), "Karnataka");
    await user.selectOptions(screen.getByLabelText("City"), "Bengaluru");
    expect(lastQuery()).toEqual({ religion: "Hindu", page: 1, limit: 12 }); // not yet applied
    await user.click(screen.getByRole("button", { name: "Apply Filters" }));
    await waitFor(() => expect(lastQuery()).toEqual({ religion: "Hindu", state: "Karnataka", city: "Bengaluru", page: 1, limit: 12 }));

    await user.click(await screen.findByRole("button", { name: "2" }));
    await waitFor(() => expect(lastQuery()).toMatchObject({ religion: "Hindu", city: "Bengaluru", page: 2 }));

    await user.click(screen.getByRole("button", { name: "Clear Filters" }));
    await waitFor(() => expect(lastQuery()).toEqual({ page: 1, limit: 12 }));
    expect(screen.getByTestId("url").textContent).toBe("/biodataspage");
  });

  test("explains an empty result and offers a way out", async () => {
    listing = { biodatas: [], total: 0, page: 1, totalPages: 1 };
    renderApp(pages, { url: "/biodataspage?religion=Other" });
    await screen.findByText("No matrimonial profiles found.");
    await userEvent.click(screen.getByRole("button", { name: "Show All Profiles" }));
    expect(screen.getByTestId("url").textContent).toBe("/biodataspage");
  });

  test("a failure is not presented as 'no results' and can be retried", async () => {
    const good = listing;
    listing = new Error("down");
    renderApp(pages, { url: "/biodataspage" });
    await screen.findByText("We could not load the profiles.");
    listing = good;
    await userEvent.click(screen.getByRole("button", { name: "Try Again" }));
    await screen.findByText("Anu");
  });
});
