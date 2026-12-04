import pkg from "../package.json";

const dependencies = Object.keys(pkg.dependencies);
const patterns = dependencies.map((name) => new RegExp(`^${name}`));

/** 判断模块是否属于外部依赖 */
export function externalDependencies(id: string): boolean {
  return patterns.some((pattern) => pattern.test(id));
}
