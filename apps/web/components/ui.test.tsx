import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Button, Chips, Dialog, Field, Input, Problem, Switch } from "./ui";
afterEach(cleanup);
test("a busy button cannot be pressed twice", () => { const go = vi.fn(); render(<Button busy onClick={go}>Save</Button>); const b = screen.getByRole("button", { name: "Save" }); fireEvent.click(b); expect(go).not.toHaveBeenCalled(); expect(b.getAttribute("aria-busy")).toBe("true"); });
test("a field ties its label and its error to the input", () => { render(<Field label="Name" error="Give it a name">{(id) => <Input {...id} />}</Field>); const i = screen.getByLabelText("Name"); expect(i.getAttribute("aria-invalid")).toBe("true"); expect(document.getElementById(i.getAttribute("aria-describedby")!)?.textContent).toBe("Give it a name"); });
test("chips add, remove and stay single when asked", () => {
  const set = vi.fn(), { rerender } = render(<Chips options={["slim", "relaxed"]} value={["slim"]} onChange={set} />); expect(screen.getByRole("button", { name: "Slim" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "Relaxed" })); expect(set).toHaveBeenLastCalledWith(["slim", "relaxed"]); fireEvent.click(screen.getByRole("button", { name: "Slim" })); expect(set).toHaveBeenLastCalledWith([]);
  rerender(<Chips single options={["slim", "relaxed"]} value={["slim"]} onChange={set} />); fireEvent.click(screen.getByRole("button", { name: "Relaxed" })); expect(set).toHaveBeenLastCalledWith(["relaxed"]);
});
test("a dialog has a name and closes on Escape", () => { const close = vi.fn(); render(<Dialog open onClose={close} title="Delete it?">Really</Dialog>); fireEvent.keyDown(screen.getByRole("dialog", { name: "Delete it?" }), { key: "Escape" }); expect(close).toHaveBeenCalled(); });
test("a switch is reachable by its label", () => { const set = vi.fn(); render(<Switch label="Morning look" onCheckedChange={set} />); fireEvent.click(screen.getByRole("switch", { name: "Morning look" })); expect(set).toHaveBeenCalledWith(true); });
test("a failed load says why and offers another go", () => { const retry = vi.fn(); render(<Problem error={new Error("You seem to be offline.")} retry={retry} />); expect(screen.getByRole("alert").textContent).toContain("You seem to be offline."); fireEvent.click(screen.getByRole("button", { name: "Try again" })); expect(retry).toHaveBeenCalled(); });
