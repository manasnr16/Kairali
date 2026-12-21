import { describe, expect, test } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import TestimonialCarousel from "../Components/TestimonialCarousel";
import CoupleTestimonials from "../Components/CoupleTestimonials";
import TrustedSection from "../Components/TrustedSection";
import StoryPhoto from "../Components/StoryPhoto";
import { getInitials, memberTestimonials } from "../data/testimonials";

const all = memberTestimonials;

describe("testimonial data", () => {
  test("ids are unique and a photo belongs to exactly one testimonial", () => {
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
    const photos = all.map((t) => t.image).filter(Boolean);
    expect(new Set(photos).size).toBe(photos.length);
    for (const t of all) {
      if (t.imageVerified) expect(t.image).toMatch(/^\/testimonials\//); // no stock or decorative images
      else expect(t.image, `${t.id} has an unverified photo`).toBeNull();
    }
  });

  test("initials", () => {
    expect(all.map((t) => getInitials(t.name))).toEqual(["AM", "AN", "MP", "VK"]);
    expect([getInitials("Devika & Nandhu"), getInitials("Maria & George")]).toEqual(["D&N", "M&G"]);
    expect([getInitials("Anu"), getInitials("  anna maria  jose ")]).toEqual(["A", "AJ"]);
  });
});

test.each([
  ["members", TrustedSection, memberTestimonials],
])("%s: each card appears once, with its own quote, detail and initials", (_name, Section, data) => {
  const { container } = render(<Section />);
  const cards = [...container.querySelectorAll("figure")];
  expect(cards).toHaveLength(data.length); // no cloned slides
  data.forEach((t, i) => {
    const card = within(cards[i]);
    expect(card.getByText(t.name)).toBeInTheDocument();
    expect(card.getByText(`“${t.quote}”`)).toBeInTheDocument();
    expect(card.getByText(t.detail)).toBeInTheDocument();
    expect(card.getByText(getInitials(t.name))).toBeInTheDocument();
    expect(cards[i].querySelector("img")).toBeNull();
  });
});

test("couple stories show each couple's own photo, quote and wedding date", () => {
  render(<CoupleTestimonials />);
  const couples = [
    ["Devika & Nandhu", "/img3.png", "Married on 20 Feb 2024"],
    ["Maria & George", "/img4.png", "Married on 12 Jan 2024"],
    ["Megha & Vivek", "/img5.png", "Married on 08 Mar 2024"],
  ];
  for (const [names, image, date] of couples) {
    const card = screen.getByText(names).closest(".rounded-2xl");
    expect(card.querySelector("img")).toHaveAttribute("src", image);
    expect(card).toHaveTextContent(date);
  }
});

test("only a verified photo is shown, with its own name, and a broken one gives way to initials", () => {
  const base = { detail: "Kochi", quote: "Q" };
  render(<TestimonialCarousel testimonials={[
    { ...base, id: "1", name: "Confirmed Person", image: "/testimonials/1.jpg", imageVerified: true },
    { ...base, id: "2", name: "Unconfirmed Person", image: "/testimonials/2.jpg", imageVerified: false },
  ]} />);
  const photos = document.querySelectorAll("img");
  expect(photos).toHaveLength(1);
  expect(photos[0]).toHaveAttribute("alt", "Photo of Confirmed Person");
  expect(photos[0].closest("figure")).toHaveTextContent("Confirmed Person");
  fireEvent.error(photos[0]);
  expect(document.querySelector("img")).toBeNull();
  expect(screen.getByText("CP")).toBeInTheDocument();
});

test("a success story with a missing or broken photo shows a placeholder", () => {
  const { rerender } = render(<StoryPhoto story={{ title: "Ours", coupleImage: "https://img.test/a.jpg" }} className="" />);
  fireEvent.error(screen.getByAltText("Submitted with the story “Ours”"));
  expect(screen.getByRole("img", { name: "No photo available" })).toBeInTheDocument();
  rerender(<StoryPhoto story={{ title: "Next", coupleImage: "https://img.test/b.jpg" }} className="" />);
  expect(screen.getByAltText("Submitted with the story “Next”")).toBeInTheDocument(); // not stuck on the old failure
});
