/**
 * Attributes
 *
 * @author tangjiahui
 * @date 2024/12/19
 */
import styles from "./index.module.less";
import { useMemo, useState } from "react";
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

  function handleToggle() {
    setCollapsed(!collapsed);
    setUI({ attributesCollapsed: !collapsed });
  }

  return (
    <div className={classNames(styles.root, collapsed && styles.root_collapsed)}>
      <CollapseLane collapsed={collapsed} onToggle={handleToggle} />
      <div className={classNames(styles.attributes, collapsed && styles.attributes_collapsed)}>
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
  );
}
