import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import inquirer from "inquirer";

const ROOT_DIR = resolve(fileURLToPath(new URL("..", import.meta.url)));
const REGISTRY_TIMEOUT_MS = 5000;
const PUBLISH_SUMMARY_FILE = "pnpm-publish-summary.json";
const CHANGELOG_FILE = "CHANGELOG.md";

export type BumpKind = "patch" | "minor" | "major";
export type RegistryState = "published" | "missing" | "unknown";
export type ReleaseState = "complete" | "resume" | "new" | "unknown";

/** 发布命令的已解析选项 */
export interface ReleaseOptions {
  help: boolean;
  dryRun: boolean;
  publishOnly: boolean;
  yes: boolean;
  bump?: BumpKind;
}

export type ParsedArgs =
  | { kind: "help" }
  | { kind: "error"; message: string }
  | { kind: "options"; options: ReleaseOptions };

/** workspace 包信息 */
export interface WorkspacePackage {
  name: string;
  version: string;
  dir: string;
  publishable: boolean;
}

/** 单个包的 registry 查询结果 */
export interface RegistryResult {
  pkg: WorkspacePackage;
  state: RegistryState;
  status?: number;
  detail?: string;
}

/** pnpm ls 输出的包条目 */
export interface WorkspaceListingEntry {
  name?: string;
  version?: string;
  path: string;
  private?: boolean;
}

/** pnpm publish summary 中的包 */
export interface PublishedPackage {
  name: string;
  version: string;
}

export const USAGE = [
  "Usage: pnpm release [options]",
  "",
  "Options:",
  "  --bump <patch|minor|major>  指定版本范围，跳过交互选择",
  "  --publish-only              只补发当前版本未发布的包",
  "  --dry-run                   只输出发布计划，不修改文件",
  "  --yes                       跳过确认",
  "  -h, --help                  显示帮助",
].join("\n");

/** 解析发布命令参数 */
export function parseArgs(argv: string[]): ParsedArgs {
  const options: ReleaseOptions = {
    help: false,
    dryRun: false,
    publishOnly: false,
    yes: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    switch (arg) {
      case "-h":
      case "--help":
        options.help = true;
        break;
      case "--dry-run":
        options.dryRun = true;
        break;
      case "--publish-only":
        options.publishOnly = true;
        break;
      case "--yes":
        options.yes = true;
        break;
      case "--bump": {
        const value = argv[index + 1];
        if (!isBumpKind(value)) {
          return { kind: "error", message: "[ERROR] --bump 需要 patch、minor 或 major" };
        }
        options.bump = value;
        index += 1;
        break;
      }
      default:
        return { kind: "error", message: `[ERROR] 未知参数: ${arg}` };
    }
  }

  if (options.publishOnly && options.bump) {
    return { kind: "error", message: "[ERROR] --publish-only 不能与 --bump 同时使用" };
  }

  if (options.help) {
    return { kind: "help" };
  }

  return { kind: "options", options };
}

function isBumpKind(value: string | undefined): value is BumpKind {
  return value === "patch" || value === "minor" || value === "major";
}

const VERSION_PATTERN = /^(\d+)\.(\d+)\.(\d+)$/;

/** 计算下一版本号 */
export function computeNextVersion(current: string, bump: BumpKind): string {
  const match = VERSION_PATTERN.exec(current);
  if (!match) {
    throw new Error(`无法解析版本号: ${current}`);
  }

  let major = Number(match[1]);
  let minor = Number(match[2]);
  let patch = Number(match[3]);

  if (bump === "major") {
    major += 1;
    minor = 0;
    patch = 0;
  } else if (bump === "minor") {
    minor += 1;
    patch = 0;
  } else {
    patch += 1;
  }

  return `${major}.${minor}.${patch}`;
}

/** 校验所有包版本一致并返回该版本 */
export function assertAlignedVersions(packages: Array<{ name: string; version: string }>): string {
  if (packages.length === 0) {
    throw new Error("workspace 中没有包");
  }

  const [baseline] = packages;
  const mismatch = packages.find((pkg) => pkg.version !== baseline.version);

  if (mismatch) {
    throw new Error(
      `workspace 包版本不一致: ${baseline.name}@${baseline.version}, ${mismatch.name}@${mismatch.version}`,
    );
  }

  return baseline.version;
}

/** 从 pnpm ls 条目与原始 package.json 构建包信息 */
export function buildWorkspacePackages(
  entries: WorkspaceListingEntry[],
  readManifest: (dir: string) => { name?: unknown; version?: unknown; private?: unknown },
): WorkspacePackage[] {
  return entries.map((entry) => {
    const manifest = readManifest(entry.path);
    const name = typeof manifest.name === "string" ? manifest.name : entry.name;
    const version = typeof manifest.version === "string" ? manifest.version : entry.version;

    if (!name || !version) {
      throw new Error(`无法读取包信息: ${entry.path}`);
    }

    return {
      name,
      version,
      dir: entry.path,
      publishable: manifest.private === false,
    };
  });
}

/** 生成 registry 版本查询地址 */
export function packageVersionUrl(registry: string, name: string, version: string): string {
  const base = registry.replace(/\/+$/, "");
  return `${base}/${encodeURIComponent(name)}/${encodeURIComponent(version)}`;
}

export interface CheckPackageVersionOptions {
  registry: string;
  name: string;
  version: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/** 查询单个包版本在 registry 上的状态 */
export async function checkPackageVersion(
  options: CheckPackageVersionOptions,
): Promise<Omit<RegistryResult, "pkg">> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? REGISTRY_TIMEOUT_MS;

  try {
    const response = await fetchImpl(
      packageVersionUrl(options.registry, options.name, options.version),
      {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
      },
    );

    if (response.status === 200) {
      return { state: "published", status: 200 };
    }
    if (response.status === 404) {
      return { state: "missing", status: 404 };
    }
    return { state: "unknown", status: response.status, detail: `HTTP ${response.status}` };
  } catch (error) {
    const errorName = error instanceof Error ? error.name : "";
    const detail = error instanceof Error ? error.message : String(error);

    if (errorName === "TimeoutError" || errorName === "AbortError") {
      return { state: "unknown", detail: `请求超时（${timeoutMs}ms）` };
    }
    return { state: "unknown", detail };
  }
}

/** 根据 registry 结果判断发布状态 */
export function summarizeReleaseState(results: Array<{ state: RegistryState }>): ReleaseState {
  if (results.length === 0 || results.some((result) => result.state === "unknown")) {
    return "unknown";
  }

  const published = results.filter((result) => result.state === "published").length;

  if (published === 0) {
    return "new";
  }
  if (published === results.length) {
    return "complete";
  }
  return "resume";
}

/** 选择本次需要发布的包 */
export function selectPendingPackages(
  state: ReleaseState,
  results: RegistryResult[],
  publishable: WorkspacePackage[],
): WorkspacePackage[] {
  if (state === "resume") {
    return results.filter((result) => result.state === "missing").map((result) => result.pkg);
  }
  return state === "unknown" ? [] : publishable;
}

/** 判断本次是否需要生成 CHANGELOG 与 commit/tag */
export function shouldWriteReleaseArtifacts(
  state: ReleaseState,
  publishOnly: boolean,
  tagAlreadyExists: boolean,
): boolean {
  if (publishOnly || state === "resume") {
    return false;
  }
  if (state === "complete") {
    return true;
  }
  return state === "new" && !tagAlreadyExists;
}

/** 判断 --publish-only 是否无事可做 */
export function shouldSkipPublishOnly(state: ReleaseState, publishOnly: boolean): boolean {
  return publishOnly && state === "complete";
}

/** 生成递归发布参数 */
export function buildPublishArgs(pending: Array<{ name: string }>): string[] {
  return [
    "-r",
    "publish",
    "--access",
    "public",
    "--no-git-checks",
    "--report-summary",
    ...pending.flatMap((pkg) => ["--filter", pkg.name]),
  ];
}

/** 生成根 CHANGELOG 参数 */
export function buildChangelogArgs(pkgJsonPath: string, changelogPath: string): string[] {
  return [
    "exec",
    "conventional-changelog",
    "-p",
    "angular",
    "-k",
    pkgJsonPath,
    "-u",
    "-r",
    "0",
    "-i",
    changelogPath,
    "-s",
  ];
}

/** 选择用于 CHANGELOG 版本号的包 */
export function selectChangelogPackage(packages: WorkspacePackage[]): WorkspacePackage {
  const selected = packages.find((pkg) => pkg.name === "@rbs-ai/editor") ?? packages[0];

  if (!selected) {
    throw new Error("没有可发布包，无法生成 CHANGELOG");
  }

  return selected;
}

/** 解析 pnpm publish summary */
export function parsePublishSummary(raw: string): PublishedPackage[] {
  const parsed = JSON.parse(raw) as { publishedPackages?: unknown };
  if (!Array.isArray(parsed.publishedPackages)) {
    return [];
  }

  return parsed.publishedPackages.flatMap((item) => {
    if (typeof item !== "object" || item === null) {
      return [];
    }

    const { name, version } = item as { name?: unknown; version?: unknown };
    return typeof name === "string" && typeof version === "string" ? [{ name, version }] : [];
  });
}

export type RunCommand = (command: string, args: string[], cwd?: string) => void;

/** 将路径恢复到 HEAD 状态 */
export function restorePaths(paths: string[], run: RunCommand, cwd: string): void {
  if (paths.length === 0) {
    return;
  }

  run("git", ["restore", "--source=HEAD", "--staged", "--worktree", "--", ...paths], cwd);
}

/** 生成 release commit 信息 */
export function buildCommitMessage(version: string): string {
  return `docs(.): publish version ${version}`;
}

/** 生成 release tag */
export function buildTag(version: string): string {
  return `v${version}`;
}

class ReleaseError extends Error {}

function exec(command: string, args: string[], cwd = ROOT_DIR): string {
  return execFileSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function runInherit(command: string, args: string[], cwd = ROOT_DIR): void {
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} 退出码 ${result.status}`);
  }
}

function loadWorkspacePackages(rootDir: string): WorkspacePackage[] {
  const raw = exec("pnpm", ["ls", "-r", "--depth", "-1", "--json"], rootDir);
  const entries = JSON.parse(raw) as WorkspaceListingEntry[];

  return buildWorkspacePackages(entries, (dir) =>
    JSON.parse(readFileSync(join(dir, "package.json"), "utf8")),
  );
}

function getVersionPaths(packages: WorkspacePackage[]): string[] {
  return [
    ...packages.map((pkg) => relative(ROOT_DIR, join(pkg.dir, "package.json"))),
    "pnpm-lock.yaml",
    CHANGELOG_FILE,
  ];
}

function ensureCleanWorktree(): void {
  if (exec("git", ["status", "--porcelain"])) {
    throw new ReleaseError("工作区不干净，请先提交或清理改动");
  }
}

function ensureNpmLogin(): string {
  const result = spawnSync("npm", ["whoami"], {
    cwd: ROOT_DIR,
    encoding: "utf8",
    timeout: REGISTRY_TIMEOUT_MS,
  });

  if (result.error) {
    if (/timeout|ETIMEDOUT/i.test(result.error.message)) {
      throw new ReleaseError(`npm whoami 超时（${REGISTRY_TIMEOUT_MS}ms），请检查网络`);
    }
    throw new ReleaseError(`npm whoami 失败: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new ReleaseError(`npm 未登录: ${(result.stderr || "").trim()}`);
  }

  return (result.stdout || "").trim();
}

function getRegistry(): string {
  return exec("npm", ["config", "get", "registry"]);
}

function tagExists(version: string): boolean {
  const result = spawnSync(
    "git",
    ["rev-parse", "-q", "--verify", `refs/tags/${buildTag(version)}`],
    {
      cwd: ROOT_DIR,
    },
  );
  return result.status === 0;
}

function currentBranch(): string {
  try {
    return exec("git", ["rev-parse", "--abbrev-ref", "HEAD"]);
  } catch {
    return "";
  }
}

function createSpinner(text: string): { stop: () => void } {
  if (!process.stdout.isTTY) {
    return { stop: () => undefined };
  }

  const frames = ["-", "\\", "|", "/"];
  let frame = 0;
  const tick = () => {
    process.stdout.write(`\r${frames[frame]} ${text}`);
    frame = (frame + 1) % frames.length;
  };

  tick();
  const timer = setInterval(tick, 80);

  return {
    stop() {
      clearInterval(timer);
      process.stdout.write("\r\x1b[K");
    },
  };
}

async function checkRegistry(
  packages: WorkspacePackage[],
  version: string,
  registry: string,
  phase: "preflight" | "verify" = "preflight",
): Promise<RegistryResult[]> {
  const results: RegistryResult[] = [];

  for (const pkg of packages) {
    const spinner = createSpinner(`检查 ${pkg.name}@${version}`);
    const result = await checkPackageVersion({ registry, name: pkg.name, version });
    spinner.stop();

    if (result.state === "unknown") {
      console.error(`✖ ${pkg.name}@${version} ${result.detail ?? ""}`.trim());
      throw new ReleaseError(
        phase === "preflight"
          ? "registry 状态未知，未做任何修改。请更换网络环境后重试"
          : "发布后 registry 校验超时，请恢复网络后手动确认",
      );
    }

    console.log(
      `  ${result.state === "published" ? "✔" : "✖"} ${pkg.name}@${version} ${
        result.state === "published" ? "已发布" : "待发布"
      }`,
    );
    results.push({ pkg, ...result });
  }

  return results;
}

async function chooseBump(current: string): Promise<BumpKind> {
  const choices = (["patch", "minor", "major"] as BumpKind[]).map((bump) => ({
    name: `${bump} (${computeNextVersion(current, bump)})`,
    value: bump,
  }));

  const answer = await inquirer.prompt<{ bump: BumpKind }>([
    {
      type: "list",
      name: "bump",
      message: `选择版本（当前 ${current}）`,
      choices,
    },
  ]);

  return answer.bump;
}

async function confirmRelease(message: string, yes: boolean): Promise<boolean> {
  if (yes) {
    return true;
  }

  const answer = await inquirer.prompt<{ ok: boolean }>([
    { type: "confirm", name: "ok", message, default: true },
  ]);

  return answer.ok;
}

function formatPackages(packages: WorkspacePackage[], version: string): string {
  return packages.map((pkg) => `${pkg.name}@${version}`).join(", ") || "无";
}

function printPlan(params: {
  state: ReleaseState;
  publishOnly: boolean;
  currentVersion: string;
  targetVersion: string;
  packages: WorkspacePackage[];
  pending: WorkspacePackage[];
  published: WorkspacePackage[];
  needsArtifacts: boolean;
}): void {
  const status = params.state === "resume" ? "继续发布" : "待发布";
  const versionLine =
    params.state === "complete"
      ? `${params.currentVersion} -> ${params.targetVersion}`
      : params.targetVersion;

  console.log(`ℹ 发布状态: ${status}`);
  console.log(`  版本      ${versionLine}`);

  if (params.state === "resume") {
    console.log(`  已发布    ${formatPackages(params.published, params.targetVersion)}`);
  }

  console.log(`  待发布    ${formatPackages(params.pending, params.targetVersion)}`);

  if (params.state !== "resume") {
    console.log(
      `  仅同步    ${params.packages
        .filter((pkg) => !pkg.publishable)
        .map((pkg) => pkg.name)
        .join(", ")}`,
    );
  }

  if (params.needsArtifacts) {
    console.log(`  changelog ${CHANGELOG_FILE}`);
    console.log(`  tag       ${buildTag(params.targetVersion)}`);
  } else if (params.publishOnly || params.state === "resume") {
    console.log("  changelog 不重新生成");
    console.log("  git       不重新提交、不重新打 tag");
  } else {
    console.log("  changelog 复用已有 tag，不重新生成");
    console.log("  git       不重新提交、不重新打 tag");
  }
}

/** 生成部分发布失败的输出 */
export function formatPartialReport(
  version: string,
  published: WorkspacePackage[],
  pending: WorkspacePackage[],
): string[] {
  const lines = [
    "发布未完成",
    `  版本      ${version}`,
    `  已发布    ${formatPackages(published, version)}`,
    `  未发布    ${formatPackages(pending, version)}`,
  ];

  if (pending.length > 0) {
    lines.push("  续发      pnpm release --publish-only");
  }

  return lines;
}

function printPartial(
  version: string,
  published: WorkspacePackage[],
  pending: WorkspacePackage[],
): void {
  console.error(formatPartialReport(version, published, pending).join("\n"));
}

async function publishPending(
  pending: WorkspacePackage[],
  version: string,
  registry: string,
): Promise<void> {
  const summaryPath = join(ROOT_DIR, PUBLISH_SUMMARY_FILE);
  let commandError: Error | undefined;

  try {
    runInherit("pnpm", buildPublishArgs(pending));
  } catch (error) {
    commandError = error instanceof Error ? error : new Error(String(error));
  }

  try {
    const results = await checkRegistry(pending, version, registry, "verify");
    const published = results
      .filter((result) => result.state === "published")
      .map((result) => result.pkg);
    const missing = results
      .filter((result) => result.state !== "published")
      .map((result) => result.pkg);

    if (commandError) {
      if (missing.length === 0) {
        console.error(`! pnpm publish 退出异常，但所有包已上线: ${commandError.message}`);
        return;
      }
      printPartial(version, published, missing);
      throw new ReleaseError("发布未完成");
    }

    if (missing.length > 0) {
      printPartial(version, published, missing);
      throw new ReleaseError("发布后校验失败");
    }

    const summary = existsSync(summaryPath)
      ? parsePublishSummary(readFileSync(summaryPath, "utf8"))
      : [];

    if (summary.length === 0) {
      throw new ReleaseError("没有新包被发布，目标版本可能已存在");
    }
    if (summary.length < pending.length) {
      throw new ReleaseError(
        `本次实际发布 ${summary.length} 个包，少于待发布 ${pending.length} 个`,
      );
    }
  } finally {
    rmSync(summaryPath, { force: true });
  }
}

async function offerPush(version: string, yes: boolean): Promise<void> {
  if (yes) {
    return;
  }

  const branch = currentBranch();
  if (!branch || branch === "HEAD") {
    return;
  }

  const answer = await inquirer.prompt<{ push: boolean }>([
    {
      type: "confirm",
      name: "push",
      message: `推送 commit 和 tag 到 origin/${branch}？`,
      default: false,
    },
  ]);

  if (!answer.push) {
    return;
  }

  try {
    runInherit("git", ["push", "origin", branch]);
    runInherit("git", ["push", "origin", buildTag(version)]);
  } catch (error) {
    console.error(
      `! push 失败，发布已完成: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

/** 执行发布命令并返回退出码 */
export async function runRelease(argv: string[]): Promise<number> {
  const parsed = parseArgs(argv);

  if (parsed.kind === "help") {
    console.log(USAGE);
    return 0;
  }
  if (parsed.kind === "error") {
    console.error(parsed.message);
    console.error("");
    console.error(USAGE);
    return 1;
  }

  const options = parsed.options;

  try {
    const packages = loadWorkspacePackages(ROOT_DIR);
    const currentVersion = assertAlignedVersions(packages);
    const publishable = packages.filter((pkg) => pkg.publishable);

    if (publishable.length === 0) {
      throw new ReleaseError("没有 private === false 的可发布包");
    }

    if (!options.dryRun) {
      ensureCleanWorktree();
      console.log(`✔ npm 已登录: ${ensureNpmLogin()}`);
    }

    const registry = getRegistry();
    console.log(`✔ registry: ${registry}`);

    const results = await checkRegistry(publishable, currentVersion, registry);
    const state = summarizeReleaseState(results);

    if (state === "unknown") {
      throw new ReleaseError("registry 状态未知，未做任何修改");
    }

    let targetVersion = currentVersion;
    const pending = selectPendingPackages(state, results, publishable);

    if (state === "complete") {
      if (shouldSkipPublishOnly(state, options.publishOnly)) {
        console.log("ℹ 所有包已发布，无需补发");
        return 0;
      }

      const bump = options.bump ?? (await chooseBump(currentVersion));
      targetVersion = computeNextVersion(currentVersion, bump);

      if (tagExists(targetVersion)) {
        throw new ReleaseError(`tag ${buildTag(targetVersion)} 已存在`);
      }

      console.log(`ℹ 当前版本 ${currentVersion} 已完成，目标版本 ${targetVersion}`);
    } else if (state === "resume") {
      console.log("ℹ 发布状态: 继续发布");
    } else {
      console.log("ℹ 发布状态: 待发布");
    }

    const needsArtifacts = shouldWriteReleaseArtifacts(
      state,
      options.publishOnly,
      tagExists(targetVersion),
    );

    printPlan({
      state,
      publishOnly: options.publishOnly,
      currentVersion,
      targetVersion,
      packages,
      pending,
      published: results
        .filter((result) => result.state === "published")
        .map((result) => result.pkg),
      needsArtifacts,
    });

    if (pending.length === 0) {
      console.log("ℹ 没有待发布包");
      return 0;
    }
    if (options.dryRun) {
      console.log("ℹ dry-run，未执行任何修改");
      return 0;
    }
    if (!(await confirmRelease("是否继续？", options.yes))) {
      console.log("已取消");
      return 0;
    }

    const versionPaths = getVersionPaths(packages);
    let bumped = false;
    let committed = false;
    let artifactsStarted = false;

    try {
      if (state === "complete") {
        bumped = true;
        exec("pnpm", ["version", "-r", targetVersion]);
        const updatedVersion = assertAlignedVersions(loadWorkspacePackages(ROOT_DIR));
        if (updatedVersion !== targetVersion) {
          throw new Error(`版本更新失败: ${updatedVersion}`);
        }
        console.log(`✔ 版本已更新 ${targetVersion}`);
      }

      runInherit("pnpm", ["exec", "turbo", "run", "build"]);

      if (needsArtifacts) {
        artifactsStarted = true;
        const changelogPkg = selectChangelogPackage(publishable);
        exec(
          "pnpm",
          buildChangelogArgs(
            join(changelogPkg.dir, "package.json"),
            join(ROOT_DIR, CHANGELOG_FILE),
          ),
        );
        console.log("✔ CHANGELOG 已更新");

        exec("git", ["add", "-A"]);
        runInherit("git", ["commit", "-m", buildCommitMessage(targetVersion)]);
        committed = true;

        try {
          exec("git", ["tag", buildTag(targetVersion)]);
        } catch {
          throw new ReleaseError(
            `tag 创建失败，commit 已保留，请手动执行 git tag ${buildTag(targetVersion)}`,
          );
        }
        console.log(`✔ 已提交并打 tag ${buildTag(targetVersion)}`);
      }

      await publishPending(pending, targetVersion, registry);
    } catch (error) {
      if (!committed && (bumped || artifactsStarted)) {
        restorePaths(
          versionPaths,
          (command, args, cwd) => {
            exec(command, args, cwd);
          },
          ROOT_DIR,
        );
        console.error("✖ 已恢复本次改动，未提交、未打 tag、未发布");
      }
      throw error;
    }

    console.log("\n完成");
    console.log(`  版本      ${targetVersion}`);
    console.log(`  已发布    ${formatPackages(pending, targetVersion)}`);
    if (needsArtifacts) {
      console.log(`  tag       ${buildTag(targetVersion)}`);
    }

    await offerPush(targetVersion, options.yes);
    return 0;
  } catch (error) {
    console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runRelease(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    });
}
