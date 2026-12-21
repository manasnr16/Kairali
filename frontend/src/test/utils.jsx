import React from "react";
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router";

export const ShowUrl = () => {
  const { pathname, search } = useLocation();
  return <output data-testid="url">{pathname + search}</output>;
};

// eslint-disable-next-line react-refresh/only-export-components -- test helper, never hot reloaded
export const renderApp = (ui, { url = "/" } = {}) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[url]}>
        {ui}
        <ShowUrl />
      </MemoryRouter>
    </QueryClientProvider>
  );
