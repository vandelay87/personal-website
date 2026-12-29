// @vitest-environment node
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { readBlogImageDimensions } from "./blog-image-dimensions";

const writeWebp = async (path: string, width: number, height: number) => {
  await sharp({
    create: { width, height, channels: 3, background: "#888" },
  })
    .webp()
    .toFile(path);
};

describe("readBlogImageDimensions", () => {
  let blogDir: string;

  beforeEach(async () => {
    blogDir = await mkdtemp(join(tmpdir(), "blog-images-"));
  });

  afterEach(async () => {
    await rm(blogDir, { recursive: true, force: true });
  });

  it("records the width and height of each full variant, keyed by post slug and stem", async () => {
    await mkdir(join(blogDir, "a-post"));
    await mkdir(join(blogDir, "b-post"));
    await writeWebp(join(blogDir, "a-post", "wide-full.webp"), 120, 79);
    await writeWebp(join(blogDir, "a-post", "wide-medium.webp"), 80, 53);
    await writeWebp(join(blogDir, "b-post", "tall-full.webp"), 83, 160);

    expect(await readBlogImageDimensions(blogDir)).toEqual({
      "a-post/wide": { width: 120, height: 79 },
      "b-post/tall": { width: 83, height: 160 },
    });
  });

  it("lists the entries in sorted key order so the manifest diffs cleanly", async () => {
    await mkdir(join(blogDir, "z-post"));
    await mkdir(join(blogDir, "a-post"));
    await writeWebp(join(blogDir, "z-post", "b-full.webp"), 10, 10);
    await writeWebp(join(blogDir, "z-post", "a-full.webp"), 10, 10);
    await writeWebp(join(blogDir, "a-post", "c-full.webp"), 10, 10);

    expect(Object.keys(await readBlogImageDimensions(blogDir))).toEqual([
      "a-post/c",
      "z-post/a",
      "z-post/b",
    ]);
  });
});
