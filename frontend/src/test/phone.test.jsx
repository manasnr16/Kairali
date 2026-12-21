import { describe, test, expect, vi, beforeEach } from "vitest";
import React from "react";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "./utils";
import LoginPage from "../Pages/LoginPage";
import { AuthContext } from "../Contex/AuthProvider";
import axiosInstance from "../Axios Instance/axios";
import { toE164, formatPhone } from "../Utils/phone";

vi.mock("../Firebase/firebase.config", () => ({ default: {} }));
vi.mock("../Axios Instance/axios", () => ({ default: { get: vi.fn(), post: vi.fn() } }));
vi.mock("sweetalert2", () => ({ default: { fire: vi.fn(async () => ({})) } }));
vi.mock("firebase/auth", async (importOriginal) => ({
  ...(await importOriginal()),
  getRedirectResult: vi.fn(async () => null),
}));

describe("mobile numbers", () => {
  test("are read as Indian unless a country code is given", () => {
    expect(toE164("98765 43210")).toBe("+919876543210");
    expect(toE164("098765-43210")).toBe("+919876543210");
    expect(toE164("+91 98765 43210")).toBe("+919876543210");
    expect(toE164("919876543210")).toBe("+919876543210");
    expect(toE164("+971 50 123 4567")).toBe("+971501234567");
    expect(toE164("12345")).toBeNull();
    expect(toE164("5876543210")).toBeNull(); // Indian mobiles start with 6-9
    expect(formatPhone("+919876543210")).toBe("+91 98765 43210");
  });
});

describe("logging in", () => {
  const LoginUser = vi.fn(async (email) => ({ user: { email } }));

  beforeEach(() => {
    axiosInstance.get.mockResolvedValue({ data: { email: "a@test.com" } });
  });

  const login = async (identifier, password = "secret1") => {
    renderApp(
      <AuthContext.Provider value={{ LoginUser, setUser: vi.fn(), LogOut: vi.fn(), SigninWithGoogle: vi.fn(), PasswordReset: vi.fn() }}>
        <LoginPage />
      </AuthContext.Provider>,
      { url: "/loginpage" }
    );
    await userEvent.type(screen.getByLabelText("Email or mobile number"), identifier);
    await userEvent.type(screen.getByLabelText("Password"), password);
    await userEvent.click(screen.getByRole("button", { name: "Login" }));
  };

  test("with a mobile number signs in to the account it belongs to", async () => {
    axiosInstance.post.mockResolvedValue({ data: { email: "a@test.com" } });
    await login("98765 43210");

    await waitFor(() => expect(screen.getByTestId("url")).toHaveTextContent(/^\/$/));
    expect(axiosInstance.post).toHaveBeenCalledWith("/mobile-login", { phone: "+919876543210", password: "secret1" });
    expect(LoginUser).toHaveBeenCalledWith("a@test.com", "secret1");
  });

  test("with an email does not ask the server for a number", async () => {
    await login("a@test.com");

    await waitFor(() => expect(LoginUser).toHaveBeenCalledWith("a@test.com", "secret1"));
    expect(axiosInstance.post).not.toHaveBeenCalled();
  });

  test("shows the server's answer for a wrong number or password", async () => {
    axiosInstance.post.mockRejectedValue({ response: { status: 401, data: { message: "Invalid mobile number or password. Please try again." } } });
    await login("9876543210", "wrong");

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid mobile number or password");
    expect(LoginUser).not.toHaveBeenCalled();
  });

  test("rejects something that is neither an email nor a mobile number", async () => {
    await login("12345");

    expect(await screen.findByText("Enter a valid email address or mobile number")).toBeInTheDocument();
    expect(axiosInstance.post).not.toHaveBeenCalled();
  });
});
