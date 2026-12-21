import { describe, expect, test, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import PhotosPublishingSection from "../Components/ProfileForm/PhotosPublishingSection";

const file = (name, { type = "image/jpeg", size = 10 } = {}) =>
  new File([new Uint8Array(size)], name, { type, lastModified: 1 });

// The real form section; only the network upload is under the test's control.
const setup = (images = []) => {
  const uploads = {};
  const uploadImage = vi.fn((f) => new Promise((resolve, reject) => {
    uploads[f.name] = { resolve: () => resolve(`https://img.test/${f.name}`), reject: () => reject(new Error("Connection problem. Please retry.")) };
  }));
  let form;
  const Form = () => {
    form = useForm({ defaultValues: { images } });
    return <FormProvider {...form}><PhotosPublishingSection uploadImage={uploadImage} /></FormProvider>;
  };
  render(<Form />);
  return {
    uploads, uploadImage,
    saved: () => form.getValues("images"),
    pick: (files) => userEvent.setup({ applyAccept: false }).upload(screen.getByLabelText("Choose profile photos"), files),
  };
};
const url = (name) => `https://img.test/${name}`;

describe("profile photo uploads", () => {
  test("five simultaneous uploads finishing out of order are all kept", async () => {
    const names = ["1.jpg", "2.jpg", "3.jpg", "4.jpg", "5.jpg"];
    const { uploads, saved, pick } = setup();
    await pick(names.map((n) => file(n)));
    expect(screen.getAllByText("Uploading…")).toHaveLength(5);
    expect(screen.queryByRole("button", { name: /Remove photo/ })).toBeNull();

    // Three in the same tick, then two later.
    await act(async () => { uploads["4.jpg"].resolve(); uploads["1.jpg"].resolve(); uploads["5.jpg"].resolve(); });
    await act(async () => { uploads["3.jpg"].resolve(); });
    await act(async () => { uploads["2.jpg"].resolve(); });

    expect([...saved()].sort()).toEqual(names.map(url));
    expect(screen.getAllByAltText(/^Profile \d$/)).toHaveLength(5);
  });

  test("a photo removed while others upload stays removed", async () => {
    const { uploads, saved, pick } = setup([url("old.jpg")]);
    await pick([file("new.jpg")]);
    await userEvent.click(screen.getByRole("button", { name: "Remove photo 1" }));
    await act(async () => { uploads["new.jpg"].resolve(); });
    expect(saved()).toEqual([url("new.jpg")]);
  });

  test("one failure is reported on its own and can be retried", async () => {
    const { uploads, saved, pick } = setup();
    await pick([file("a.jpg"), file("b.jpg")]);
    await act(async () => { uploads["a.jpg"].reject(); uploads["b.jpg"].resolve(); });
    expect(screen.getByText("Connection problem. Please retry.")).toBeInTheDocument();
    expect(saved()).toEqual([url("b.jpg")]);

    await userEvent.click(screen.getByRole("button", { name: "Retry upload" }));
    await act(async () => { uploads["a.jpg"].resolve(); });
    expect(saved()).toEqual([url("b.jpg"), url("a.jpg")]);
  });

  test("rejects wrong formats, oversized, empty and duplicate files", async () => {
    const error = vi.spyOn(toast, "error").mockReturnValue(1);
    const info = vi.spyOn(toast, "info").mockReturnValue(1);
    const { uploads, uploadImage, pick } = setup();
    await pick([
      file("x.gif", { type: "image/gif" }), file("x.svg", { type: "image/svg+xml" }),
      file("big.jpg", { size: 2 * 1024 * 1024 + 1 }), file("empty.jpg", { size: 0 }),
    ]);
    expect(error).toHaveBeenCalledTimes(4);
    expect(uploadImage).not.toHaveBeenCalled();

    await pick([file("a.jpg"), file("a.jpg")]);
    await act(async () => { uploads["a.jpg"].resolve(); });
    await pick([file("a.jpg")]);
    expect(info).toHaveBeenCalledTimes(2);
    expect(uploadImage).toHaveBeenCalledTimes(1);
  });

  test("never exceeds the limit", async () => {
    const error = vi.spyOn(toast, "error").mockReturnValue(1);
    const { uploads, uploadImage, saved, pick } = setup([url("1"), url("2"), url("3")]);
    await pick([file("a.jpg"), file("b.jpg"), file("c.jpg")]);
    expect(uploadImage).toHaveBeenCalledTimes(2);
    expect(error).toHaveBeenCalledWith(expect.stringMatching(/Only 2 more/));
    await act(async () => { uploads["a.jpg"].resolve(); uploads["b.jpg"].resolve(); });
    await waitFor(() => expect(saved()).toHaveLength(5));
  });
});
