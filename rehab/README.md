# 体感康复馆

一个中文浏览器体感活动辅助应用：用普通摄像头识别舒缓动作，把训练变成小游戏，并把训练记录保存在当前浏览器。项目为纯静态站点，摄像头画面只在本机预览与识别，不上传、不录像。

> 本应用是活动辅助与记录工具，不构成医疗器械、康复处方或动作质量评估。训练中出现疼痛、头晕等不适请立即停止，并咨询专业人员。

## 已实现范围

- 三个页面：首页、游戏训练、训练记录，使用 `#home`、`#games`、`#records` 哈希路由。
- 17 个小游戏、5 个类别：16 个使用摄像头自动计数，八段锦为手动跟练。
- 计划设置、每次训练前调整参数、游戏详情、准备检查、摄像头/手动两种方式、暂停与组间休息、结束与感受记录。
- 八段锦按八式顺序示范：示范播放只推进导航，只有点击“我已完成这一式”才记录完成，同一式不会重复累计。
- 本地训练记录、7/30 天筛选、记录详情、UTF-8 BOM CSV 导出。
- 大字模式、移动端底部导航、键盘焦点管理、Escape 关闭/暂停。
- 摄像头设备枚举、刷新、切换、权限拒绝/设备占用/无设备/不安全地址/播放失败/黑画面等状态提示与恢复步骤。
- MediaPipe 模型、WASM 与 Worker 全部放在本地 `public/mediapipe`，运行时不依赖外部 CDN。

### 游戏清单

| 类别 | 游戏 |
| --- | --- |
| 手部与手腕 | 抓萤火虫、翻翻乐 |
| 上肢 | 摘果子、划船、擦玻璃、拉弓打靶 |
| 颈部与躯干 | 太空躲陨石、左右接金币、仓库搬运工 |
| 下肢 | 踢毽子、放孔明灯、过独木桥、油门赛车、侧踢守门员、低空钻杆 |
| 全身与反应 | 打地鼠、八段锦跟练（手动跟练，不提供动作识别） |

## 技术栈

- React 19、Vite 6、Lucide React。
- `@mediapipe/tasks-vision@0.10.32`：Pose Landmarker Lite + Hand Landmarker。
- 经典 Worker（IIFE，esbuild 构建）负责识别；主线程以 `ImageBitmap` 传帧，约 85ms 一帧、同一时间只允许一帧在途。
- 无后端、无账号、无网络请求；数据存 `localStorage`。

## 快速开始

要求 Node.js 20+（本次开发使用 Node 24.19.0）与较新的 Chrome/Edge。

```bash
npm install
npm run dev
```

如果本机 npm 代理不可用，可使用项目内的本地安装配置（指向 npmmirror、清空代理），不会影响全局 npm 配置：

```bash
npm --userconfig=.npmrc-local install
```

常用脚本：

```bash
npm run dev       # 开发服务器
npm test          # 关键逻辑测试
npm run build     # 生产构建，输出 dist/
npm run preview   # 预览生产构建
```

摄像头需要安全上下文：请使用 `http://localhost`、`http://127.0.0.1` 或 HTTPS。用手机访问电脑局域网的普通 HTTP 地址不属于受支持的摄像头部署方式。

## 目录结构

```text
src/
  app/          页面状态、路由、记录/计划/参数编排
  pages/        首页、游戏训练、训练记录
  components/   弹窗、详情、准备、训练、结束、计划、参数、帮助、个人资料
  camera/       设备枚举、串行化取流、错误分类、播放状态、画面映射
  motion/       识别 Worker、规则、预览与骨架叠加
  training/     会话状态机与 React Hook
  games/        游戏引擎、画面、插画、音效、八段锦跟练
  storage/      localStorage 规范化、记录生成、CSV
  styles/       页面样式与补充样式
public/mediapipe/  Worker、WASM、模型与许可
scripts/         准备/校验 MediaPipe 静态资源
tests/           规则、会话、引擎、存储、CSV、摄像头、音效测试
screenshots/     本次开发与验收中的实际截图
```

## 本地数据

| 键 | 内容 |
| --- | --- |
| `rehab-large` | 大字模式开关 |
| `rehab-plan` | 计划中的游戏 id 数组 |
| `rehab-records` | 训练记录数组 |
| `rehab-params-v1` | 各游戏最近一次参数 |

记录包含 id、游戏、动作、日期/时间、完成数/目标、单位、用时、训练侧、感受、不适、状态、来源（我的计划/自主体验）、方式（摄像头识别/手动演示）、游戏得分与最大参考角度等字段。手动演示记录的 `maxAngle` 为 `null`；八段锦记录额外保存已确认的式编号。

损坏或旧版本数据会被规范化；无法解析的原始数据会原样保留，并在下一次保存前备份到 `rehab-records-backup-<时间戳>` / `rehab-plan-backup-<时间戳>`，不会静默覆盖。

CSV 导出使用 UTF-8 BOM、CRLF 换行、全字段引号转义，导出范围为当前 7/30 天筛选；表头与数值均带明确单位。

## 识别与安全边界

- 识别规则要求部位可见、回到起始姿势后才计一次；暂停、页面切到后台、关键部位离开画面、未完成完整“起—动—回”周期均不计数。
- 双手同时上报时按本组剩余次数截断；共享目标有唯一归属，避免左右手重复得分。
- 组边界会等待最后一次收获动画结束，再进入休息或结算。
- 角度是图像参考角度，不是临床测量；自动计数不判断动作质量或安全性。

## 资源与许可

- 模型：`pose_landmarker_lite.task`（5,777,746 字节）、`hand_landmarker.task`（7,819,105 字节）。
- WASM、Worker 与许可位于 `public/mediapipe/`，构建时复制到 `dist/mediapipe/`。
- MediaPipe 的 LICENSE 与 NOTICE 一并保留；React、Lucide 等依赖遵循各自许可证。
- 如部署在子路径，可用 `VITE_BASE=/子路径/ npm run build` 构建；Worker、WASM、模型路径均基于 `BASE_URL`。

## 复用范围

- 页面结构、视觉样式、SVG 插画与游戏画面构思参考了 `../原型参考/`，并在新实现中重新组织；样式文件 `src/styles/styles.css`、`src/games/games.css`、`src/games/baduan.css` 来自原型视觉方案的整理与补充。
- 原型中的单体 JSX 逻辑没有直接沿用；识别规则、会话状态机、存储规范化、CSV、摄像头错误处理均为新实现并配有测试。
- MediaPipe 运行时、模型与许可来自官方发行包。

## 已知限制与未完成项

- 真实摄像头下的完整动作计数、遮挡、切换设备与长时间稳定性仍需在有人、有摄像头的环境中走查；本次只完成了权限拒绝路径和虚拟摄像头的识别管线自检。
- 线上部署已完成，但公网验收仍使用 Chrome 假摄像头；真人摄像头识别计数、真实手机全流程和 16 个游戏逐项走查仍按未验收处理。
- 移动端布局在 512px 宽的 Chrome 窗口中验证（Windows Chrome 的最小窗口宽度限制），未在真实 390px 手机浏览器上走查。
- 大型生产 JS 包约 400 kB（gzip 约 131 kB），主要来自 MediaPipe 相关代码；可按需进一步拆分。

## 五步使用

1. 打开首页，设置今天的计划，或直接开始某个游戏。
2. 在详情页确认动作说明，进入准备页；摄像头模式需授权并调整取景。
3. 勾选安全确认，点击开始；摄像头模式需识别准备达到 100%。
4. 按提示完成动作；可暂停、休息或随时结束。
5. 选择感受并保存记录，在训练记录页查看或导出 CSV。

## 验证结果

- `npm test`：110 个测试全部通过，0 失败。
- `npm run build`：成功，`dist/index.html` 0.61 kB、CSS 62.63 kB、JS 400.56 kB（gzip 130.59 kB）。
- 生产预览 `http://127.0.0.1:4173/` 返回 HTTP 200；桌面、移动布局、弹窗流程、八段锦确认、CSV、损坏数据备份等已通过无头 Chrome 实际操作验证。
- 实测完成计划保存与刷新、搜索“抬臂/翻转”与无结果恢复、参数 0/-5 拦截、手动 0 次与 1 次记录分别显示“提前结束/部分完成”；完整状态由计划 1×1 训练与单元测试覆盖。
- 实际截图见 `screenshots/`，详细验收项与未执行项见 `验收记录.md`。

## 线上部署

- 公开地址：<https://tigan-kangfu-guan-ub5opny1sg1.qoder.zone>
- 托管方式：Qoder Sites 静态托管，发布目录为 `dist`，访问策略为公开（public），同一份构建已发布生效。
- 线上实测：全新的未登录 Chrome 配置可直接打开首页和 `#games`，刷新后仍停在当前页面；`/mediapipe/models/pose_landmarker_lite.task`、`/mediapipe/models/hand_landmarker.task`、`/mediapipe/wasm/vision_wasm_internal.js`、`/mediapipe/wasm/vision_wasm_internal.wasm` 与 `/mediapipe/vision-worker.js` 均返回 200；页面运行在 HTTPS 安全上下文，摄像头可授权并加载本地识别模型；八段锦“确认完成—结束—保存感受—训练记录”在线上可用。
- 页面由 Qoder Sites 注入 “Made with Qoder” 标记；这不影响应用功能。
- 线上验收仍使用 Chrome 假摄像头，不能替代真人摄像头识别；真人动作计数与真实手机全流程仍属于未验收项。
