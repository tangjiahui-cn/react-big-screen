import "dotenv/config";

export interface Env {
  DB_HOST: string;
  DB_PORT: number;
  DB_USERNAME: string;
  DB_PASSWORD: string;
  DB_DATABASE: string;
  PORT: number;
}

const REQUIRED_KEYS = [
  "DB_HOST",
  "DB_PORT",
  "DB_USERNAME",
  "DB_PASSWORD",
  "DB_DATABASE",
  "PORT",
] as const;

function parsePort(value: string | undefined, name: string): number {
  const port = Number(value);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`${name} 必须是正整数`);
  }
  return port;
}

function readEnv(): Env {
  const missing = REQUIRED_KEYS.filter((key) => process.env[key] === undefined);
  if (missing.length > 0) {
    throw new Error(`缺少环境变量：${missing.join(", ")}`);
  }

  return {
    DB_HOST: process.env.DB_HOST as string,
    DB_PORT: parsePort(process.env.DB_PORT, "DB_PORT"),
    DB_USERNAME: process.env.DB_USERNAME as string,
    DB_PASSWORD: process.env.DB_PASSWORD as string,
    DB_DATABASE: process.env.DB_DATABASE as string,
    PORT: parsePort(process.env.PORT, "PORT"),
  };
}

export const env = readEnv();
