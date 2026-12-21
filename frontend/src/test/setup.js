import "@testing-library/jest-dom/vitest";

// Browser features jsdom does not implement.
window.matchMedia ??= () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
window.scrollTo = () => {};
