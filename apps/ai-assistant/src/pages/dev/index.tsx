import { useEffect, useRef, useState } from "react";
import { AiAssistant } from "../../export";
import styles from "./index.module.less";

/**
 * 本地调试页
 */
export function DevPage() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState("—");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const sync = () => {
      setSize(`${Math.round(host.clientWidth)} × ${Math.round(host.clientHeight)}`);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("static")) return;
    document.documentElement.classList.add("rbs-ai-static");
    return () => document.documentElement.classList.remove("rbs-ai-static");
  }, []);

  useEffect(() => {
    const state = new URLSearchParams(window.location.search).get("state");
    if (state !== "horizontal" && state !== "vertical") return;
    const timer = window.setTimeout(() => {
      document.querySelector<HTMLButtonElement>(".rbs-ai-fab")?.click();
      if (state === "vertical") {
        window.setTimeout(() => {
          document.querySelector<HTMLButtonElement>(".rbs-ai-icon-btn")?.click();
        }, 160);
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className={styles.root}>
      <section className={styles.host} ref={hostRef}>
        <div className={styles.label}>SDK 父容器 · 挂载点</div>
        <div className={styles.size}>{size}</div>
        <AiAssistant />
      </section>
      <p className={styles.hint}>
        点击右下角 AI 按钮展开；矩形切换横/竖；下划线收起。竖向可拖标题移动、拖四边/四角改大小。
      </p>
    </main>
  );
}
