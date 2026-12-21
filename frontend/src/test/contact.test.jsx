import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Swal from "sweetalert2";
import axiosInstance from "../Axios Instance/axios";
import Contact from "../Pages/Contact";
import { whatsappLink } from "../data/siteConfig";

vi.mock("../Axios Instance/axios", () => ({ default: { post: vi.fn() } }));

const message = "I would like to know more.";
let fire;
beforeEach(() => {
  axiosInstance.post.mockReset();
  fire = vi.spyOn(Swal, "fire").mockResolvedValue({});
});

const fillIn = async (user) => {
  await user.type(screen.getByLabelText("Your Name"), "Anu");
  await user.type(screen.getByLabelText("Your Email"), "anu@test.com");
  await user.type(screen.getByLabelText("Your Message"), message);
};
const send = () => screen.getByRole("button", { name: /^\s*(Send Message|Sending…)/ });

describe("contact form", () => {
  test("claims success only after the server confirmed, and sends once", async () => {
    let confirm;
    axiosInstance.post.mockReturnValue(new Promise((resolve) => { confirm = resolve; }));
    const user = userEvent.setup();
    render(<Contact />);
    await fillIn(user);
    await user.dblClick(send());

    expect(send()).toBeDisabled();
    expect(send()).toHaveTextContent("Sending…");
    expect(fire).not.toHaveBeenCalled();

    confirm({ data: { success: true } });
    await waitFor(() => expect(fire).toHaveBeenCalledWith(expect.objectContaining({ icon: "success" })));
    expect(axiosInstance.post).toHaveBeenCalledTimes(1);
    expect(axiosInstance.post).toHaveBeenCalledWith("/contact-enquiries", { name: "Anu", email: "anu@test.com", message });
    expect(screen.getByLabelText("Your Message")).toHaveValue("");
  });

  test("invalid input is explained and never sent", async () => {
    const user = userEvent.setup();
    render(<Contact />);
    await user.type(screen.getByLabelText("Your Name"), "   ");
    await user.type(screen.getByLabelText("Your Email"), "nope");
    await user.click(send());
    expect(screen.getByText("Please enter your name")).toBeInTheDocument();
    expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText("Please enter your message")).toBeInTheDocument();
    expect(axiosInstance.post).not.toHaveBeenCalled();
  });

  test.each([
    ["server error", { response: { status: 500, data: { message: "Something went wrong on our side." } } }, /our side/],
    ["rate limit", { response: { status: 429, data: { message: "Too many requests." } } }, /Too many/],
    ["no connection", new Error("Network Error"), /could not reach/],
  ])("%s: reports failure and keeps what was typed", async (_, error, text) => {
    axiosInstance.post.mockRejectedValue(error);
    const user = userEvent.setup();
    render(<Contact />);
    await fillIn(user);
    await user.click(send());
    await waitFor(() => expect(fire).toHaveBeenCalledWith(expect.objectContaining({ icon: "error", text: expect.stringMatching(text) })));
    expect(screen.getByLabelText("Your Message")).toHaveValue(message);
    expect(send()).toBeEnabled();
  });

  test("has no placeholder links", () => {
    const { container } = render(<Contact />);
    expect(container.querySelectorAll('a[href="#"], a:not([href])')).toHaveLength(0);
  });

  test("builds a WhatsApp link only from a configured number", () => {
    expect(whatsappLink("")).toBe("");
    expect(whatsappLink("+91 98765 43210")).toBe("https://wa.me/919876543210");
  });
});
