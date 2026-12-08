# 学程与课程作品源码

本仓库包含可实际运行的五个作品源码：学程学习管理网页、个人记账、贪吃蛇、番茄计时器、体感康复馆。

## 运行

前四项作品：下载或克隆完整仓库，直接打开根目录 `index.html`。学习数据只保存在使用者自己的浏览器中，示例数据不代表真实个人记录。

体感康复馆源码位于 `rehab/`。在该目录执行 `npm ci`、`npm run dev`；生产构建执行 `npm run build`。需 Node.js 20+。摄像头功能需要 HTTPS 或 localhost。

体感康复馆在线演示：https://tigan-kangfu-guan-ub5opny1sg1.qoder.zone/

## 验证

根目录执行 `node tests/test-core.cjs` 和 `node tests/test-doubao-review.cjs`。
体感康复馆目录执行 `npm test`。历史自动化与假摄像头验证不能替代真人动作识别验证；应用不提供医疗诊断。

## 第三方资源

体感康复馆依赖 React、Lucide、Vite 与 MediaPipe。MediaPipe 模型和 WASM 资源随源码提供，相关 LICENSE 与 NOTICE 保存在 `rehab/public/mediapipe/` 中。构建脚本见 `rehab/scripts/prepare-vision.mjs`。

## 范围

仓库包含程序源码、必要资源、测试和运行说明。课程报告、姓名学号、个人截图、浏览器数据与部署凭据不包含在本仓库内。AI 辅助编程工具参与了实现与测试；本次补做的练习不作为此前课堂开发过程的证明。
