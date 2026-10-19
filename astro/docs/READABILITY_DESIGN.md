# Moonlit Reading · 本地可读性重设计

本设计仅位于本地分支 `design/readable-moonlit-local`，**尚未部署到 GitHub Pages**。基于已包含最新 Pages CMS 内容、标签功能和文章排版修复的 `master`。

## 设计原则

1. **内容优先于装饰**：保留原夜景插画，用中性深灰蓝遮罩降低照片细节对文字的干扰；不加彩色径向光斑。
2. **明确的阅读面**：列表卡片亮色约 90–93%、暗色约 92–94% 的中性半透明材质；长文章使用约 96–97% 的浅纸／石墨面。玻璃感主要来自小范围柔焦、精细光边和轻阴影，不再让壁纸线条穿过正文。
3. **统一文字对比**：亮色主文字 `#20323e`，暗色 `#edf2f5`；次要信息也要求可辨认，专门修复暗色字数／阅读时间的旧 `text-black/30` 样式冲突。标题和主内容按约 7:1 以上的目标设计，普通小字不低于 4.5:1 的保守对比目标（在极端纯黑或纯白照片像素衬底下复合近似核算）。
4. **中文正文**：优先系统字体／苹方／微软雅黑；桌面段落 17px、手机段落 16px、约 1.9 倍行距。代码、KaTeX、公式和表格保持原生排版；列表缩进遵守旧排版测试。
5. **完整保留网站功能**：Fuwari、图片、Markdown、数学、搜索、标签选择、项目和 Pages CMS 无需修改逻辑。

样式是独立的 `astro/public/styles/readable-moonlit.css`，由 `astro/src/layouts/Layout.astro` 最后引入。删除这一条样式链接即可回到之前的 V4 月光烟晶。

## 本地预览和验收

```powershell
cd astro
npm run build:stable
.\node_modules\node\bin\node.exe node_modules/astro/astro.js preview --host 127.0.0.1 --port 4322
```

新终端执行：

```powershell
$env:E2E_ORIGIN='http://127.0.0.1:4322'
npm run test:e2e
$env:READABILITY_VARIANT='readable'
node scripts/readability-visual-local.mjs
```

脚本在 `astro/.astro/e2e/readability/` 生成对照截图：`baseline-...` 是更改前，`readable-...` 是更改后，均覆盖首页、文章列表、笔记列表、公式文章、项目 × 亮暗 × 桌面／手机 **20 组**，并检查横向溢出及样式加载。图片和构建缓存均不会纳入 Git 提交。

本轮仅允许**本地提交**，未获授权不得 push、merge 到线上或触发部署。
