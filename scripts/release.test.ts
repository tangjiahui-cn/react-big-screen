import { describe, expect, it, vi } from "vitest";
import {
  assertAlignedVersions,
  buildChangelogArgs,
  buildCommitMessage,
  buildPublishArgs,
  buildTag,
  buildWorkspacePackages,
  checkPackageVersion,
  computeNextVersion,
  formatPartialReport,
  packageVersionUrl,
  parseArgs,
  parsePublishSummary,
  restorePaths,
  selectChangelogPackage,
  selectPendingPackages,
  shouldSkipPublishOnly,
  shouldWriteReleaseArtifacts,
  summarizeReleaseState,
  type RegistryResult,
  type WorkspacePackage,
} from "./release";

describe("computeNextVersion", () => {
  it.each([
    ["0.1.0", "patch", "0.1.1"],
    ["0.1.0", "minor", "0.2.0"],
    ["0.1.0", "major", "1.0.0"],
    ["1.2.3", "patch", "1.2.4"],
    ["1.2.3", "minor", "1.3.0"],
  ] as const)("bumps %s with %s", (current, bump, expected) => {
    expect(computeNextVersion(current, bump)).toBe(expected);
  });

  it("rejects an unparsable version", () => {
    expect(() => computeNextVersion("1.2", "patch")).toThrow("无法解析版本号");
  });
});

describe("parseArgs", () => {
  it("returns defaults", () => {
    expect(parseArgs([])).toEqual({
      kind: "options",
      options: { help: false, dryRun: false, publishOnly: false, yes: false },
    });
  });

  it("parses flags", () => {
    expect(parseArgs(["--dry-run", "--publish-only", "--yes"])).toEqual({
      kind: "options",
      options: { help: false, dryRun: true, publishOnly: true, yes: true },
    });
  });

  it("parses --bump", () => {
    expect(parseArgs(["--bump", "minor"])).toEqual({
      kind: "options",
      options: { help: false, dryRun: false, publishOnly: false, yes: false, bump: "minor" },
    });
  });

  it("rejects a missing or invalid --bump value", () => {
    expect(parseArgs(["--bump"])).toEqual({
      kind: "error",
      message: "[ERROR] --bump 需要 patch、minor 或 major",
    });
    expect(parseArgs(["--bump", "huge"])).toEqual({
      kind: "error",
      message: "[ERROR] --bump 需要 patch、minor 或 major",
    });
  });

  it("rejects --publish-only with --bump", () => {
    expect(parseArgs(["--publish-only", "--bump", "patch"])).toEqual({
      kind: "error",
      message: "[ERROR] --publish-only 不能与 --bump 同时使用",
    });
  });

  it("rejects unknown options", () => {
    expect(parseArgs(["--force"])).toEqual({ kind: "error", message: "[ERROR] 未知参数: --force" });
  });

  it("returns help", () => {
    expect(parseArgs(["--help"])).toEqual({ kind: "help" });
  });
});

describe("assertAlignedVersions", () => {
  it("returns the shared version", () => {
    expect(
      assertAlignedVersions([
        { name: "root", version: "0.1.0" },
        { name: "editor", version: "0.1.0" },
      ]),
    ).toBe("0.1.0");
  });

  it("rejects mismatched versions", () => {
    expect(() =>
      assertAlignedVersions([
        { name: "root", version: "0.1.0" },
        { name: "editor", version: "0.2.0" },
      ]),
    ).toThrow("workspace 包版本不一致");
  });

  it("rejects an empty workspace", () => {
    expect(() => assertAlignedVersions([])).toThrow("workspace 中没有包");
  });
});

describe("buildWorkspacePackages", () => {
  it("uses the raw private field", () => {
    const manifests: Record<string, { name: string; version: string; private?: boolean }> = {
      "/repo": { name: "root", version: "0.1.0", private: true },
      "/repo/packages/editor": { name: "@rbs-ai/editor", version: "0.1.0", private: false },
      "/repo/packages/plain": { name: "plain", version: "0.1.0" },
    };
    const packages = buildWorkspacePackages(
      Object.keys(manifests).map((path) => ({ path })),
      (dir) => manifests[dir],
    );

    expect(packages.map((pkg) => [pkg.name, pkg.publishable])).toEqual([
      ["root", false],
      ["@rbs-ai/editor", true],
      ["plain", false],
    ]);
  });

  it("prefers the raw manifest over the listing", () => {
    const packages = buildWorkspacePackages(
      [{ name: "stale", version: "0.0.1", path: "/repo/pkg" }],
      () => ({
        name: "@rbs-ai/editor",
        version: "0.1.0",
        private: false,
      }),
    );

    expect(packages[0]).toEqual({
      name: "@rbs-ai/editor",
      version: "0.1.0",
      dir: "/repo/pkg",
      publishable: true,
    });
  });

  it("rejects a package without name or version", () => {
    expect(() => buildWorkspacePackages([{ path: "/repo/pkg" }], () => ({}))).toThrow(
      "无法读取包信息",
    );
  });
});

describe("packageVersionUrl", () => {
  it("encodes scoped package names", () => {
    expect(packageVersionUrl("https://registry.npmjs.org/", "@rbs-ai/editor", "0.1.1")).toBe(
      "https://registry.npmjs.org/%40rbs-ai%2Feditor/0.1.1",
    );
  });
});

describe("checkPackageVersion", () => {
  function fetchReturning(status: number): typeof fetch {
    return vi.fn(async () => ({ status })) as unknown as typeof fetch;
  }

  it("reports a published version", async () => {
    const fetchImpl = fetchReturning(200);
    await expect(
      checkPackageVersion({
        registry: "https://registry.npmjs.org",
        name: "@rbs-ai/editor",
        version: "0.1.1",
        fetchImpl,
      }),
    ).resolves.toEqual({ state: "published", status: 200 });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://registry.npmjs.org/%40rbs-ai%2Feditor/0.1.1",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("reports a missing version", async () => {
    await expect(
      checkPackageVersion({
        registry: "https://registry.npmjs.org",
        name: "@rbs-ai/editor",
        version: "0.1.1",
        fetchImpl: fetchReturning(404),
      }),
    ).resolves.toEqual({ state: "missing", status: 404 });
  });

  it.each([401, 403, 500])("reports HTTP %i as unknown", async (status) => {
    await expect(
      checkPackageVersion({
        registry: "https://registry.npmjs.org",
        name: "@rbs-ai/editor",
        version: "0.1.1",
        fetchImpl: fetchReturning(status),
      }),
    ).resolves.toEqual({ state: "unknown", status, detail: `HTTP ${status}` });
  });

  it("reports a timeout as unknown", async () => {
    const timeoutError = Object.assign(new Error("The operation was aborted"), {
      name: "TimeoutError",
    });
    const fetchImpl = vi.fn(async () => {
      throw timeoutError;
    }) as unknown as typeof fetch;

    await expect(
      checkPackageVersion({
        registry: "https://registry.npmjs.org",
        name: "@rbs-ai/editor",
        version: "0.1.1",
        fetchImpl,
        timeoutMs: 5000,
      }),
    ).resolves.toEqual({ state: "unknown", detail: "请求超时（5000ms）" });
  });

  it("reports a network error as unknown", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("getaddrinfo ENOTFOUND");
    }) as unknown as typeof fetch;

    await expect(
      checkPackageVersion({
        registry: "https://registry.npmjs.org",
        name: "@rbs-ai/editor",
        version: "0.1.1",
        fetchImpl,
      }),
    ).resolves.toEqual({ state: "unknown", detail: "getaddrinfo ENOTFOUND" });
  });
});

describe("summarizeReleaseState", () => {
  it("returns complete when every package is published", () => {
    expect(summarizeReleaseState([{ state: "published" }, { state: "published" }])).toBe(
      "complete",
    );
  });

  it("returns resume when part of the packages are published", () => {
    expect(summarizeReleaseState([{ state: "published" }, { state: "missing" }])).toBe("resume");
  });

  it("returns new when no package is published", () => {
    expect(summarizeReleaseState([{ state: "missing" }, { state: "missing" }])).toBe("new");
  });

  it("returns unknown for unknown or empty results", () => {
    expect(summarizeReleaseState([{ state: "published" }, { state: "unknown" }])).toBe("unknown");
    expect(summarizeReleaseState([])).toBe("unknown");
  });
});

describe("buildPublishArgs", () => {
  it("filters the explicit pending packages", () => {
    const args = buildPublishArgs([{ name: "@rbs-ai/editor" }, { name: "@rbs-ai/components" }]);

    expect(args).toEqual([
      "-r",
      "publish",
      "--access",
      "public",
      "--no-git-checks",
      "--report-summary",
      "--filter",
      "@rbs-ai/editor",
      "--filter",
      "@rbs-ai/components",
    ]);
    expect(args).not.toContain("--force");
  });
});

describe("buildChangelogArgs", () => {
  it("writes the root changelog with the editor version", () => {
    expect(buildChangelogArgs("/repo/packages/editor/package.json", "/repo/CHANGELOG.md")).toEqual([
      "exec",
      "conventional-changelog",
      "-p",
      "angular",
      "-k",
      "/repo/packages/editor/package.json",
      "-u",
      "-r",
      "0",
      "-i",
      "/repo/CHANGELOG.md",
      "-s",
    ]);
  });
});

describe("selectChangelogPackage", () => {
  const editor: WorkspacePackage = {
    name: "@rbs-ai/editor",
    version: "0.1.0",
    dir: "/repo/packages/editor",
    publishable: true,
  };
  const other: WorkspacePackage = {
    name: "@rbs-ai/components",
    version: "0.1.0",
    dir: "/repo/packages/components",
    publishable: true,
  };

  it("prefers the editor package", () => {
    expect(selectChangelogPackage([other, editor])).toBe(editor);
  });

  it("falls back to the first publishable package", () => {
    expect(selectChangelogPackage([other])).toBe(other);
  });

  it("rejects an empty list", () => {
    expect(() => selectChangelogPackage([])).toThrow("没有可发布包");
  });
});

describe("parsePublishSummary", () => {
  it("parses published packages", () => {
    expect(
      parsePublishSummary(
        JSON.stringify({ publishedPackages: [{ name: "@rbs-ai/editor", version: "0.1.1" }] }),
      ),
    ).toEqual([{ name: "@rbs-ai/editor", version: "0.1.1" }]);
  });

  it("treats an empty summary as no packages", () => {
    expect(parsePublishSummary(JSON.stringify({ publishedPackages: [] }))).toEqual([]);
    expect(parsePublishSummary(JSON.stringify({}))).toEqual([]);
  });

  it("rejects malformed JSON", () => {
    expect(() => parsePublishSummary("{")).toThrow();
  });
});

describe("restorePaths", () => {
  it("restores index and worktree for the given paths", () => {
    const run = vi.fn();
    restorePaths(["package.json", "CHANGELOG.md"], run, "/repo");

    expect(run).toHaveBeenCalledWith(
      "git",
      ["restore", "--source=HEAD", "--staged", "--worktree", "--", "package.json", "CHANGELOG.md"],
      "/repo",
    );
  });

  it("does nothing without paths", () => {
    const run = vi.fn();
    restorePaths([], run, "/repo");
    expect(run).not.toHaveBeenCalled();
  });
});

describe("release metadata", () => {
  it("builds the commit message", () => {
    expect(buildCommitMessage("0.1.1")).toBe("docs(.): publish version 0.1.1");
  });

  it("builds the tag", () => {
    expect(buildTag("0.1.1")).toBe("v0.1.1");
  });
});

describe("selectPendingPackages", () => {
  const editor: WorkspacePackage = {
    name: "@rbs-ai/editor",
    version: "0.1.1",
    dir: "/repo/packages/editor",
    publishable: true,
  };
  const components: WorkspacePackage = {
    name: "@rbs-ai/components",
    version: "0.1.1",
    dir: "/repo/packages/components",
    publishable: true,
  };
  const results: RegistryResult[] = [
    { pkg: editor, state: "published", status: 200 },
    { pkg: components, state: "missing", status: 404 },
  ];

  it("returns only the missing packages for resume", () => {
    expect(selectPendingPackages("resume", results, [editor, components])).toEqual([components]);
  });

  it.each(["complete", "new"] as const)("returns every publishable package for %s", (state) => {
    expect(selectPendingPackages(state, results, [editor, components])).toEqual([
      editor,
      components,
    ]);
  });

  it("returns no packages for unknown", () => {
    expect(selectPendingPackages("unknown", results, [editor, components])).toEqual([]);
  });
});

describe("shouldWriteReleaseArtifacts", () => {
  it.each([
    ["complete", false, false, true],
    ["complete", true, false, false],
    ["new", false, false, true],
    ["new", false, true, false],
    ["new", true, false, false],
    ["resume", false, true, false],
  ] as const)("%s publishOnly=%s tagExists=%s", (state, publishOnly, tagExists, expected) => {
    expect(shouldWriteReleaseArtifacts(state, publishOnly, tagExists)).toBe(expected);
  });
});

describe("shouldSkipPublishOnly", () => {
  it("skips only when the current version is complete", () => {
    expect(shouldSkipPublishOnly("complete", true)).toBe(true);
    expect(shouldSkipPublishOnly("complete", false)).toBe(false);
    expect(shouldSkipPublishOnly("resume", true)).toBe(false);
    expect(shouldSkipPublishOnly("new", true)).toBe(false);
  });
});

describe("formatPartialReport", () => {
  const editor: WorkspacePackage = {
    name: "@rbs-ai/editor",
    version: "0.1.1",
    dir: "/repo/packages/editor",
    publishable: true,
  };
  const components: WorkspacePackage = {
    name: "@rbs-ai/components",
    version: "0.1.1",
    dir: "/repo/packages/components",
    publishable: true,
  };

  it("lists published and pending packages", () => {
    expect(formatPartialReport("0.1.1", [editor], [components])).toEqual([
      "发布未完成",
      "  版本      0.1.1",
      "  已发布    @rbs-ai/editor@0.1.1",
      "  未发布    @rbs-ai/components@0.1.1",
      "  续发      pnpm release --publish-only",
    ]);
  });

  it("omits the resume hint without pending packages", () => {
    expect(formatPartialReport("0.1.1", [editor], [])).toEqual([
      "发布未完成",
      "  版本      0.1.1",
      "  已发布    @rbs-ai/editor@0.1.1",
      "  未发布    无",
    ]);
  });
});
