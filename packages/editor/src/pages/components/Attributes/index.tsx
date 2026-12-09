/**
 * Attributes
 *
 * @author tangjiahui
 * @date 2024/12/19
 */
import styles from "./index.module.less";
import React, { useMemo, useState } from "react";
import { useSelectedInstances } from "@/engine";
import classNames from "classnames";
import SingleInstanceAttributes from "./components/SingleInstanceAttributes";
import MultipleInstanceAttributes from "./components/MultipleInstanceAttributes";
import PageAttributes from "./components/PageAttributes";
import CollapseLane from "./components/CollapseLane";
import { getUI, setUI } from "@/utils/editorStorage";

export default function Attributes() {
  const selectedInstances = useSelectedInstances();
  const isSelected = useMemo(() => !!selectedInstances.length, [selectedInstances]);
  const isSingleInstance = useMemo(() => selectedInstances.length === 1, [selectedInstances]);
  const [collapsed, setCollapsed] = useState<boolean>(() => !!getUI().attributesCollapsed);
  const [animating, setAnimating] = useState<boolean>(false);

  function handleToggle() {
    if (animating) return;
    const nextCollapsed = !collapsed;
    setAnimating(true);
    setCollapsed(nextCollapsed);
    setUI({ attributesCollapsed: nextCollapsed });
  }

  function handleTransitionEnd(event: React.TransitionEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.propertyName !== "width") return;
    setAnimating(false);
  }

  return (
    <div className={styles.root}>
      <CollapseLane collapsed={collapsed} animating={animating} onToggle={handleToggle} />
      <div
        className={classNames(styles.attributes, collapsed && styles.attributes_collapsed)}
        onTransitionEnd={handleTransitionEnd}
      >
        <div className={styles.attributes_inner}>
          {isSelected ? (
            // 选中组件实例配置
            <>
              {/* 单实例配置 */}
              {isSingleInstance && <SingleInstanceAttributes instance={selectedInstances[0]} />}
              {/* 多实例配置 */}
              {!isSingleInstance && <MultipleInstanceAttributes instances={selectedInstances} />}
            </>
          ) : (
            // 默认页面配置
            <PageAttributes />
          )}
        </div>
      </div>
    </div>
  );
}
