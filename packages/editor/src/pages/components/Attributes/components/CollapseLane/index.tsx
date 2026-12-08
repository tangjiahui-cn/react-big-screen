/**
 * 属性面板收起车道
 *
 * @author tangjiahui
 * @date 2026/12/7
 */
import React from "react";
import styles from "./index.module.less";
import classNames from "classnames";
import { useTranslation } from "react-i18next";

interface Props {
  /** 面板是否已收起 */
  collapsed: boolean;
  /** 面板宽度是否正在动画 */
  animating: boolean;
  /** 切换收起状态 */
  onToggle: () => void;
}

export default function CollapseLane(props: Props) {
  const [t] = useTranslation();
  const label = props.collapsed
    ? t("attributes.collapse.expand")
    : t("attributes.collapse.collapse");

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    props.onToggle();
  }

  return (
    <div
      className={classNames(
        styles.lane,
        props.collapsed && styles.lane_collapsed,
        props.animating && styles.lane_animating,
      )}
      role={"button"}
      tabIndex={0}
      aria-label={label}
      aria-expanded={!props.collapsed}
      title={label}
      onClick={props.onToggle}
      onKeyDown={handleKeyDown}
    >
      <span className={styles.dots}>
        <i className={styles.dot} />
        <i className={styles.dot} />
        <i className={styles.dot} />
      </span>
    </div>
  );
}
