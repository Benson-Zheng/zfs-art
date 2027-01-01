# 真封神 · 贴图重绘工作室

**给 Gemini 的任务是编辑原图并直接出图。** 每次选一张，保留游戏模型采样贴图时使用的布局（UV），只重绘表面材质。首批 83 个任务均待重绘。已有高清源画作为本轮输入，游戏截图仅供验收。

[第一张 · 杨戬](cards/yang_f.md) ｜ [全部任务](INDEX.md) ｜ [Gemini 执行说明](GEMINI.md) ｜ [回图与验收](WORKFLOW.md)

## 在 Gemini App 开始第一张

打开上方任务卡，点原图链接下载 PNG。把图片附到 Gemini App，复制卡片里的提示词发送。如果 Gemini 已能读取此 GitHub 私库和其中的图片，也可以直接发送下面这段。

~~~text
请读取 https://github.com/Benson-Zheng/zfs-art 的 GEMINI.md 和 cards/yang_f.md，打开 inputs/heroes/yang_f.png。现在按任务卡编辑这张原图，直接输出一张重绘后的游戏 UV 贴图。若无法读取 PNG 像素，请只告诉我需要上传哪个文件。不要用想象补图，不要写代码或总结仓库。
~~~

切换任务时，把上文中的卡片和图片路径换成对应任务的路径。私库链接本身不授予访问权限。请勿在对话中粘贴 GitHub 令牌。

| 分组 | 张数 | 示例 |
| --- | ---: | --- |
| 神将与坐骑 | 7 | [哪吒](cards/nezha.md) · [孔宣](cards/kong.md) · [雪豹](cards/snow_leopard.md) |
| 怪物 | 44 | [mon001_a](cards/mon001_a.md) |
| 服饰 | 9 | [衣甲 01](cards/a_wt_m_clo_01.md) |
| 兵器 | 3 | [武器 050](cards/a_weapon050.md) |
| 西岐 | 12 | [城墙](cards/sn002_006_001a.md) · [地表](cards/desert_road.md) |
| 野外 | 8 | [植被](cards/cd001_007.md) · [山石](cards/st_add_stone.md) |

## 通过 GitHub 协作

在本库 Issues 用任务 ID 建条目，标题如 [重绘] yang_f。把候选 PNG 作为附件发在对应条目，记录版本和需要修正的位置。验收后在条目写明采用的版本和主工程提交号，再关闭。避免将多轮大图提交进 Git 历史。附件也应控制访问范围。

下载仓库 ZIP 并解压后双击 index.html，可离线选图、复制提示词和叠加对比。GitHub 网页上直接使用 [任务目录](INDEX.md)。主工程为 [zfs-remake](https://github.com/Benson-Zheng/zfs-remake)，本库只选取部分美术资源及相关处理代码。
