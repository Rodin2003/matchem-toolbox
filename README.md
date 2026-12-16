# MatChem Toolbox（材料化学随身工具箱）

一个面向材料化学日常实验与学习的轻量级本地网页工具箱，同时也是练习 **Orca IDE + Git + Worktree + PR** 现代软件工程流程的实战项目。

## 当前功能

- **v0.1 摩尔质量与元素组成计算器**
  - 支持常见无机物、配合物与嵌套括号（如 `Al2(SO4)3`、`Fe4[Fe(CN)6]3`）
  - 支持水合物（使用 `·` 或 `*` 分隔，如 `CuSO4·5H2O`）
  - 支持材料化学常见的非整比/掺杂化学式（如 `LiNi0.8Mn0.1Co0.1O2`、`La0.7Sr0.3MnO3`）
  - 自动输出摩尔质量（g/mol）及各元素质量分数（wt%）

## 后续迭代计划（用新工作区 + PR 逐步完成）

- [ ] 溶液配制与固体称量计算器（`feature/solution-calc`）
- [ ] XRD 布拉格方程 $2\theta \leftrightarrow d$ 换算器（`feature/xrd-bragg`）
- [ ] 计算历史记录与 CSV 导出（`feature/export-csv`）
- [ ] 自动化测试与 GitHub Actions CI 检查

## 使用方式

直接用浏览器（或 Orca 内置浏览器）打开项目根目录下的 `index.html` 即可运行，无需安装任何依赖。
