import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Swal from "sweetalert2";
import BiodataCard from "../Pages/BiodatasPage/BiodataCard";
import ProfilePreview from "../Components/ProfilePreview";
import { computeAge, getPublishErrors } from "../Components/ProfileForm/useProfileForm";
import { MARITAL_STATUSES } from "../data/biodataOptions";
import { renderApp } from "./utils";

const bio = { bioId: 7, name: "Anu", age: 31, presentDivision: "Kollam", occupation: "Doctor" };

describe("biodata card", () => {
  test.each([...MARITAL_STATUSES, "Separated"])("shows the real marital status: %s", (maritalStatus) => {
    renderApp(<BiodataCard data={{ ...bio, maritalStatus }} />);
    expect(screen.getByText(maritalStatus)).toBeInTheDocument();
  });

  test("handles missing values without inventing any", () => {
    renderApp(<BiodataCard data={{ bioId: 7, maritalStatus: null }} />);
    expect(screen.getAllByText("Not specified")).toHaveLength(4);
    expect(screen.queryByText("Unmarried")).toBeNull();
  });

  test("shows age, never the date of birth", () => {
    renderApp(<BiodataCard data={{ ...bio, dob: "1995-05-05" }} />);
    expect(screen.getByText("31 years")).toBeInTheDocument();
    expect(screen.queryByText(/1995/)).toBeNull();
  });

  test("the profile detail view does not show the date of birth either", () => {
    renderApp(<ProfilePreview biodata={{ ...bio, dob: "1995-05-05" }} />);
    expect(screen.queryByText(/1995/)).toBeNull();
    expect(screen.getByText("Request Contact Info")).toBeInTheDocument();
  });
});

describe("age calculation", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 5, 15, 12) }));
  afterEach(() => vi.useRealTimers());

  test.each([
    ["1996-06-15", 30], ["1996-06-16", 29], ["1996-06-14", 30], ["1996-12-31", 29], ["2004-02-29", 22],
    ["", ""], [undefined, ""], ["not a date", ""], ["2030-01-01", ""],
  ])("%s -> %s", (dob, age) => expect(computeAge(dob)).toBe(age));

  test("publishing is blocked for minors", () => {
    const fields = (values) => getPublishErrors(values).map((e) => e.field);
    expect(fields({ dob: "2010-01-01" })).toContain("dob");
    expect(fields({ dob: "2000-01-01" })).not.toContain("dob");
  });
});

describe("sharing", () => {
  const url = `${window.location.origin}/biodata/7`;
  let fire;
  beforeEach(() => {
    fire = vi.spyOn(Swal, "fire").mockResolvedValue({});
  });
  afterEach(() => {
    delete navigator.share;
    delete navigator.clipboard;
  });
  const define = (key, value) => Object.defineProperty(navigator, key, { value, configurable: true });
  const clickShare = async () => {
    const user = userEvent.setup({ writeToClipboard: false });
    renderApp(<BiodataCard data={bio} />);
    return user.click(screen.getByRole("button", { name: "Share biodata 7" }));
  };

  test("uses the native share sheet without personal details", async () => {
    const share = vi.fn().mockResolvedValue();
    define("share", share);
    await clickShare();
    expect(share).toHaveBeenCalledWith({ title: "Biodata KMM-7 | Kairali Match Makers", url });
    expect(fire).not.toHaveBeenCalled();
  });

  test("closing the share sheet does nothing further", async () => {
    define("share", vi.fn().mockRejectedValue(Object.assign(new Error(), { name: "AbortError" })));
    await clickShare();
    expect(fire).not.toHaveBeenCalled();
  });

  test("copies the link when sharing is unavailable or blocked", async () => {
    define("share", vi.fn().mockRejectedValue(Object.assign(new Error(), { name: "NotAllowedError" })));
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue();
    define("clipboard", { writeText });
    renderApp(<BiodataCard data={bio} />);
    await user.click(screen.getByRole("button", { name: "Share biodata 7" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(url));
    expect(fire).toHaveBeenCalledWith(expect.objectContaining({ title: "Link copied!" }));
  });

  test("offers the link to copy by hand when the clipboard is denied", async () => {
    const user = userEvent.setup();
    define("clipboard", { writeText: vi.fn().mockRejectedValue(new Error("denied")) });
    renderApp(<BiodataCard data={bio} />);
    await user.click(screen.getByRole("button", { name: "Share biodata 7" }));
    await waitFor(() => expect(fire).toHaveBeenCalledWith(expect.objectContaining({ inputValue: url })));
  });
});
