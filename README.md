# MatChem Toolbox（材料化学随身工具箱）

一个面向材料化学日常实验与学习的轻量级本地网页工具箱（当前版本 **v0.3**），同时也是练习 **Orca IDE + Git + Worktree + PR** 现代软件工程流程的实战项目。

## 当前功能（v0.3）

- **模块 1：摩尔质量与元素组成计算器**
  - 支持常见无机物、配合物与嵌套括号（如 `Al2(SO4)3`、`Fe4[Fe(CN)6]3`）
  - 支持水合物（使用 `·` 或 `*` 分隔，如 `CuSO4·5H2O`）
  - 支持材料化学常见的非整比/掺杂化学式（如 `LiNi0.8Mn0.1Co0.1O2`、`La0.7Sr0.3MnO3`）
  - 自动输出摩尔质量（g/mol）及各元素质量分数（wt%）
- **模块 2：溶液配制与固体称量计算器**
  - 根据溶质化学式、目标浓度（`mol/L` / `mmol/L`）、目标体积（`mL` / `L`）及试剂纯度（%）自动计算所需摩尔数、理论纯品质量与实际称量质量
- **模块 3：材料常用单位换算器**
  - 能量/光谱一键互转：`eV`、`kJ/mol`、`cm⁻¹`、`nm`
  - 常用温标互转：`℃`、`K`、`℉`（内置绝对零度边界校验）
- **模块 4：XRD 布拉格方程换算器**
  - 基于布拉格方程 $n\lambda = 2d\sin\theta$，内置 Cu Kα / Co Kα / Mo Kα 靶材波长及自定义波长
  - 支持 $2\theta \leftrightarrow d$ 双向换算与衍射级数 $n$ 设置

## 迭代进度

- [x] 摩尔质量与元素组成计算器（v0.1）
- [x] 溶液配制与固体称量计算器（v0.2）
- [x] 材料常用单位换算器（v0.3）
- [x] XRD 布拉格方程 $2\theta \leftrightarrow d$ 换算器（v0.3）
- [x] 零依赖自动化测试与 GitHub Actions CI 检查
- [ ] 计算历史记录与 CSV 导出（`feature/export-csv`）

## 使用方式

直接用浏览器（或 Orca 内置浏览器）打开项目根目录下的 `index.html` 即可运行，无需安装任何依赖。

## 运行自动化测试

项目使用 Node.js 内置测试运行器（`node:test` 与 `node:assert/strict`，零第三方依赖），在项目根目录执行：

```bash
node --test
```

每次向 `main` 分支提交或发起 Pull Request 时，GitHub Actions（`.github/workflows/ci.yml`）会自动在 Node.js 20 环境下运行 `node --test`。
