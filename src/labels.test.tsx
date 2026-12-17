import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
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
});
const labels = [label("2", "Client", "1"), label("1", "Work")];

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
});
