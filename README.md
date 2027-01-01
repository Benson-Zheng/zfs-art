# 真封神 · 怪物与 NPC 贴图重绘

**[继续 033 · 邪灵蜍精](cards/npc049.md)**　[下载原图](inputs/npc/npc049.png)　[复制提示词](prompts/npc049.txt)

001–032 已在本地测试包试装，含 027。033–383 共 351 张待重绘。神将和坐骑已完成。仓库 PNG 是输入素材，试装结果保留在本地。

[任务目录](INDEX.md) · [Gemini 指令](GEMINI.md) · [生成受阻](GEMINI.md#blocked) · [回图验收](WORKFLOW.md)

## 发给 Gemini App

~~~text
请读取 https://github.com/Benson-Zheng/zfs-art 的 main 分支 GEMINI.md。从 cards/npc049.md 开始，按卡片编辑原始 PNG，每次只输出一张 UV 贴图。我说继续时按下一张推进。读不到原图时告诉我所需文件名。遇到权益提示请暂停该项，给出任务编号和下一张路径，等我决定。
~~~

若只能读取文字，下载任务卡中的原图并附上对应提示词。解压 ZIP 打开 index.html 可离线复制提示词和叠加对比。仓库公开，提交素材前请确认有相应使用权限。

## 本轮范围

扫描 63 张本地场景，按角色实际使用的贴图去重。涵盖 150 个怪物模型、40 个 NPC 模型，合并重叠后共 177 个模型。383 张是贴图总数，包含不同配色和首领变体。

| 用途 | 贴图数 | 输入目录 |
|---|---:|---|
| 怪物专用 | 306 | [monsters](inputs/monsters) |
| NPC 专用 | 56 | [npc](inputs/npc) |
| 两者共用 | 21 | [shared](inputs/shared) |

以本地 monster_hd 暂存场景优先，其余使用主工程 android/assets/scenes。按场景类型 1 和 0 分类，跳过类型 2 的环境物件。本轮也跳过复用神将模型的天煞·哪吒与天煞·雷震子。普通剧情 NPC 仍按场景模型处理，例如剧情杨戬使用 mon200，与召唤神将 mon301 分开。

[上一版素材和神将记录](https://github.com/Benson-Zheng/zfs-art/tree/art-v1) · [游戏主工程](https://github.com/Benson-Zheng/zfs-remake)
