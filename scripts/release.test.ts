import { describe, expect, it, vi } from "vitest";
import {
  assertAlignedVersions,
  buildChangelogArgs,
  buildCommitMessage,
  buildPublishArgs,
  buildTag,
  buildWorkspacePackages,
  compareVersions,
  computeNextVersion,
  fetchRemoteLatest,
  formatPublishResult,
  formatReleaseSummary,
  packageLatestUrl,
  parseArgs,
  restorePaths,
  selectChangelogPackage,
  sortPublishOrder,
  type PublishResult,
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

describe("compareVersions", () => {
  it("orders versions", () => {
    expect(compareVersions("0.1.0", "0.1.1")).toBeLessThan(0);
    expect(compareVersions("0.2.0", "0.1.9")).toBeGreaterThan(0);
    expect(compareVersions("1.0.0", "1.0.0")).toBe(0);
  });

  it("rejects an unparsable version", () => {
    expect(() => compareVersions("1.0", "1.0.0")).toThrow("无法解析版本号");
  });
});

describe("parseArgs", () => {
  it("returns defaults", () => {
    expect(parseArgs([])).toEqual({
      kind: "options",
      options: { help: false, dryRun: false, yes: false },
    });
  });

  it("parses flags", () => {
    expect(parseArgs(["--dry-run", "--yes"])).toEqual({
      kind: "options",
      options: { help: false, dryRun: true, yes: true },
    });
  });

  it("parses --bump", () => {
    expect(parseArgs(["--bump", "minor"])).toEqual({
      kind: "options",
      options: { help: false, dryRun: false, yes: false, bump: "minor" },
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

  it("rejects removed options", () => {
    expect(parseArgs(["--publish-only"])).toEqual({
      kind: "error",
      message: "[ERROR] 未知参数: --publish-only",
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
  it("uses the raw private field and dependency fields", () => {
    const manifests: Record<
      string,
      {
        name: string;
        version: string;
        private?: boolean;
        dependencies?: Record<string, string>;
        optionalDependencies?: Record<string, string>;
      }
    > = {
      "/repo": { name: "root", version: "0.1.0", private: true },
      "/repo/packages/editor": {
        name: "@rbs-ai/editor",
        version: "0.1.0",
        private: false,
        dependencies: { react: "^18.0.0" },
        optionalDependencies: { "@rbs-ai/utils": "workspace:*" },
      },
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
    expect(packages[1].dependencies).toEqual(["react", "@rbs-ai/utils"]);
    expect(packages[2].dependencies).toEqual([]);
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
      dependencies: [],
    });
  });

  it("rejects a package without name or version", () => {
    expect(() => buildWorkspacePackages([{ path: "/repo/pkg" }], () => ({}))).toThrow(
      "无法读取包信息",
    );
  });
});

describe("packageLatestUrl", () => {
  it("encodes scoped package names", () => {
    expect(packageLatestUrl("https://registry.npmjs.org/", "@rbs-ai/editor")).toBe(
      "https://registry.npmjs.org/%40rbs-ai%2Feditor/latest",
    );
  });
});

describe("fetchRemoteLatest", () => {
  function fetchReturning(status: number, body?: unknown): typeof fetch {
    return vi.fn(async () => ({ status, json: async () => body })) as unknown as typeof fetch;
  }

  it("returns the remote latest version", async () => {
    const fetchImpl = fetchReturning(200, { version: "0.1.0" });
    await expect(
      fetchRemoteLatest({
        registry: "https://registry.npmjs.org",
        name: "@rbs-ai/editor",
        fetchImpl,
      }),
    ).resolves.toEqual({ state: "ok", version: "0.1.0", status: 200 });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://registry.npmjs.org/%40rbs-ai%2Feditor/latest",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("reports a missing package", async () => {
    await expect(
      fetchRemoteLatest({
        registry: "https://registry.npmjs.org",
        name: "@rbs-ai/editor",
        fetchImpl: fetchReturning(404),
      }),
    ).resolves.toEqual({ state: "missing", status: 404 });
  });

  it.each([401, 403, 500])("reports HTTP %i as unknown", async (status) => {
    await expect(
      fetchRemoteLatest({
        registry: "https://registry.npmjs.org",
        name: "@rbs-ai/editor",
        fetchImpl: fetchReturning(status),
      }),
    ).resolves.toEqual({ state: "unknown", status, detail: `HTTP ${status}` });
  });

  it("rejects a response without version", async () => {
    await expect(
      fetchRemoteLatest({
        registry: "https://registry.npmjs.org",
        name: "@rbs-ai/editor",
        fetchImpl: fetchReturning(200, {}),
      }),
    ).resolves.toEqual({ state: "unknown", status: 200, detail: "响应缺少 version" });
  });

  it("reports a timeout as unknown", async () => {
    const timeoutError = Object.assign(new Error("The operation was aborted"), {
      name: "TimeoutError",
    });
    const fetchImpl = vi.fn(async () => {
      throw timeoutError;
    }) as unknown as typeof fetch;

    await expect(
      fetchRemoteLatest({
        registry: "https://registry.npmjs.org",
        name: "@rbs-ai/editor",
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
      fetchRemoteLatest({
        registry: "https://registry.npmjs.org",
        name: "@rbs-ai/editor",
        fetchImpl,
      }),
    ).resolves.toEqual({ state: "unknown", detail: "getaddrinfo ENOTFOUND" });
  });
});

function workspacePackage(
  name: string,
  dependencies: string[] = [],
  publishable = true,
): WorkspacePackage {
  return { name, version: "0.1.2", dir: `/repo/packages/${name}`, publishable, dependencies };
}

describe("sortPublishOrder", () => {
  it("publishes dependencies before dependents", () => {
    const editor = workspacePackage("@rbs-ai/editor");
    const utils = workspacePackage("@rbs-ai/utils", ["@rbs-ai/editor"]);
    const components = workspacePackage("@rbs-ai/components", ["@rbs-ai/editor"]);

    expect(sortPublishOrder([components, editor, utils]).map((pkg) => pkg.name)).toEqual([
      "@rbs-ai/editor",
      "@rbs-ai/components",
      "@rbs-ai/utils",
    ]);
  });

  it("does not loop on a dependency cycle", () => {
    const a = workspacePackage("a", ["b"]);
    const b = workspacePackage("b", ["a"]);
    const order = sortPublishOrder([a, b]);

    expect(order).toHaveLength(2);
    expect(order.map((pkg) => pkg.name).sort()).toEqual(["a", "b"]);
  });

  it("returns an empty list", () => {
    expect(sortPublishOrder([])).toEqual([]);
  });
});

describe("buildPublishArgs", () => {
  it("targets a single package", () => {
    expect(buildPublishArgs({ name: "@rbs-ai/editor" })).toEqual([
      "--filter",
      "@rbs-ai/editor",
      "publish",
      "--access",
      "public",
      "--no-git-checks",
    ]);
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
  it("prefers the editor package", () => {
    const editor = workspacePackage("@rbs-ai/editor");
    const other = workspacePackage("@rbs-ai/components");
    expect(selectChangelogPackage([other, editor])).toBe(editor);
  });

  it("falls back to the first publishable package", () => {
    const other = workspacePackage("@rbs-ai/components");
    expect(selectChangelogPackage([other])).toBe(other);
  });

  it("rejects an empty list", () => {
    expect(() => selectChangelogPackage([])).toThrow("没有可发布包");
  });
});

describe("publish result formatting", () => {
  it("formats a successful package", () => {
    const result: PublishResult = { pkg: workspacePackage("@rbs-ai/editor"), ok: true };
    expect(formatPublishResult(result, "0.1.2")).toBe("  ✔ @rbs-ai/editor@0.1.2");
  });

  it("formats a failed package", () => {
    const result: PublishResult = {
      pkg: workspacePackage("@rbs-ai/editor"),
      ok: false,
      error: "退出码 1",
    };
    expect(formatPublishResult(result, "0.1.2")).toBe("  ✖ @rbs-ai/editor@0.1.2  退出码 1");
  });

  it("summarizes a full success", () => {
    const results: PublishResult[] = [
      { pkg: workspacePackage("@rbs-ai/editor"), ok: true },
      { pkg: workspacePackage("@rbs-ai/components"), ok: true },
    ];
    expect(formatReleaseSummary("0.1.2", results)).toBe("v0.1.2：全部发布成功");
  });

  it("summarizes a partial failure", () => {
    const results: PublishResult[] = [
      { pkg: workspacePackage("@rbs-ai/editor"), ok: true },
      { pkg: workspacePackage("@rbs-ai/components"), ok: false, error: "退出码 1" },
    ];
    expect(formatReleaseSummary("0.1.2", results)).toBe("v0.1.2：发布成功 1 个，失败 1 个");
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
    expect(buildCommitMessage("0.1.2")).toBe("docs(.): publish version 0.1.2");
  });

  it("builds the tag", () => {
    expect(buildTag("0.1.2")).toBe("v0.1.2");
  });
});
