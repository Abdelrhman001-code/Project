
import "@testing-library/jest-dom/vitest";

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

if (
  typeof document !== "undefined" &&
  typeof document.elementFromPoint === "undefined"
) {
  document.elementFromPoint = () => null;
}
