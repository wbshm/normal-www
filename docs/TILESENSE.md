# 牌感网页课程

2026-12-13 核对。英文没有语言前缀，简中用 `/zh`，台湾繁中用 `/zh-tw`，日文用 `/ja`。保留原有中英文介绍、支持和隐私网址，以及日文隐私网址。旧 App 使用的 `#zh`、`#zh-hant`、`#ja`、`#en` 在简中支持页和隐私页定位到明确可点的语言链接。四语隐私政策描述 iOS App，主站网页仍使用原有 Umami 配置。

## 内容来源与维护

- `src/data/tilesense-courses.json` 只保存课程 ID、七单元、四语地图标题、课序、免费标志和产品档案指纹。取自 Ma 的 1.6 Build 11 档案、学习地图和字符串目录。网页的台麻课表与截图标有 1.6 版本提示。2026-12-13 核对 Apple 时日、台、美上架版为 1.5。发布前重新核实台麻课序、截图、权限与商店地区。
- `src/content/tilesense/` 按稳定课 ID 存放 50 个教学主题，复用课程中适合独立阅读的概念说明，另写了网页题目、推导、误区和答案。不要复制完整的内部课表和题库。每个主题有唯一的玩法内 slug。调整课序不要修改 slug。跨规则复用前检查 notes 与 taiwanDiagram，尤其是振听、八番、第五组面子和十六张特殊型。
- 三条路线从 `/apps/tilesense/learn/{riichi,mcr,taiwan}/` 开始，共 104 个课位，每个课位提供 4 种语言。主页、支持、隐私 12 页，目录 12 页，教程 416 页。页面和课程图片入库，网站构建不读取 Ma。主站是所有牌感页面的规范地址，镜像仅保留访问和本地切换功能。
- 课程问题与说明位于 copy。日文、英文按各地表达维护。简中更新后通过下方命令生成繁中，核对台湾术语。英文使用美式英语并链接美区商店。修改任一课的实质内容要更新其 updated 字段。
- 日麻讲解以[最高位战规则](https://saikouisen.com/wordpress/wp-content/uploads/fe9d1f2e3f4994352345f3eb5245e586.pdf)为参照，计分题明确本场和供托假设。国标参见[欧洲麻将协会 MCR 规则](https://mahjong-europe.org/portal/images/docs/mcr_EN.pdf)。台湾按牌感示例桌规，特殊牌型、底台、补花方式先核实当地约定。
- 牌图用空格分组，m 万、p 筒、s 条、z 字牌，1–7z 为东南西北白发中。日式牌图来自蔡蜜的 [Wikimedia Commons 作品](https://commons.wikimedia.org/wiki/File:Mahjong_1s.svg)，沿用 Ma 的去底版本，牌框由 CSS 或分享图绘制，改编牌图继续使用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。港式与台湾牌图来自 [samoheen/mahjong-tiles](https://github.com/samoheen/mahjong-tiles)，CC0。截图来自 Ma 的 `docs/appstore/screenshots/raw`，按本地语种压缩为 780 和 480 像素宽的 WebP。App 图标沿用本站素材。
- 修改牌例或顺序后运行 `node scripts/tilesense-cards.mjs` 重新生成 1200 × 630 分享图。使用站点 Astro 安装的 sharp。分享卡共用数字课序和牌面，标题与摘要按语言输出。

## 展开目录与随课练习

- 介绍页、课程目录和独立课文共用 `Reader.astro` 和 `Directory.astro`。宽度达到 700 像素时，左栏按单元展开子课，默认只展开当前单元，也可以展开全部。右栏只显示一课的正文和交互练习。更窄的屏幕通过「课程目录」打开左侧抽屉。关闭脚本后仍可展开原生目录、打开独立课文和查看解析。
- 在介绍页和目录页选课时，按需读取同域静态课文，保持当前网址，切换语言可直达所选课文。同一玩法内切课再返回，保留本页已点选的牌和答题状态，刷新后清除。独立课文页切课时同步标题、分享网址与语言链接。
- `src/data/tilesense-choices.json` 按课 ID 保存原有网页思考题的选项。第一项是正确答案，后面是干扰项，显示顺序在构建时确定。选项可以用牌码、数字或 `tilesense-practice.json` 中的翻译键。改题时一起核对题干、图、选项和解析。繁中交互文案与课文一起生成。
- `tilesense-discards.json` 只适用于搭子课两副固定手牌，记录每种舍牌对应的向听数和进张种类。计算剩余张数时扣除原手牌，包括刚舍出的牌。改牌后重新跑参考算法核对。有效牌计数器只计算一条、四条。其他 48 个教学主题的 99 步练习保存在 `src/data/tilesense-drills.json`，按课 ID 组织。每课从点击手牌或整组开始，后续可点选候选进张或数值。多选不计顺序。每步的 `replace` 以原始牌例为基准替换指定分组，空串表示移除。保持分组与牌码一致。修改练习时同步审校题干、反馈及玩法差异，用下方命令生成繁中并验证。
- `public/scripts/tilesense-learn.js` 只在牌感学习页加载。交互在浏览器内完成，不保存或上报答案。验收时检查单元开合、选课、语言及玩法切换、前进后退、点牌反馈、计数上下限、答错重试、答对展开以及正文加载失败时的独立链接。

## 验收与发布

在网站仓库运行。第一个命令组只在核对 iOS 课程时需要，使用 Python 3.10+ 和安装了 Swift 的 macOS。把 MA 设为 App 仓库的绝对路径。

```sh
(cd "$MA" && python3 tools/product_docs.py --check)
python3 scripts/tilesense-traditional.py "$MA"
# 简中调整后再使用 --write，并审查生成差异
python3 scripts/tilesense-audit.py "$MA"
```

常规部署和 CI 只需 Node。两种构建都要验证。

```sh
npm run check && npm run build && npm run verify
(ASTRO_SITE=https://wangrq.cn ASTRO_BASE=/; export ASTRO_SITE ASTRO_BASE; npm run check && npm run build && npm run verify)
```

用手机宽度检查首屏与每单元课程。禁用 JS 后用 Tab、Enter 展开解析，切换到相同课的另外三种语言。截图支持无 JS 的原图链接。用 Lighthouse 移动模式检查介绍页、目录和第 8 课。推送 main 会发布 GitHub Pages，本机 main 提交也可能触发主站部署。

## 线上复查

确认[主站 sitemap](https://wangrq.cn/sitemap.xml)包含四语教程，抽查站点与镜像的选课、练习和语言切换。日文课程的 App Store 链接统一使用 `tilesense_web_ja`，仅主站启用 Umami 页面统计。
