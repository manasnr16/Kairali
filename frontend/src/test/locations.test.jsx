import { describe, expect, test } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FormProvider, useForm } from "react-hook-form";
import { City, Country, State } from "country-state-city";
import LocationGroup from "../Components/Location/LocationGroup";
import { getCountries, getStates, loadCities } from "../data/locationService";

describe("location data", () => {
  test("has exactly the countries, states and cities of the source package", async () => {
    const source = Country.getAllCountries();
    expect(getCountries()).toEqual(source.map(({ isoCode, name }) => ({ isoCode, name })));
    for (const { isoCode, name } of source) {
      expect(getStates(name)).toEqual([...new Set(State.getStatesOfCountry(isoCode).map((s) => s.name))]);
    }
    for (const [country, state, iso, code] of [["India", "Kerala", "IN", "KL"], ["United States", "Texas", "US", "TX"], ["United Arab Emirates", "Dubai", "AE", "DU"]]) {
      const expected = [...new Set(City.getCitiesOfState(iso, code).map((c) => c.name))];
      expect(expected.length).toBeGreaterThan(0);
      expect(await loadCities(country, state)).toEqual(expected);
    }
  });

  test("unknown places simply have no list", async () => {
    expect(getStates("Atlantis")).toEqual([]);
    for (const args of [["Atlantis", "X"], ["India", "Atlantis"], ["India", ""], ["", ""], ["India", "constructor"]]) {
      expect(await loadCities(...args)).toEqual([]);
    }
  });
});

test("country, state, district and city can be chosen, and reset when the country changes", async () => {
  const user = userEvent.setup();
  let form;
  const Form = () => {
    form = useForm({ defaultValues: { currentCountry: "", currentState: "", currentDistrict: "", currentCity: "" } });
    return <FormProvider {...form}><LocationGroup prefix="current" title="Current" /></FormProvider>;
  };
  const { container } = render(<QueryClientProvider client={new QueryClient()}><Form /></QueryClientProvider>);
  const field = (name) => container.querySelector(`[name="${name}"]`);

  await user.selectOptions(field("currentCountry"), "India");
  expect(container.querySelector("datalist")).toBeNull();
  await user.selectOptions(field("currentState"), "Kerala");
  await user.selectOptions(field("currentDistrict"), "Ernakulam");
  await waitFor(() => expect(container.querySelector('datalist option[value="Cochin"]')).not.toBeNull());
  await user.type(field("currentCity"), "Some small village"); // not in the list
  expect(form.getValues()).toEqual({ currentCountry: "India", currentState: "Kerala", currentDistrict: "Ernakulam", currentCity: "Some small village" });

  await user.selectOptions(field("currentCountry"), "Canada");
  expect(form.getValues()).toEqual({ currentCountry: "Canada", currentState: "", currentDistrict: "", currentCity: "" });
  expect(within(field("currentState")).getByText("Ontario")).toBeInTheDocument();
  expect(screen.queryByText("Kerala")).toBeNull();
});
