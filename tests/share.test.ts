import { afterEach, describe, expect, it, vi } from "vitest";
import { shareFonts } from "@/components/share/fonts";

afterEach(() => vi.unstubAllGlobals());

describe("the fonts of a share image", () => {
  it("keep the reason when they cannot be fetched", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    expect(await shareFonts(["祭り"])).toEqual({ missing: "Error: 503 from fonts.googleapis.com" });
  });
});
