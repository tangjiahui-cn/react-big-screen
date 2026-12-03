/**
 * 页面属性配置页
 *
 * @author tangjiahui
 * @date 2025/3/13
 */
import styles from "./index.module.less";
import { JsonTypePage, PageAnimationOptions, useCurrentPage } from "@/engine";
import { IColorPicker, Line, LineConfigProvider } from "@/components/Attributes";
import { Checkbox, Col, InputNumber, Row, Tooltip } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useEngineContext } from "@/export/context";
import {
  DEFAULT_ANIMATION_JITTER_MAX,
  DEFAULT_ANIMATION_JITTER_MIN,
  MAX_ANIMATION_JITTER,
  MIN_ANIMATION_JITTER,
  normalizeAnimationJitterValue,
} from "@/pages/componentAnimation";

export default function PageAttributes() {
  const { engine } = useEngineContext();
  const [t] = useTranslation();
  const page = useCurrentPage();
  const { id, options } = page || {};
  const animationOptions = options?.animation;
  const jitterEnabled = !!animationOptions?.jitterEnabled;
  const jitterMin = normalizeAnimationJitterValue(
    animationOptions?.jitterMin,
    DEFAULT_ANIMATION_JITTER_MIN,
    MIN_ANIMATION_JITTER,
    0,
  );
  const jitterMax = normalizeAnimationJitterValue(
    animationOptions?.jitterMax,
    DEFAULT_ANIMATION_JITTER_MAX,
    0,
    MAX_ANIMATION_JITTER,
  );

  function handleChangeAnimation(extOptions: Partial<PageAnimationOptions>) {
    handleChangeOptions({
      animation: {
        ...animationOptions,
        ...extOptions,
      },
    });
  }

  function handleChangeOptions(extOptions: Partial<JsonTypePage["options"]>) {
    engine.page.update(id, {
      options: {
        ...options,
        ...extOptions,
      },
    });
  }

  return (
    <div className={styles.pageAttributes}>
      <div className={styles.pageAttributes_description}>
        <Row>
          <Col span={24} style={{ marginBottom: 6 }}>
            <b>{page?.name}</b>
          </Col>
          <Col span={24}>
            <span>id：{page?.id || "-"}</span>
          </Col>
          <Col span={24}>
            <span>parentId：{page?.parentId || "-"}</span>
          </Col>
        </Row>
      </div>
      <div className={styles.pageAttributes_body}>
        <LineConfigProvider labelSpan={5}>
          <Line
            label={"页面背景"}
            labelTip={"设置当前页背景颜色"}
            childrenStyle={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <IColorPicker
              style={{ flex: 1 }}
              value={options?.background}
              onChange={(background) => {
                handleChangeOptions({ background });
              }}
            />
            <Tooltip title={t("reset")}>
              <ReloadOutlined
                className={"icon_clickable"}
                onClick={() => {
                  handleChangeOptions({ background: "white" });
                }}
              />
            </Tooltip>
          </Line>
          <Line
            label={"白板背景"}
            labelTip={"页面所处白板的背景颜色"}
            childrenStyle={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <IColorPicker
              style={{ flex: 1 }}
              value={options?.whiteBoardColor}
              onChange={(whiteBoardColor) => {
                handleChangeOptions({ whiteBoardColor });
              }}
            />
            <Tooltip title={t("reset")}>
              <ReloadOutlined
                className={"icon_clickable"}
                onClick={() => {
                  handleChangeOptions({ whiteBoardColor: "white" });
                }}
              />
            </Tooltip>
          </Line>
          <Line
            label={"边框"}
            childrenStyle={{ display: "flex", alignItems: "center", gap: 8 }}
            labelTip={"设置当前页边框"}
          >
            <Checkbox
              checked={options?.bordered}
              onChange={(e) => {
                handleChangeOptions({
                  bordered: e.target.checked,
                });
              }}
            />
            {options?.bordered && (
              <>
                <IColorPicker
                  style={{ flex: 1 }}
                  value={options?.borderColor}
                  onChange={(borderColor) => {
                    handleChangeOptions({ borderColor });
                  }}
                />
                <Tooltip title={t("reset")}>
                  <ReloadOutlined
                    className={"icon_clickable"}
                    onClick={() => {
                      handleChangeOptions({ borderColor: "white" });
                    }}
                  />
                </Tooltip>
              </>
            )}
          </Line>
          <div className={styles.pageAttributes_section}>
            <div className={styles.pageAttributes_sectionTitle}>动画</div>
            <Line label={"启用抖动"} labelTip={"开启后会增加大屏真实感，刷新页面生效"}>
              <Checkbox
                checked={jitterEnabled}
                onChange={(e) => {
                  handleChangeAnimation({ jitterEnabled: e.target.checked });
                }}
              />
            </Line>
            {jitterEnabled && (
              <>
                <Line
                  label={"抖动最小"}
                  labelTip={`当前动画最多减少延时（${MIN_ANIMATION_JITTER}毫秒 ~ 0毫秒）`}
                >
                  <div className={styles.pageAttributes_row}>
                    <InputNumber
                      size={"small"}
                      min={MIN_ANIMATION_JITTER}
                      max={0}
                      precision={0}
                      style={{ flex: 1 }}
                      value={jitterMin}
                      onChange={(value) => {
                        handleChangeAnimation({
                          jitterMin: normalizeAnimationJitterValue(
                            value ?? undefined,
                            DEFAULT_ANIMATION_JITTER_MIN,
                            MIN_ANIMATION_JITTER,
                            0,
                          ),
                        });
                      }}
                    />
                    <Tooltip title={t("reset")}>
                      <ReloadOutlined
                        className={"icon_clickable"}
                        onClick={() => {
                          handleChangeAnimation({ jitterMin: DEFAULT_ANIMATION_JITTER_MIN });
                        }}
                      />
                    </Tooltip>
                  </div>
                </Line>
                <Line
                  label={"抖动最大"}
                  labelTip={`当前动画最多增加延时（0毫秒 ~ ${MAX_ANIMATION_JITTER}毫秒）`}
                >
                  <div className={styles.pageAttributes_row}>
                    <InputNumber
                      size={"small"}
                      min={0}
                      max={MAX_ANIMATION_JITTER}
                      precision={0}
                      style={{ flex: 1 }}
                      value={jitterMax}
                      onChange={(value) => {
                        handleChangeAnimation({
                          jitterMax: normalizeAnimationJitterValue(
                            value ?? undefined,
                            DEFAULT_ANIMATION_JITTER_MAX,
                            0,
                            MAX_ANIMATION_JITTER,
                          ),
                        });
                      }}
                    />
                    <Tooltip title={t("reset")}>
                      <ReloadOutlined
                        className={"icon_clickable"}
                        onClick={() => {
                          handleChangeAnimation({ jitterMax: DEFAULT_ANIMATION_JITTER_MAX });
                        }}
                      />
                    </Tooltip>
                  </div>
                </Line>
              </>
            )}
          </div>
        </LineConfigProvider>
      </div>
    </div>
  );
}
