import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShowcaseCards } from "@/features/home/ShowcaseCards";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("ShowcaseCards", () => {
  let observerCallback: IntersectionObserverCallback | null = null;
  let disconnectSpy: ReturnType<typeof vi.fn<() => void>>;
  let observeSpy: ReturnType<typeof vi.fn<(target: Element) => void>>;
  let observedThreshold: number | number[] | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
    disconnectSpy = vi.fn<() => void>();
    observeSpy = vi.fn<(target: Element) => void>();

    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "0px";
      readonly thresholds: ReadonlyArray<number>;

      constructor(
        callback: IntersectionObserverCallback,
        options?: IntersectionObserverInit
      ) {
        observerCallback = callback;
        observedThreshold = options?.threshold;
        this.thresholds = Array.isArray(options?.threshold)
          ? options.threshold
          : [options?.threshold ?? 0];
      }

      observe = (target: Element) => {
        observeSpy(target);
      };
      unobserve = vi.fn();
      disconnect = () => {
        disconnectSpy();
      };
      takeRecords = () => [];
    }

    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    observerCallback = null;
  });

  function triggerReveal() {
    act(() => {
      observerCallback?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver
      );
    });
  }

  it("reveals accuracy bars once at threshold 0.25 and exposes target links", () => {
    render(<ShowcaseCards />);

    expect(observedThreshold).toBe(0.25);
    expect(observeSpy).toHaveBeenCalledTimes(1);

    const polityBar = screen.getByTestId("accuracy-bar-polity");
    const geoBar = screen.getByTestId("accuracy-bar-geography");
    const historyBar = screen.getByTestId("accuracy-bar-history");

    expect(polityBar.style.width).toBe("0%");
    expect(geoBar.style.width).toBe("0%");
    expect(historyBar.style.width).toBe("0%");

    triggerReveal();

    expect(disconnectSpy).toHaveBeenCalledTimes(1);
    expect(polityBar.style.width).toBe("82%");
    expect(geoBar.style.width).toBe("64%");
    expect(historyBar.style.width).toBe("44%");

    expect(document.querySelector('a[href="/prep"]')).not.toBeNull();
    expect(document.querySelector('a[href="/prep/custom-practice"]')).not.toBeNull();
    expect(document.querySelector('a[href="/prep/mistakes"]')).not.toBeNull();
  });

  it("ticks Card 01 timer down after reveal and pauses on hover", () => {
    render(<ShowcaseCards />);

    const timerEl = screen.getByTestId("showcase-timer");
    expect(timerEl.textContent).toBe("00:58:42");

    // Does not tick before reveal
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(timerEl.textContent).toBe("00:58:42");

    triggerReveal();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(timerEl.textContent).toBe("00:58:41");

    // Hover pauses tick
    const card01Link = timerEl.closest("a")!;
    fireEvent.mouseEnter(card01Link);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(timerEl.textContent).toBe("00:58:41");

    // Mouse leave resumes tick
    fireEvent.mouseLeave(card01Link);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(timerEl.textContent).toBe("00:58:40");
  });

  it("toggles Card 03 Incorrect and Unattempted tabs interactively", () => {
    render(<ShowcaseCards />);

    const incorrectBtn = screen.getByRole("button", { name: "Incorrect" });
    const unattemptedBtn = screen.getByRole("button", { name: "Unattempted" });

    expect(incorrectBtn.getAttribute("aria-pressed")).toBe("true");
    expect(unattemptedBtn.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByTestId("mistake-preview-row").textContent).toContain("2× wrong");

    fireEvent.click(unattemptedBtn);

    expect(incorrectBtn.getAttribute("aria-pressed")).toBe("false");
    expect(unattemptedBtn.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("mistake-preview-row").textContent).toContain("Skipped");
  });
});
