# 从原画到游戏贴图

1. 在任务卡取原图，给 Gemini App 发送原图与提示词。把下载的原始回图保存在本地 returns 目录，按 ID-v01.png、ID-v02.png 编号。保留初稿。
2. 解压本库后打开 index.html，选择相同 ID，载入回图。先检查长宽比，再拖动滑块看双影，重点查眼角、嘴角、刃口、衣片外沿与透明边。发现错位就附原图返修，标出偏移部位。示例「恢复左上衣片原有宽度，保持其他区域不变，重新输出整张贴图」。同宽高比不能证明 UV 正确。
3. 在主工程的临时副本中试装。先备份目标文件。普通贴图按游戏目标尺寸重采样 RGB，沿用目标原始 Alpha，检查透明区颜色是否仍被模型采样。不要把棋盘格烘进 RGB。地表做 3×3 拼接检查，建筑核对砖缝、门窗与转角，服饰检查法线贴图是否仍对齐。不要覆盖共享材质，先确认引用范围。
4. 神将回图替换试验副本的 tools/general_art 同名源画，保留现有采样逻辑。运行 node tools/char_pack.js --generals 重烘焙，检查 cel_ 输出。禁止把双格源画直接覆盖单张游戏材质。西岐任务卡指向 jobs.json 映射后的专用目标，重新执行原烘焙会覆盖试装结果。野外和怪物目标需结合所在地图、模型的引用验证。
5. 对比待机正面、侧面、施法与远景。通过后记录任务 ID、回图版本、适用模型、验收截图和回退文件。附件在 GitHub Issue 中共享。主代码库忽略了大部分资源，源码提交不能替代美术文件备份。

## 神将采样顺序

| ID | 模型 | 贴图顺序 |
|---|---|---|
| yang_f | mon301 | npc018_f |
| nezha | mon302 | npc020_a → npc020_b |
| lei | mon303 | npc023_a → npc023_b |
| yuan | mon304 | mon304_a → mon304_b |
| shen | mon305 | npc024_a → npc024_b |
| kong | mon306 | mon306_b → mon306_a |
| snow_leopard | mon305 | 仅在 npc024_b 局部覆盖，保留剑与骑手 |

[原始 UV](reference/uv) · [六将对照](reference/shots/immortals_compare.png) · [面部](reference/shots/immortals_faces.png) · [旧坐骑](reference/shots/immortals_mount_before.png) · [雪豹](reference/shots/snow_leopard_detail.png) · [骑乘](reference/shots/snow_leopard_rider.png)

## 处理代码

[pipeline/tools](pipeline/tools) 保存主工程 879436a 的相关算法快照。general_hd.cjs 负责分区采样和颜色混合，general_mesh.cjs 负责网格修正，general_art_layout.cjs 用于核对左右布局。env_hd 中的 bake.cjs 处理平铺和局部细节，monster_hd 中的 refine.cjs 和 audit_uv.cjs 用于怪物处理与检查。脚本依赖主工程本地资源、清单、Node.js 与 sharp，仅供查阅和在完整工程中使用。完整构建说明见[主工程手册](https://github.com/Benson-Zheng/zfs-remake/blob/879436aae88a28ac90091f8d9a2fb2abaf08925d/GENERAL_ART_WORKFLOW.md)。
