---
title: 🧪 实验台
aside: false
---

# 🧪 实验台

先练结构和口径，再在实际办公软件中完成原生文件。这里可以编辑文档大纲、组织五页汇报、计算预算与分类汇总，下载 Markdown 或 UTF-8 CSV。

可以直接选择[文档大纲](/playground/?mode=document)、[汇报结构](/playground/?mode=slides)或[预算表](/playground/?mode=budget)。切换练习会保留本页的编辑。分享链接只会带上练习类型，填写的内容留在本机。

<OfficePlayground />

## 能力与边界

页面使用本地固定逻辑，不运行 Word、PowerPoint 或 Excel，不执行输入的公式，不导入或生成 `.docx/.pptx/.xlsx`。文档预览展示会议纪要与行动表，汇报预览展示内容卡片，预算按分计算。

点击“保存草稿”会将三项练习一起写入当前浏览器的本地存储，包括还在填写的行动项和预算明细。点击“恢复草稿”会用上次保存的内容替换三项练习并切回保存时的练习类型。刷新只保留链接中的练习类型，请先保存编辑。共用设备上完成后可点击“清除保存”。

文档大纲按会议纪要模板组织。填写日期、参与者和记录人，分开记录已达成决定与待确认问题。最多添加 30 条行动项，每条包含事项、负责人、截止日期和状态。预览和 Markdown 中会标出待填写的内容，分享前请检查并补齐审阅记录。

预算汇总和 CSV 导出要求填妥每一行的项目、分类和金额。金额支持 0 到 1000000 元、最多两位小数，空值和负金额会提示错误。差额为实际减预算，总预算为 0 时不计算支出占比。文本导出为 CSV 时会转义引号，并把可能触发公式的文本标记为文字。

## 下一步

- 文档大纲 → [会议纪要](/scenarios/meeting-notes) → [Word 样式](/products/word/layout)。
- 汇报结构 → [月度汇报](/scenarios/monthly-report) → [演示设计](/products/powerpoint/design)。
- 预算表 → [费用分析](/scenarios/budget-analysis) → [Excel 公式](/products/excel/formulas)。
