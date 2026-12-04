import { describe, expect, it } from "vitest";
import { toggleSelection } from "@/lib/toggle-selection";

const all = [1, 2, 3];

describe("toggleSelection", () => {
  it("isolates the clicked item when coming from All", () => {
    expect(toggleSelection(null, 2, all)).toEqual([2]);
  });
  it("adds and removes items", () => {
    expect(toggleSelection([2], 3, all)).toEqual([2, 3]);
    expect(toggleSelection([2, 3], 2, all)).toEqual([3]);
  });
  it("collapses to All when emptied or fully selected", () => {
    expect(toggleSelection([2], 2, all)).toBeNull();
    expect(toggleSelection([1, 2], 3, all)).toBeNull();
  });
  it("stays All with a single item", () => {
    expect(toggleSelection(null, 1, [1])).toBeNull();
  });
});
