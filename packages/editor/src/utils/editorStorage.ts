/**
 * 编辑器本地存储
 *
 * @author tangjiahui
 * @date 2026/12/7
 */
import type { JsonType } from "@/engine";

/** 编辑器界面状态 */
export interface EditorUIState {
  /** 存储版本 */
  v: number;
  menuKey?: string;
  menuCollapsed?: boolean;
  attributesCollapsed?: boolean;
  /** 是否已经完成新手引导 */
  hasBeenDriven?: boolean;
}

const UI_KEY = "rbs.editor.ui";
const SAVED_JSON_KEY = "json";
const PREVIEW_JSON_KEY = "preview_json";
const LEGACY_DRIVEN_KEY = "__drivered__";
const UI_VERSION = 1;

function canUseStorage(): boolean {
  try {
    return typeof window !== "undefined" && !!window.localStorage;
  } catch {
    return false;
  }
}

function readRaw(key: string): string | null {
  if (!canUseStorage()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 存储不可用或超出配额时忽略
  }
}

function removeRaw(key: string): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // 存储不可用时忽略
  }
}

function readJSON<T>(key: string): T | undefined {
  const text = readRaw(key);
  if (!text) return undefined;
  try {
    return JSON.parse(text) as T;
  } catch {
    return undefined;
  }
}

function readUIState(): EditorUIState {
  const state = readJSON<EditorUIState>(UI_KEY);
  if (!state || typeof state !== "object") return { v: UI_VERSION };
  return { ...state, v: UI_VERSION };
}

let legacyMigrated = false;

function migrateLegacyDrivenState(): void {
  if (legacyMigrated) return;
  legacyMigrated = true;
  const driven = readRaw(LEGACY_DRIVEN_KEY);
  if (driven === null) return;
  if (driven === "1" && !readUIState().hasBeenDriven) {
    writeRaw(UI_KEY, JSON.stringify({ ...readUIState(), hasBeenDriven: true, v: UI_VERSION }));
  }
  removeRaw(LEGACY_DRIVEN_KEY);
}

/** 获取编辑器界面状态 */
export function getUI(): EditorUIState {
  migrateLegacyDrivenState();
  return readUIState();
}

/** 更新编辑器界面状态 */
export function setUI(patch: Partial<EditorUIState>): void {
  migrateLegacyDrivenState();
  writeRaw(UI_KEY, JSON.stringify({ ...readUIState(), ...patch, v: UI_VERSION }));
}

/** 读取本地保存的大屏 JSON */
export function getSavedJSON(): JsonType | undefined {
  return readJSON<JsonType>(SAVED_JSON_KEY);
}

/** 保存大屏 JSON 到本地 */
export function setSavedJSON(json: JsonType): void {
  writeRaw(SAVED_JSON_KEY, JSON.stringify(json));
}

/** 读取本地预览 JSON */
export function getPreviewJSON(): JsonType | undefined {
  return readJSON<JsonType>(PREVIEW_JSON_KEY);
}

/** 保存预览 JSON 到本地 */
export function setPreviewJSON(json: JsonType): void {
  writeRaw(PREVIEW_JSON_KEY, JSON.stringify(json));
}
