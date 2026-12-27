# 汉字笔顺

[打开笔顺示范](https://xinde.github.io/hanzi-bishun/) · [直接看“火”](https://xinde.github.io/hanzi-bishun/#火) · [整册字帖 PDF](https://xinde.github.io/hanzi-bishun/workbook.pdf)

用 27 个简体字讲解常用笔顺。点击某一笔，可以看到已写的黑色笔画、当前的红色笔画和后面几笔的浅色轮廓。播放速度可在半速到两倍速之间调整。打印时，每组 3 个字各有一行田字格，先描红再独立练习。

| 规律 | 例字 |
| --- | --- |
| 先横后竖 | 木　十　土 |
| 先撇后捺 | 人　大　八 |
| 从上到下 | 三　天　京 |
| 从左到右 | 林　明　好 |
| 先外后里 | 月　同　内 |
| 先外后里再封口 | 国　回　日 |
| 先中间后两边 | 小　水　山 |
| 先里后外 | 近　过　凶 |
| 易错字 | 火　方　必 |

规律用于帮助记忆。同一个字可以同时用到几条规律，具体笔顺请看每个字的分解图。

在“例字总览”中选择“下载整册”可获得 9 页 A4 练习册。每页下方的二维码和链接都指向本组的第一个例字。

## 本地使用

直接打开 `index.html` 即可。字形、字体、插画和脚本均随页面提供，无需安装依赖或连接外部字库。选择例字后可以复制带有字名的地址分享。

用 Node.js 运行 `node --test tests/bishun.test.mjs`，可以检查选字、笔画编号、笔画数量和动画路径。

## 来源与许可

- 逐字笔顺对照教育部、国家语委发布的[《通用规范汉字笔顺规范》GF 0023-2020](https://www.moe.gov.cn/jyb_xwfb/moe_2082/siju/yywzxxgls/ztzl_yywzgfbz/202103/t20210318_520473.html)。笔画名称参考[《中小学书法教育指导纲要》](https://www.moe.gov.cn/srcsite/A26/s8001/201301/t20130125_147389.html)。为便于区分，将“火”的两个撇分别标成短撇和长撇。
- 动画使用 [Hanzi Writer Data 2.0.1](https://github.com/chanind/hanzi-writer-data) 提供的 [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) 楷体数据，仅合并所列 27 字的轮廓和中线。源字型为 Arphic PL KaitiM GB 和 UKai。Copyright 1999 Arphic Technology Co., Ltd. Copyright 2016 Shaunak Kishore. 数据按文鼎公众授权书提供，不附担保。可按许可复制、修改及再分发，详见[中文许可](licenses/ARPHICPL-zh.txt)和[英文许可](licenses/ARPHICPL.txt)。
- 题字使用 [Ma Shan Zheng](licenses/MaShanZheng-OFL.txt)，标题使用 [Noto Serif SC](licenses/NotoSerifSC-OFL.txt)，均为 Google Fonts 提供的子集，按 SIL Open Font License 1.1 分发。
- [梅枝与麻雀](assets/plum.webp)由内置 ImageGen 生成，作为页角装饰。所有例字和分解图均由独立的笔画数据绘制。
