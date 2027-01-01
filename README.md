# 真封神 · 怪物与 NPC 贴图重绘

神将与雪豹已完成。本轮只重绘场景怪物和 NPC 的材质。每次一张，收到「继续」后按任务卡末尾的下一张推进。

**[001 草精](cards/mon002_a.md)　[002 宋异人](cards/npc007_a.md)　[003 紫晶怪](cards/mon043.md)**

[全部任务](INDEX.md) · [Gemini 指令](GEMINI.md) · [回图验收](WORKFLOW.md) · [回图记录](https://github.com/Benson-Zheng/zfs-art/issues)

## 发给 Gemini App

~~~text
请打开 https://github.com/Benson-Zheng/zfs-art 的 main 分支，按 GEMINI.md 执行。神将与坐骑已经完成，跳过旧版任务。从 cards/mon002_a.md 的草精开始，读取 inputs/monsters/mon002_a.png 原图，按任务卡直接重绘，输出一张平面 UV 贴图。我说继续时再做下一张。无法读取图片时，请只告诉我需要附上的 PNG 路径。
~~~

如果 Gemini 无权读取私库或只能看到文本，请在任务卡点原图下载 PNG，将它和卡片提示词一起发送。解压仓库 ZIP 后打开 index.html，可离线选图、复制提示词和叠加对比。

## 本轮范围

扫描 63 张本地场景，按角色实际使用的贴图去重。涵盖 150 个怪物模型、40 个 NPC 模型，合并重叠后共 177 个模型。383 张是待重绘的贴图数，包含不同配色和首领变体。

| 用途 | 贴图数 | 输入目录 |
|---|---:|---|
| 怪物专用 | 306 | [monsters](inputs/monsters) |
| NPC 专用 | 56 | [npc](inputs/npc) |
| 两者共用 | 21 | [shared](inputs/shared) |

以本地 monster_hd 暂存场景优先，其余使用主工程 android/assets/scenes。按场景类型 1 和 0 分类，跳过类型 2 的环境物件。本轮也跳过复用神将模型的天煞·哪吒与天煞·雷震子。普通剧情 NPC 仍按场景模型处理，例如剧情杨戬使用 mon200，与召唤神将 mon301 分开。

[上一版素材和神将记录](https://github.com/Benson-Zheng/zfs-art/tree/art-v1) · [游戏主工程](https://github.com/Benson-Zheng/zfs-remake)
