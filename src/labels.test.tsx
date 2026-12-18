import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LabelForm } from "./components/LabelForm";
import { LabelMenu } from "./components/LabelMenu";
import { branchIds, labelTree } from "./labels";
import type { Label } from "./types";

const label = (id: string, name: string, parentId: string | null = null): Label => ({
  id,
  name,
  parentId,
  color: "army",
  visible: true,
  unread: 0,
  system: false,
  rules: [],
});
const labels = [label("2", "Client", "1"), label("1", "Work")];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("labels", () => {
  it("builds paths and branches", () => {
    expect(labelTree(labels).map((node) => node.path)).toEqual(["Work", "Work/Client"]);
    expect(branchIds(labels, "1")).toEqual(["1", "2"]);
  });

  it("applies and creates labels from the menu", async () => {
    const onToggle = vi.fn();
    const onCreate = vi.fn();
    render(<LabelMenu labels={labels} applied={[["1"], []]} onToggle={onToggle} onCreate={onCreate} />);
    await userEvent.click(screen.getByRole("button", { name: "Label as" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Work" }));
    expect(onToggle).toHaveBeenCalledWith("1", true);
    await userEvent.type(screen.getByLabelText("Find or create a label"), "Bills");
    await userEvent.click(screen.getByRole("button", { name: 'Create "Bills"' }));
    expect(onCreate).toHaveBeenCalledWith("Bills");
  });

  it("adds and removes rules on a label", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (_input, init) =>
      init?.method === "DELETE"
        ? new Response(null, { status: 204 })
        : new Response(JSON.stringify({ id: "9", kind: "keyword", pattern: "invoice", builtin: false, applied: 2 }), {
            status: 201,
          }),
    );
    const onRulesChange = vi.fn();
    const work = {
      ...label("1", "Work"),
      rules: [
        { id: "r1", kind: "sender" as const, pattern: "github.com", builtin: true },
        { id: "r2", kind: "keyword" as const, pattern: "bill", builtin: false },
      ],
    };
    render(<LabelForm labels={[work]} label={work} onSave={vi.fn()} onRulesChange={onRulesChange} />);
    expect(screen.queryByRole("button", { name: "Remove rule github.com" })).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText("Rule type"), "keyword");
    await userEvent.type(screen.getByLabelText("Rule value"), "invoice");
    await userEvent.click(screen.getByRole("button", { name: "Add rule" }));
    expect(await screen.findByText("Rule added, 2 message(s) labeled")).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/labels/1/rules",
      expect.objectContaining({ body: JSON.stringify({ kind: "keyword", pattern: "invoice" }) }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Remove rule bill" }));
    expect(fetchSpy).toHaveBeenCalledWith("/api/labels/1/rules/r2", expect.objectContaining({ method: "DELETE" }));
    expect(onRulesChange).toHaveBeenCalledTimes(2);
  });

  it("locks the name, color and deletion of a fixed label", () => {
    const fixed = { ...label("3", "GitHub"), system: true, color: "white" as const };
    render(<LabelForm labels={[fixed]} label={fixed} onSave={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByLabelText("Label name")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "white" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete label" })).toBeNull();
    expect(screen.getByText(/Fixed label/)).toBeInTheDocument();
  });
});
