# 啵啵的猫粮计划

独立 App 工作室的中英双语官网。首页展示打卡鸭（CheckInDuck）、牌感（TileSense）、枫誓（MapleOath）和 Dayweave。打卡鸭是当前精选工具，枫誓显示为即将上线。Anglepop 已归档，原有介绍、隐私政策和支持网址仍可直接访问。牌感提供三种玩法的图文课程，支持简中、繁中、日文和英文，Dayweave 另有德语产品页面和英德双语的德国假期规划器。Astro 生成静态 HTML，导航和产品信息无需客户端 JavaScript。

## 本地开发

需要 **Node.js 24 LTS**（最低 22.12）和 npm 9.6.5 或更新版本。

```sh
npm ci
npm run dev
```

开发地址为 `http://localhost:4321/normal-www/`。验证生产构建：

```sh
npm run check
npm run build
npm run verify
npm run preview
```

`verify` 检查站内链接与资源、部署前缀、语言 alternate、canonical、政策日期、联系方式、sitemap 和假期规划页。首页验证覆盖工具清单、精选卡、发布状态、商店链接及页脚的支持与隐私入口。产品页另外检查本地化截图和大图链接。客户端交互包括截图浏览、牌感课程菜单与练习、假期规划器。

`wangrq.cn` 的生产构建通过共用布局接入 Umami Cloud 页面浏览统计。统计以主站域名为限，页面地址排除查询参数和锚点。

## 发布地址

| 页面 | 英文 | 中文 |
|---|---|---|
| 首页 | https://wangrq.cn/ | https://wangrq.cn/zh/ |
| Anglepop | https://wangrq.cn/apps/anglepop/ | https://wangrq.cn/zh/apps/anglepop/ |
| 隐私政策 | https://wangrq.cn/apps/anglepop/privacy/ | https://wangrq.cn/zh/apps/anglepop/privacy/ |
| 用户支持 | https://wangrq.cn/apps/anglepop/support/ | https://wangrq.cn/zh/apps/anglepop/support/ |
| 打卡鸭 | https://wangrq.cn/apps/checkinduck/ | https://wangrq.cn/zh/apps/checkinduck/ |
| 打卡鸭隐私政策 | https://wangrq.cn/apps/checkinduck/privacy/ | https://wangrq.cn/zh/apps/checkinduck/privacy/ |
| 打卡鸭用户支持 | https://wangrq.cn/apps/checkinduck/support/ | https://wangrq.cn/zh/apps/checkinduck/support/ |
| 牌感 | https://wangrq.cn/apps/tilesense/ | https://wangrq.cn/zh/apps/tilesense/ |
| 牌感隐私政策 | https://wangrq.cn/apps/tilesense/privacy/ | https://wangrq.cn/zh/apps/tilesense/privacy/ |
| 牌感用户支持 | https://wangrq.cn/apps/tilesense/support/ | https://wangrq.cn/zh/apps/tilesense/support/ |
| 枫誓 | https://wangrq.cn/apps/mapleoath/ | https://wangrq.cn/zh/apps/mapleoath/ |
| 枫誓隐私政策 | https://wangrq.cn/apps/mapleoath/privacy/ | https://wangrq.cn/zh/apps/mapleoath/privacy/ |
| 枫誓用户支持 | https://wangrq.cn/apps/mapleoath/support/ | https://wangrq.cn/zh/apps/mapleoath/support/ |
| Dayweave | https://wangrq.cn/apps/dayweave/ | https://wangrq.cn/zh/apps/dayweave/ |
| Dayweave 隐私政策 | https://wangrq.cn/apps/dayweave/privacy/ | https://wangrq.cn/zh/apps/dayweave/privacy/ |
| Dayweave 用户支持 | https://wangrq.cn/apps/dayweave/support/ | https://wangrq.cn/zh/apps/dayweave/support/ |

Dayweave 德语版提供[介绍](https://wangrq.cn/de/apps/dayweave/)、[隐私政策](https://wangrq.cn/de/apps/dayweave/privacy/)和[用户支持](https://wangrq.cn/de/apps/dayweave/support/)。

牌感隐私政策的发布路径：

| 语言 | 地址 |
|---|---|
| 简体中文 | https://wangrq.cn/zh/apps/tilesense/privacy/ |
| English | https://wangrq.cn/apps/tilesense/privacy/ |
| 日本語 | https://wangrq.cn/ja/apps/tilesense/privacy/ |
| 繁體中文 | https://wangrq.cn/zh-tw/apps/tilesense/privacy/ |

主站部署到 **https://wangrq.cn/**。本机已经安装 `post-commit` hook，`main` 分支每次提交成功后自动构建已提交版本并通过 SSH 发布。部署失败不会撤销提交，修复后执行 `npm run deploy` 重试。SSH、服务器初始化、证书续期与回滚说明见 [部署文档](docs/DEPLOYMENT.md)。

同时保留原 GitHub Pages 地址 `https://wbshm.github.io/normal-www/`。GitHub 仓库中选择 **Settings → Pages → Source → GitHub Actions**。推送到 `main` 后，工作流执行类型检查、构建、静态验证，再发布到 Pages。PR 只检查、不发布，也可在 Actions 中手动运行。

发布后执行 HTTP 验证：

```sh
ASTRO_SITE=https://wangrq.cn ASTRO_BASE=/ npm run build
ASTRO_SITE=https://wangrq.cn ASTRO_BASE=/ SITE_ORIGIN=https://wangrq.cn npm run verify
```

`astro.config.mjs` 默认构建 GitHub Pages 的 `/normal-www/` 前缀；服务器发布设置 `ASTRO_SITE=https://wangrq.cn ASTRO_BASE=/`。组件使用 `src/lib/urls.ts` 生成站内路径，canonical、sitemap 和 robots 随目标同步切换。牌感的 GitHub 镜像指向主站同语规范网址，仅主站 sitemap 收录牌感。Markdown 中同一 App 内跳转用相对地址，例如支持页的 `../privacy/`。

## 新增一款 App

1. 在 `src/data/apps.json` 添加配置，可参考打卡鸭条目。
   - `slug`：永久小写英文标识，只允许字母、数字、连字符，发布后不改。
   - `category`：`game` 或 `tool`。
   - 首页只展示非归档的 `tool`。把 `featured: true` 移到希望主推的工具上，它会占据首张大卡。其余工具按配置顺序排列。
   - 可选的 `smallIcon` 用于小尺寸展示，`locales.*.categoryLabel` 和 `cardPitch` 提供卡片上的分类和简介。`previewLayout` 支持 `fan`、`stepped`、`prints`、`analysis` 和 `calendar`。
   - 在要上首页的截图上设置 `showcase: true`。缺省时使用前两张。可选的 `excerpt` 包含由原图裁出的本地图片路径、宽和高。详情页的截图栏及大图查看器使用完整原图。
   - 截图可选填 `previewWidth`。例如填写 `480` 时，为每份语言原图在同目录提供 `原文件名-480.webp`，浏览器会按展示尺寸选图，大图查看器使用原图。
   - `status`：`coming-soon`、`available` 或 `archived`。
   - `icon`、`screenshots`：文件放在 `public/images/{slug}/`，配置用 `/images/...` 逻辑路径。截图的 `src` 可以是共用路径，或包含 `en` 和可选 `zh`、`de` 图片路径的对象。未指定本地化图片时使用 `en` 图片。`width`、`height` 可填写图片实际尺寸，默认 780 × 1688。已合成的宣传图设置 `screenshotStyle: "poster"`，会保留完整画面并使用适合阅读的移动端布局。
   - `platform`、`requirement`、六位十六进制 `accent`。已上架应用填写经核实的 `appStoreUrl`。语言条目可用 `storefront.url` 指定同一 App ID 的地区商品页，用 `label` 和 `shortLabel` 标明商店地区。
   - `locales.en` 和 `locales.zh`：名称、标语、简介、亮点。可选 `locales.de`，并提供对应的截图说明。
2. 添加 `src/content/apps/{slug}/{en,zh}/{overview,privacy,support}.md`。启用德语时，在 `de/` 下再添加对应的三份 Markdown。
3. frontmatter 填 `app`、`locale`、`kind`、`title`、`description`。各语言的隐私政策另填相同的 `updated: "YYYY-MM-DD"` 生效日期。
4. 执行 `npm run check && npm run build && npm run verify`，确认文案、真实数据处理情况和图片，再提交。

页面与 sitemap 自动生成，无需改模板。牌感的课程入口见下节。其他产品介绍页统一使用「精简产品信息 → 单行横向截图 → 详细介绍 → 支持入口」顺序。截图支持触摸滑动、横向滚动和键盘方向键，使用 CSS 滚动吸附对齐。点击图片会在当前页的原生 `dialog` 弹窗中放大，支持前后切图、方向键、Esc、关闭按钮和遮罩关闭，并恢复焦点；脚本不可用时保留原始大图链接。弹窗逻辑位于 `public/scripts/screenshot-lightbox.js`，由共享的 `ScreenshotGallery.astro` 组件加载，无第三方依赖。`screenshots` 可为空，此时省略截图区、首页使用图标。每款 App 的截图语言说明由配置提供。

## 牌感课程与四语产品页

[牌感维护与验收说明](docs/TILESENSE.md) 介绍三条课程路线、版本来源、素材、检查和上线观察。英文沿用无前缀地址，简中、日文、繁中分别使用 `/zh/`、`/ja/`、`/zh-tw/`。这些新增语言只注册在牌感，工作室首页仍为中英两种语言。

## 上线、改名与停止下载

- 确认商店页公开可访问后，才改为 `available`。默认 `coming-soon`，不显示可点击的下载按钮。
- 改名只改双语名称，保留 slug；政策地址不含版本号或日期。
- 下架改为 `archived`，从首页隐藏；介绍、政策和支持页面继续保留，不删除配置或文档。
- 若有已提交的旧政策或支持 URL，保留旧页面或文件并指向新地址。旧仓库文件链接不能只靠新站重定向兼容。

## 枫誓接入

枫誓的中英文介绍、隐私政策和用户支持位于 `src/content/apps/mapleoath/{en,zh}/`。产品文案依据 `/Users/wangrq/Documents/Project/MapleOath/docs/appstore/上架材料.md`，支持说明同时核对本地 App 的设置、学习进度和购买实现。iPhone、iOS 17+ 依据 Xcode 工程确认。当前标记为 `coming-soon`；取得公开的 App Store 地址后，在 `src/data/apps.json` 填写 `appStoreUrl` 并切换为 `available`。

隐私政策保留提供的中英文正文和 2026-11-15 日期，支持邮箱使用网站已有的 `wrq142857@gmail.com`。英文隐私政策、支持页和介绍页可分别用于 App Store Connect 的 Privacy Policy URL、Support URL 和 Marketing URL。

图标来自 `MapleOath/Assets.xcassets/AppIcon.appiconset/AppIcon.png`；12 张宣传图来自 `docs/appstore/screenshots/{en,zh-Hans}/1.png` 至 `6.png`，按原比例缩为 880 × 1912 的 WebP，保留标题、配色与放大区域。英文页面使用英文图，中文页面使用中文图，图片可点开查看。第 5 张中的信息核实日期为 2026-11-15，已在截图说明中标注。

## Anglepop 上架接入

App Store Connect 填英文政策与支持 URL；Marketing URL 可填英文介绍页。Anglepop 设置页添加「隐私政策」和「联系支持」入口，分别打开对应页面。本仓库只负责官网，未改动 iOS 客户端。

官网按当前实现描述：本机进度、288 主线关、75 内置每日挑战轮转、每天主动免费领取 1 张提示卡、历史轨迹一次性内购。价格由 App Store 展示。官网未宣传尚未开放的提示卡购买、云同步或永久轨迹档案。

公开署名 **啵啵的猫粮计划**，邮箱 **wrq142857@gmail.com**，在 `src/data/site.ts` 维护。正文也包含邮箱，修改时同步更新 Markdown。后续增加 SDK、广告、在线功能或改变邮件处理方式时，应更新双语政策和生效日期。

## 素材来源

工作室的猫脸标志、猫碗图和首页插画位于 `public/images/studio/`。首屏按屏幕尺寸加载透明 WebP。插画取材于两只猫的真实照片，虎斑啵啵在电脑旁打盹，体格更大的黑白猫嘿嘿卧在右侧。[插画原图](src/assets/studio/bobo-and-heihei-at-desk.png) · [2.0 改版验证记录](docs/VERIFICATION.md)

归档产品 Anglepop 的图标来自该 App 的 `AppIcon.png`，截图来自实际运行的首页、游戏中和选关界面。正文使用系统字体。中文首页的两处宋体标题使用自托管的 Noto Serif SC 字集，覆盖这两行文字，字体文件为 3,808 字节。[字体许可](public/licenses/noto-serif-sc.txt)

牌感图标、四语 App 截图和牌面来源见 [牌感素材说明](docs/TILESENSE.md)。网页教程与 App 内的动态练习分别维护。

打卡鸭的介绍、权限边界、隐私政策和支持内容来自 [CheckInDuck-WWW](https://github.com/wbshm/CheckInDuck-WWW)，迁入版本为 `0b89b0ae808b589e06b322c8832ea4f3ec448a3d`。新版介绍和支持页依据 CheckInDuck 工程更新。图标来自 `AppIcon.appiconset/1024.png`，中英文各 7 张截图来自 `docs/app-store/screenshots/2026-12-18-paper/upload`，按商店顺序转为 WebP。隐私政策沿用原生效日期 `2026-03-29`，新增对应中文版本。iOS 16 最低版本依据本机 CheckInDuck App 工程的部署设置确认。

打卡鸭已在 App Store 上线，2026-10-12 核实中国及美国商店均可查询，下载地址为 [CheckInDuck / 打卡鸭](https://apps.apple.com/app/id6760517368)，状态为 `available`。中英首页和介绍页均提供下载按钮。原仓库和旧站地址未修改；App Store Connect 或 App 内的官网、隐私与支持入口可使用本仓库对应地址。迁入详情见 [打卡鸭迁入记录](docs/CHECKINDUCK-MIGRATION.md)。
