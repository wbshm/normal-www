# 网站验证记录

## 双猫品牌素材 · 2026-11-27

中英文首页使用按实拍细化的双猫插画。较小的虎斑啵啵在笔记本电脑旁打盹，黑白猫嘿嘿卧在右侧。页头和页脚使用同一双猫矢量标志，浏览器标签页使用简化版。Chrome 桌面和移动视口核对了中英文页头和页脚，另核对了 Chrome 实际生成的 16 × 16、32 × 32 标签图标。

[插画原图](../src/assets/studio/bobo-and-heihei-at-desk.png) · [插画修订记录](../src/assets/studio/bobo-and-heihei-at-desk.txt) · [工作室标志](../public/images/studio/bobo.svg) · [标签图标](../public/favicon.svg)

## 第二轮视觉审查 · 2026-11-27

用 Chrome 在相同视口截取了改前和改后的中英文首页，并在 iOS 26.5 的 iPhone 17 Pro 模拟器 Safari 打开了中文首页和牌感详情页。四款工具分别展示打卡记录、手牌分析、入籍题库原版海报和德国假期月历。卡片使用真实界面局部，详情页保留整张截图及大图浏览。中文标题使用 3,808 字节的本地宋体字集，手机 Safari 与桌面能显示同一组字形。

| 中文页面布局 | 改前 | 改后 |
| --- | ---: | ---: |
| 1440 × 900 下首个下载按钮距页面顶部 | 952 px | 802 px |
| 390 × 844 下首个下载按钮距页面顶部 | 959 px | 667 px |
| 390 px 宽度下详情页横向图库的单图宽度 | 156 px | 234 px |

- `npm run check` 检查 37 份文件，错误、警告、提示均为 0。域名根路径和 GitHub Pages 子路径各构建出 105 个 HTML 页面，每种配置通过 5,780 次站内链接和资源核对。
- 在本地生产预览逐一请求了 104 个公开页面、sitemap 与 robots，均返回 HTTP 200。另行请求不存在的地址得到 404。线上现有的 104 个页面也均返回 200，线上中英文首页当时仍是上一发布版。
- 105 个页面在 320 px 下均无横向溢出。另检查了 72 组页面与视口组合，以及中英文首页从 320 至 1920 px 的 22 组网格、图片及按钮位置。语言切换、键盘与触控、卡片和独立下载按钮、截图翻页、关闭弹窗后的焦点、无脚本原图链接和既有假期规划器均通过。
- 本地生产版中文首页连续三次运行移动 Lighthouse。每次性能、无障碍、最佳实践和 SEO 均为 100。LCP 分别为 1.88、1.73、1.88 秒，三次 CLS 和 TBT 均为 0。数据来自浏览器实验环境。
- 从中文首页实际点击打卡鸭，可进入中国区商品页。Apple 的美国、德国查询均返回三款已上架应用，中国区查询仅返回打卡鸭。中文牌感和 Dayweave 按钮分别指向美区和德区。当前网络打开这两个境外商品地址时，Apple 会跳转中国区商店首页。此次核对覆盖网页跳转与 App ID，未执行真机安装。[Apple 中国区查询](https://itunes.apple.com/lookup?country=cn&id=6760517368,6830058870,6836203431) · [美国区查询](https://itunes.apple.com/lookup?country=us&id=6760517368,6830058870,6836203431) · [德国区查询](https://itunes.apple.com/lookup?country=de&id=6760517368,6830058870,6836203431)

## 工作室官网 2.0 · 2026-11-27

首页采用「品牌首屏、应用、工作室故事、页脚」的顺序。中英文首页、公开导航和品牌图标均已移除游戏元素。打卡鸭是可配置的精选工具，牌感按麻将学习工具展示，Dayweave 用于德国年假规划。枫誓显示「即将上线」。已归档的 Anglepop 仍有可直接访问的原版介绍、隐私政策和支持地址。

### 素材与交互

工作室标志沿用旧标志的橘白配色、耳形和脸部特征。用内置 ImageGen 绘制的首屏插画表现啵啵趴在笔记本电脑旁打盹，另有独立的猫碗 SVG 用于工作室故事。四款工具的图标、截图、截图语言和下载地址均取自项目原资料。Apple 美区公开查询接口于验收当日返回了三款已上架工具对应的 App ID。[Apple 查询结果](https://itunes.apple.com/lookup?country=us&id=6760517368,6830058870,6836203431)

首页整张产品卡可打开详情，App Store 链接可独立点击。手机导航常显，语言切换保留当前产品或文档。点击首屏插画或用键盘激活它，可以打开、收起啵啵的回应。详情页支持滑动截图、桌面前后切换及大图预览。首页交互由原生 HTML 和 CSS 提供。

### 修改及新增文件

| 范围 | 修改 | 新增 |
| --- | --- | --- |
| 首页和公共布局 | `src/components/Home.astro`、`src/layouts/Layout.astro`、`src/styles/global.css` | `src/components/ProductCard.astro`、`ProductPreview.astro`、`AppStatus.astro`、`LanguageLinks.astro`、`SiteFooter.astro` 均位于组件目录 |
| 产品页、截图和规划器 | `src/components/Product.astro`、`AppAction.astro`、`ScreenshotGallery.astro`、`public/scripts/screenshot-lightbox.js`、`src/styles/brueckentage.css` | — |
| 产品配置、语言和 SEO | `src/data/apps.json`、`src/data/site.ts`、`src/lib/apps.ts`、`src/lib/i18n.ts`、`src/pages/[...path].astro` | — |
| 品牌素材 | `public/favicon.png` | `public/favicon.svg` 和 `public/images/studio/` 下的 `bobo.svg`、`bowl.svg` 及两种尺寸的双猫首屏 WebP |
| 产品图像 | — | 四款工具各自目录下的 `icon-160.webp`。480px WebP 截图包括打卡鸭的 dashboard、calendar，牌感的 learn、why，枫誓中英文的 1、2，以及 Dayweave 英德文的 planner、calendar |
| 验证和运行说明 | `scripts/verify-site.mjs`、`README.md`、本文档 | — |

### 验证结果

- Node.js 22.23.2，Astro 7.3.5。`npm run check` 检查 37 个文件，错误、警告、提示均为 0。
- 默认 GitHub Pages 子路径与正式域名根路径分别执行了生产构建和静态验证。每种配置均生成 105 个 HTML 页面，通过 5,845 次站内链接、图片、响应式候选图和静态资源核对。验证覆盖 canonical、语言互链、sitemap、政策日期和法定备案入口。
- Chrome 在 320、375、390、430、768、1024、1440、1920px 检查了 9 个代表页面，共 72 组。另在 320px 检查全部 105 页。已修复窄屏下德语年假预算控件的溢出。
- 浏览器验证覆盖首页锚点、卡片与下载链接的点击区域、语言切换、日文隐私页、键盘触发猫咪回应、截图库按钮、弹窗切图、Esc 关闭和焦点恢复，以及假期规划器的勾选操作。关闭 JavaScript 后可从首页打开详情，再进入原始截图。
- 在 iOS 26.5 的 iPhone 17 Pro 模拟器 Safari 中核对了中文版首页与打卡鸭详情页。

中文首页使用 Lighthouse 13.0.1 默认移动模拟配置，在本机生产构建上连续测量三次。三次的性能、无障碍、最佳实践、SEO 均为 100 分。LCP 中位数为 1.80 秒，CLS 为 0，TBT 为 0 毫秒。真实访客的 INP 需要发布后的实际交互数据。

### 本地运行与部署

在仓库根目录运行以下命令，并打开终端显示的地址。中文首页的默认路径为 `/normal-www/zh/`。

```sh
bash -c 'source scripts/node-env.sh && npm run dev'
```

工作室官网沿用现有发布流程。`main` 分支的提交会触发本机自动部署钩子，推送至 `main` 也会触发 GitHub Pages 工作流。本次验收使用本地构建。

<details>
<summary>首版橘猫插画的 ImageGen 提示词</summary>

原始品牌图标作为角色参考，输出使用透明背景。

> Use case: illustration-story. Website hero artwork, a standalone transparent wide vignette (landscape 3:2). Adapt the orange and cream cat from the reference studio mark into an adult tabby with natural proportions in a quiet independent developer’s workspace. A half-open warm gray-sage laptop on the left, rear of lid facing us with a tiny understated paw print; a plump ginger-and-cream cat dozes to its right, in a curled loaf with its chin resting on two forepaws, stripes on the curled tail, orange ears and one irregular ginger patch on the forehead. A little stoneware coffee cup on one or two thin notebooks at far left, small terracotta pot with a few upright olive leaves behind the laptop. All elements share one lightly pencilled desk baseline and sparse grounding hatching, isolated on genuine transparency. Elegant mid-century Japanese magazine spot illustration. Warm near-black brown ink, irregular fine pencil outline, flat muted gouache in honey ochre, warm cream fur, a hint of olive, subtle dry paper grain just inside the filled shapes. Distinctive, tranquil, well-observed, grown-up, generous silhouette and fine details legible at 400px. Balanced low landscape composition filling most of the width and middle two thirds of height. No text, no captions, no background wash or rectangular panel, no border, no game-related objects, no cyan, no outlines in white, no interface, no anthropomorphism or human clothes, no 3D, no sticker effect.

</details>

## 首版 · 2026-10-01

日期：2026-10-01。范围：Normal Apps 官网；未修改 Anglepop App。

### 构建与静态访问

- Node.js 24.19.0；Astro 7.3.5。
- `npm run check`：18 个检查文件，0 errors / 0 warnings / 0 hints。
- `npm run build`：8 个内容页面及 404 页面、sitemap、robots 成功生成。
- `npm run verify`：9 个 HTML 页面、211 个站内链接与资源、canonical、双语 alternate、目录锚点、政策邮箱和日期全部通过。
- 页面不输出客户端脚本，内容和语言切换均由静态 HTML 提供。

本机沙箱验证时使用 `ASTRO_TELEMETRY_DISABLED=1`，避免构建工具在工作区以外创建偏好目录；CI 同样禁用工具遥测。

### 浏览器验证

使用 Chrome，关闭 JavaScript，分别在 360px、390px、1280px 宽度直接访问和刷新全部 8 个内容页面，共 24 个场景：

- 所有页面 HTTP 200。
- 图片成功加载，无横向页面溢出。
- 文档语言正确，语言按钮保持当前 App 和文档类型。
- 英文政策切换中文后，继续打开中文支持页成功。
- 政策全文可读取、导航与目录锚点可使用。
- 桌面首页、手机首页与产品页截图经过视觉检查。

### 扩展与保留地址

在临时配置和文档中添加一款 `tool`，设为 `available`、截图数组为空：不修改模板，六个页面全部生成，下载按钮正确显示，首页回退为图标，详情页省略截图区域。

将 Anglepop 临时设为 `archived`：首页卡片隐藏，原有介绍、隐私和支持页面保留。检查通过后已删除全部测试内容、恢复正式配置，并重新完成类型检查、生产构建和静态验证。

### 发布后的核验

GitHub Pages 启用并完成部署后执行：

```sh
SITE_ORIGIN=https://wbshm.github.io npm run verify
```

该命令会检查所有正式内容页面、sitemap 和 robots 的公开 HTTP 响应。仅本地构建通过不能替代公开地址验证。
