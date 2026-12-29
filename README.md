# 汉字笔顺

[笔顺规律](https://xinde.github.io/hanzi-bishun/) · [组合结构](https://xinde.github.io/hanzi-bishun/#清) · [偏旁部件](https://xinde.github.io/hanzi-bishun/#偏旁) · [24 页练习册](https://xinde.github.io/hanzi-bishun/workbook.pdf)

用 72 个例字学习简体字的笔顺和组合写法。先看整字，再看某个部件从第几笔开始、在哪一笔结束。田字格里的红色表示当前笔画或选中的部分，浅色轮廓表示后续笔画。

## 安装和离线学习

1. 联网打开[汉字笔顺](https://xinde.github.io/hanzi-bishun/)，点击右上角的“安装”。支持安装提示的浏览器会显示确认按钮。在 iPhone 或 iPad 上可通过 Safari 的“共享”选择“添加到主屏幕”。Mac 上也可以在 Safari 的“文件”菜单选择“添加到程序坞”。
2. 第一次从安装好的应用进入时保持联网，等页底出现“可离线学习”。课程、偏旁字库、字体、插画和整册 PDF 共约 4.7 MB。即使此前没有点开过某个偏旁，断网后也可以查找和播放。外部参考链接仍需联网。
3. 点击顶部四角形图标进入全屏。用同一个按钮退出，也可以按 Esc。系统限制网页全屏时，可切换到专注模式放大书写区。
4. 联网打开、恢复网络或长时间使用时，应用会检查更新。新版资料校验完成后会在空闲时自动切换，保留当前例字和播放速度。点击页底的离线状态也可手动检查更新。若清除了浏览器数据或系统回收了缓存，请联网重新打开。

## 从一个字学一组字

- [清、晴、情](https://xinde.github.io/hanzi-bishun/#清)的右边都是“青”。点田字格下的“三点水”或“青”可以单独看这一段。点“拆开练”里的部件，再选“单练这部分”，可以把它从例字中取出放大。
- [车和辆](https://xinde.github.io/hanzi-bishun/#偏旁/车/辆)能看出偏旁的变化。单写“车”最后两笔是横、竖，在“辆”里变成竖、提。
- [国字框](https://xinde.github.io/hanzi-bishun/#偏旁/围字框/国)的三笔并不连续。书写“国”时，先写竖、横折，等里面的“玉”完成后再写底横。
- [己、已、巳](https://xinde.github.io/hanzi-bishun/#偏旁/已)的三笔名称相同。对比第三笔起笔的高度，可以分清开口、半开口和封口。
- [走之底、建之底和走字旁](https://xinde.github.io/hanzi-bishun/#远)外形相近。“远、建”先写里面，“起”先写走字旁。

## 课程

| 笔顺规律与易错字 | 例字 | 组合结构 | 例字 |
| --- | --- | --- | --- |
| 先横后竖 | 木 十 土 | 左右结构 | 清 晴 情 |
| 先撇后捺 | 人 大 八 | 左中右结构 | 树 谢 班 |
| 从上到下 | 三 天 京 | 上下结构 | 字 杏 想 |
| 从左到右 | 林 明 好 | 上中下结构 | 茶 算 鼻 |
| 先外后里 | 月 同 内 | 左上包围 | 床 病 房 |
| 先外后里再封口 | 国 回 日 | 右上包围 | 句 包 司 |
| 先中间后两边 | 小 水 山 | 左下包围 | 远 建 起 |
| 先里后外 | 近 过 凶 | 上三包围 | 问 间 闻 |
| 撇的先后 | 火 方 必 | 下三包围 | 画 击 幽 |
| 点的先后 | 半 办 为 | 左三包围 | 区 医 匠 |
| 转折不抬笔 | 弓 已 呢 | 全包围 | 团 因 困 |
| | | 镶嵌结构 | 坐 巫 爽 |
| | | 品字形 | 品 晶 森 |

独体字可以直接按笔画练。合体字的书写分段以实际落笔顺序为准，分段用于指导书写，未必等同于字源分析。多音字的注音选取常见读音。

“偏旁部件”可按名称、字形、收录的例字或笔画数查找。搜“树”能看到木、又、寸分别对应哪几笔。搜“呢”能看到口和尼，再往下可以看尼里面的尸和匕。

字形索引按《现代常用字部件及部件名称规范》整理了 441 组、514 个部件，另列 30 个教学补充，如足字旁和“青”。名称按常用教学说法显示，检索时也可用别名。部件表与字典的检字部首表用途不同。

“例字总览”中的 PDF 包含全部 24 组主课，每组一页，附分步图、描红、空白田字格以及跳回动画的二维码和链接。部件库按需打印，可先选一个例字练习其中的偏旁，再点“打印字帖”。

## 部署到自己的域名

在源码目录运行 `node scripts/export-static.mjs ./dist`，将新生成的 `dist/` 里的全部内容上传至网站目录。输出目录应为空。独立域名与子目录都可以使用，目录网址末尾保留斜杠。服务器提供 HTTPS 静态文件即可。

从实际网址打开应用，在“例字总览”中点击“下载整册”，也可以直接打开部署目录下的 `#workbook` 链接。整册 PDF 和单组打印的二维码、页脚链接都在浏览器本地生成，使用当前访问的域名、端口和子目录，分别定位到对应的课或偏旁。制作公开字帖时要使用读者可以访问的公开地址。已保存的 PDF 和已印出的二维码不会随域名变化。

部署包中的 `workbook-source.bin` 是离线模板，需一并上传。仓库里的 `workbook.pdf` 是 GitHub Pages 版的静态文件，不应作为自建站的下载地址。旧版站点升级时，请替换整套静态文件，分享新站点的 `#workbook` 链接。

## 本地运行与测试

直接打开 `index.html` 即可看笔顺。测试安装、离线和更新时，请使用 HTTPS 或在本机运行 `python3 -m http.server 8000 --bind 127.0.0.1`，访问 `http://127.0.0.1:8000/`。服务工作线程按所在目录生效，不拦截其他 GitHub Pages 项目。

发布前用 Node.js 运行以下命令。第一条按文件内容生成离线版本号和完整性校验值，把生成的 `sw.js` 随站点一起提交。旧版会保留到新版资源全部就绪。

```sh
node scripts/sync-pwa.mjs
node --test tests/*.test.mjs
```

测试覆盖例字、笔顺、偏旁、安装清单、离线资源、更新失败回退、项目缓存隔离和 PDF 分段读取。

- `lessons.js` 和 `structures.js` 包含主课说明、提示及书写分段。
- `catalog.js` 保存部件名称、别名、例字、笔画下标、笔画名称与编码。下标从零开始，允许跨过其他笔画。
- `components.js` 生成单练字形并提供检索。`player.js` 沿每笔的中线显示轮廓内的墨迹。
- `print.js` 按 A4 版式排印。`workbook.pdf` 为 24 组页面打印结果的合集。
- `manifest.webmanifest` 定义安装信息与三个课程快捷入口。`pwa.js` 管理安装、全屏、离线状态和更新。`sw.js` 只缓存本站列出的资源。

## 来源与许可

- 整字笔顺依据教育部、国家语委发布的[《通用规范汉字笔顺规范》GF 0023-2020](https://www.moe.gov.cn/jyb_xwfb/moe_2082/siju/yywzxxgls/ztzl_yywzgfbz/202103/t20210318_520473.html)。书写时区分具体笔形，例如“火”的两个撇分别标为短撇和长撇。
- 部件范围与分组参考[《现代常用字部件及部件名称规范》GF 0014-2009](https://www.moe.gov.cn/jyb_xwfb/moe_2082/siju/yywzxxgls/ztzl_yywzgfbz/201001/t20100115_75696.html)。合体字的 12 种结构参考 [GF 0017-2013 的术语定义](https://www.moe.gov.cn/ewebeditor/uploadfile/2015/03/02/20150302164910787.pdf#page=5)，另用一组品字形展示相同部件的重复组合。
- 例字读音和笔画名参考 [pypinyin](https://github.com/mozillazg/python-pinyin)（[许可](licenses/pypinyin.txt)）、[cnchar-order 3.2.6](https://github.com/theajack/cnchar)（[许可](licenses/cnchar-order.txt)）及[《中小学书法教育指导纲要》](https://www.moe.gov.cn/srcsite/A26/s8001/201301/t20130125_147389.html)。页面使用整理后的笔画名，五类序号单独核对。
- 字形轮廓和中线节选自 [Hanzi Writer Data 2.0.1](https://github.com/chanind/hanzi-writer-data) 与 [Make Me a Hanzi](https://github.com/skishore/makemeahanzi)。对照规范逐笔图调整了“冉、盖、虐、兜”的笔画顺序。源字型为 Arphic PL KaitiM GB 和 UKai。Copyright 1999 Arphic Technology Co., Ltd. Copyright 2016 Shaunak Kishore. 字形数据按文鼎公众授权书提供，不附担保。可按许可复制、修改及再分发，详见[中文许可](licenses/ARPHICPL-zh.txt)和[英文许可](licenses/ARPHICPL.txt)。
- 题字使用 [Ma Shan Zheng](licenses/MaShanZheng-OFL.txt)，标题使用 [Noto Serif SC](licenses/NotoSerifSC-OFL.txt)，均为 Google Fonts 提供的子集，按 SIL Open Font License 1.1 分发。
- 浏览器端生成二维码使用 [Project Nayuki 的二维码库](https://www.nayuki.io/page/qr-code-generator-library)（由 @rc-component/qrcode 2.0.0 整理，[许可](licenses/qr.txt)）。PDF 页脚由 [pdf-lib 1.17.1](https://pdf-lib.js.org/) 写入（[许可](licenses/pdf-lib.txt)）。
- [梅枝与麻雀](assets/plum.webp)由内置 ImageGen 生成。汉字和分步图均使用核对过的笔画数据绘制。
