import { describe, expect, test, vi } from "vitest";
import { act, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "./utils";
import axiosInstance from "../Axios Instance/axios";
import useImageUpload from "../Utils/useImageUpload";
import SuccessStories from "../Pages/DashBoard/Admin/SuccessStories";

const photo = new File(["x"], "a.png", { type: "image/png" });

describe("photo upload client", () => {
  test("posts the file to our own API and tracks overlapping uploads", async () => {
    const finish = [];
    const client = { post: vi.fn(() => new Promise((resolve) => finish.push(resolve))) };
    const { result } = renderHook(() => useImageUpload(client, "/uploads"));
    let first, second;
    act(() => { first = result.current.uploadImage(photo); second = result.current.uploadImage(photo); });
    expect(client.post.mock.calls[0].slice(0, 2)).toEqual(["/uploads", photo]);
    expect(client.post.mock.calls[0][2].headers).toEqual({ "Content-Type": "image/png" });

    await act(async () => { finish[0]({ data: { url: "https://img.test/1" } }); await first; });
    expect(result.current.uploading).toBe(true);
    await act(async () => { finish[1]({ data: { url: "https://img.test/2" } }); await second; });
    expect(result.current.uploading).toBe(false);
    expect(await first).toBe("https://img.test/1");
  });

  test("passes on the server's reason, or a connection message", async () => {
    const client = { post: vi.fn() };
    const { result } = renderHook(() => useImageUpload(client, "/uploads"));
    client.post.mockRejectedValueOnce({ response: { data: { message: "Too many requests. Please try again later." } } });
    await act(() => expect(result.current.uploadImage(photo)).rejects.toThrow("Too many requests"));
    client.post.mockRejectedValueOnce(new Error("Network Error"));
    await act(() => expect(result.current.uploadImage(photo)).rejects.toThrow("Connection problem"));
    expect(result.current.uploading).toBe(false);
  });
});

test("an admin reviews a waiting story", async () => {
  const user = userEvent.setup();
  const story = { _id: "s1", title: "Our day", selfId: 1, selfName: "Anu", partnerId: 2, partnerName: null, rating: 5, story: "Hi", marriageDate: "2024-01-01", status: "pending" };
  const get = vi.spyOn(axiosInstance, "get").mockImplementation(async (_url, { params }) => ({ data: params.status === "pending" ? [story] : [] }));
  const patch = vi.spyOn(axiosInstance, "patch").mockResolvedValue({ data: {} });
  renderApp(<SuccessStories />);

  await user.click(await screen.findByRole("button", { name: "View Story" }));
  expect(screen.getAllByText(/Unknown profile \(ID 2\)/).length).toBeGreaterThan(0);
  get.mockResolvedValue({ data: [] });
  await user.click(screen.getByRole("button", { name: "Approve and publish" }));
  expect(patch).toHaveBeenCalledWith("/success-story/s1/status", { status: "approved" });
  await waitFor(() => expect(screen.getByText("No stories are waiting for review.")).toBeInTheDocument());
});
