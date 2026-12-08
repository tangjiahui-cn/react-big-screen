/**
 * 左侧菜单
 *
 * @author tangjiahui
 * @date 2025/2/5
 */
import styles from "./index.module.less";
import Library from "./components/Library";
import ComponentNodes from "./components/ComponentNodes";
import MenuBar, { MenuBarItem } from "./components/MenuBar";
import Property from "./components/Property";
import Favorites from "./components/Favorites";
import Pages from "./components/Pages";
import History from "./components/History";
import React, { useMemo, useState } from "react";
import {
  ApartmentOutlined,
  AppstoreOutlined,
  BankOutlined,
  FileTextOutlined,
  HistoryOutlined,
  StarOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import classNames from "classnames";
import { getUI, setUI } from "@/utils/editorStorage";

type MenuItem = MenuBarItem & {
  children?: React.ReactNode;
};

export default function Menu() {
  const [t, i18n] = useTranslation();
  const menuList: MenuItem[] = useMemo(() => {
    return [
      {
        key: "library",
        domId: "rbs-library",
        icon: <AppstoreOutlined />,
        title: t("menu.bar.library"),
        children: <Library />,
      },
      {
        key: "pages",
        domId: "rbs-pages",
        icon: <FileTextOutlined />,
        title: t("menu.bar.pages"),
        children: <Pages />,
      },
      {
        key: "componentNodes",
        domId: "rbs-componentNodes",
        icon: <ApartmentOutlined />,
        title: t("menu.bar.componentNodes"),
        children: <ComponentNodes />,
      },
      {
        key: "property",
        domId: "rbs-property",
        icon: <BankOutlined />,
        title: t("menu.bar.property"),
        children: <Property />,
      },
      {
        key: "favorites",
        domId: "rbs-favorites",
        icon: <StarOutlined />,
        title: t("menu.bar.favorites"),
        children: <Favorites />,
      },
      {
        key: "history",
        domId: "rbs-history",
        icon: <HistoryOutlined />,
        title: t("menu.bar.history"),
        children: <History />,
      },
    ];
  }, [i18n.language]);

  const [activeKey, setActiveKey] = useState<string>(() => {
    const { menuKey } = getUI();
    const matched = menuList.find((item) => item.key === menuKey);
    return matched ? matched.key : menuList[0].key;
  });
  const [collapsed, setCollapsed] = useState<boolean>(() => !!getUI().menuCollapsed);

  // menu渲染children
  const children: React.ReactNode = useMemo(() => {
    return menuList.find((item) => item.key === activeKey)?.children;
  }, [activeKey]);

  function handleChange(key: string) {
    if (key === activeKey) {
      setCollapsed(!collapsed);
      setUI({ menuCollapsed: !collapsed });
      return;
    }
    setActiveKey(key);
    setCollapsed(false);
    setUI({ menuKey: key, menuCollapsed: false });
  }

  return (
    <div className={styles.menu}>
      <div className={styles.menu_bar}>
        <MenuBar
          value={collapsed ? undefined : activeKey}
          list={menuList}
          onChange={handleChange}
        />
      </div>
      <div className={classNames(styles.menu_main, collapsed && styles.menu_main_collapsed)}>
        <div className={styles.menu_main_inner}>{children}</div>
      </div>
    </div>
  );
}
