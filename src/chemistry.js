/**
 * 材料化学核心计算模块（零依赖，兼容浏览器与 Node.js 测试）
 */
(function (global) {
  "use strict";

  // 标准相对原子质量表（IUPAC）
  const ELEMENTS = {
    H:  { name: "氢", weight: 1.008 },
    He: { name: "氦", weight: 4.0026 },
    Li: { name: "锂", weight: 6.94 },
    Be: { name: "铍", weight: 9.0122 },
    B:  { name: "硼", weight: 10.81 },
    C:  { name: "碳", weight: 12.011 },
    N:  { name: "氮", weight: 14.007 },
    O:  { name: "氧", weight: 15.999 },
    F:  { name: "氟", weight: 18.998 },
    Ne: { name: "氖", weight: 20.180 },
    Na: { name: "钠", weight: 22.990 },
    Mg: { name: "镁", weight: 24.305 },
    Al: { name: "铝", weight: 26.982 },
    Si: { name: "硅", weight: 28.085 },
    P:  { name: "磷", weight: 30.974 },
    S:  { name: "硫", weight: 32.06 },
    Cl: { name: "氯", weight: 35.45 },
    Ar: { name: "氩", weight: 39.948 },
    K:  { name: "钾", weight: 39.098 },
    Ca: { name: "钙", weight: 40.078 },
    Sc: { name: "钪", weight: 44.956 },
    Ti: { name: "钛", weight: 47.867 },
    V:  { name: "钒", weight: 50.942 },
    Cr: { name: "铬", weight: 51.996 },
    Mn: { name: "锰", weight: 54.938 },
    Fe: { name: "铁", weight: 55.845 },
    Co: { name: "钴", weight: 58.933 },
    Ni: { name: "镍", weight: 58.693 },
    Cu: { name: "铜", weight: 63.546 },
    Zn: { name: "锌", weight: 65.38 },
    Ga: { name: "镓", weight: 69.723 },
    Ge: { name: "锗", weight: 72.630 },
    As: { name: "砷", weight: 74.922 },
    Se: { name: "硒", weight: 78.971 },
    Br: { name: "溴", weight: 79.904 },
    Kr: { name: "氪", weight: 83.798 },
    Rb: { name: "铷", weight: 85.468 },
    Sr: { name: "锶", weight: 87.62 },
    Y:  { name: "钇", weight: 88.906 },
    Zr: { name: "锆", weight: 91.224 },
    Nb: { name: "铌", weight: 92.906 },
    Mo: { name: "钼", weight: 95.95 },
    Tc: { name: "锝", weight: 98.0 },
    Ru: { name: "钌", weight: 101.07 },
    Rh: { name: "铑", weight: 102.91 },
    Pd: { name: "钯", weight: 106.42 },
    Ag: { name: "银", weight: 107.87 },
    Cd: { name: "镉", weight: 112.41 },
    In: { name: "铟", weight: 114.82 },
    Sn: { name: "锡", weight: 118.71 },
    Sb: { name: "锑", weight: 121.76 },
    Te: { name: "碲", weight: 127.60 },
    I:  { name: "碘", weight: 126.90 },
    Xe: { name: "氙", weight: 131.29 },
    Cs: { name: "铯", weight: 132.91 },
    Ba: { name: "钡", weight: 137.33 },
    La: { name: "镧", weight: 138.91 },
    Ce: { name: "铈", weight: 140.12 },
    Pr: { name: "镨", weight: 140.91 },
    Nd: { name: "钕", weight: 144.24 },
    Pm: { name: "钷", weight: 145.0 },
    Sm: { name: "钐", weight: 150.36 },
    Eu: { name: "铕", weight: 151.96 },
    Gd: { name: "钆", weight: 157.25 },
    Tb: { name: "铽", weight: 158.93 },
    Dy: { name: "镝", weight: 162.50 },
    Ho: { name: "钬", weight: 164.93 },
    Er: { name: "铒", weight: 167.26 },
    Tm: { name: "铥", weight: 168.93 },
    Yb: { name: "镱", weight: 173.05 },
    Lu: { name: "镥", weight: 174.97 },
    Hf: { name: "铪", weight: 178.49 },
    Ta: { name: "钽", weight: 180.95 },
    W:  { name: "钨", weight: 183.84 },
    Re: { name: "铼", weight: 186.21 },
    Os: { name: "锇", weight: 190.23 },
    Ir: { name: "铱", weight: 192.22 },
    Pt: { name: "铂", weight: 195.08 },
    Au: { name: "金", weight: 196.97 },
    Hg: { name: "汞", weight: 200.59 },
    Tl: { name: "铊", weight: 204.38 },
    Pb: { name: "铅", weight: 207.2 },
    Bi: { name: "铋", weight: 208.98 },
    Po: { name: "钋", weight: 209.0 },
    At: { name: "砹", weight: 210.0 },
    Rn: { name: "氡", weight: 222.0 },
    Fr: { name: "钫", weight: 223.0 },
    Ra: { name: "镭", weight: 226.0 },
    Ac: { name: "锕", weight: 227.0 },
    Th: { name: "钍", weight: 232.04 },
    Pa: { name: "镤", weight: 231.04 },
    U:  { name: "铀", weight: 238.03 }
  };

  /**
   * 解析不含水合物分隔符的单个化学式片段，支持括号与小数计量数
   */
  function parseSegment(segment) {
    const clean = segment.trim();
    if (!clean) {
      throw new Error("化学式包含空白片段，请检查分隔符（· 或 *）前后是否完整。");
    }

    // 处理前导系数（例如 5H2O 中的 5）
    let idx = 0;
    let leadingCoeff = 1;
    const leadMatch = clean.match(/^(\d+(?:\.\d+)?)/);
    if (leadMatch) {
      leadingCoeff = parseFloat(leadMatch[1]);
      idx = leadMatch[1].length;
    }

    const stack = [{}];
    const bracketPairs = { "(": ")", "[": "]" };
    const openStack = [];

    function readNumber() {
      const slice = clean.slice(idx);
      const match = slice.match(/^(\d+(?:\.\d+)?)/);
      if (!match) return 1;
      idx += match[1].length;
      const value = parseFloat(match[1]);
      if (!Number.isFinite(value) || value <= 0) {
        throw new Error(`非法化学计量数：${match[1]}`);
      }
      return value;
    }

    while (idx < clean.length) {
      const ch = clean[idx];

      if (ch === "(" || ch === "[") {
        stack.push({});
        openStack.push(ch);
        idx += 1;
      } else if (ch === ")" || ch === "]") {
        if (openStack.length === 0) {
          throw new Error(`发现多余的右括号 "${ch}"`);
        }
        const expectedOpen = openStack.pop();
        if (bracketPairs[expectedOpen] !== ch) {
          throw new Error(`括号不匹配："${expectedOpen}" 与 "${ch}"`);
        }
        idx += 1;
        const multiplier = readNumber();
        const groupCounts = stack.pop();
        const top = stack[stack.length - 1];
        for (const [symbol, count] of Object.entries(groupCounts)) {
          top[symbol] = (top[symbol] || 0) + count * multiplier;
        }
      } else if (/[A-Z]/.test(ch)) {
        const elMatch = clean.slice(idx).match(/^([A-Z][a-z]?)/);
        const symbol = elMatch[1];
        if (!ELEMENTS[symbol]) {
          throw new Error(`未识别的元素符号："${symbol}"（注意大小写，例如 Co 代表钴，CO 代表一氧化碳）`);
        }
        idx += symbol.length;
        const count = readNumber();
        const top = stack[stack.length - 1];
        top[symbol] = (top[symbol] || 0) + count;
      } else {
        throw new Error(`化学式中包含无法解析的字符："${ch}"`);
      }
    }

    if (openStack.length > 0) {
      throw new Error(`括号未闭合：缺少对应的 "${bracketPairs[openStack[openStack.length - 1]]}"`);
    }

    const finalCounts = stack[0];
    if (Object.keys(finalCounts).length === 0) {
      throw new Error(`片段 "${clean}" 中未找到有效元素`);
    }

    const scaled = {};
    for (const [symbol, count] of Object.entries(finalCounts)) {
      scaled[symbol] = count * leadingCoeff;
    }
    return scaled;
  }

  /**
   * 解析完整化学式（支持 · / • / * 分隔的水合物或加合物）
   */
  function parseFormula(formula) {
    if (typeof formula !== "string" || !formula.trim()) {
      throw new Error("请输入化学式，例如 H2O、CuSO4·5H2O 或 LiNi0.8Mn0.1Co0.1O2");
    }

    const segments = formula.trim().split(/[·•*+]/);
    const totalCounts = {};

    for (const seg of segments) {
      const partCounts = parseSegment(seg);
      for (const [symbol, count] of Object.entries(partCounts)) {
        totalCounts[symbol] = (totalCounts[symbol] || 0) + count;
      }
    }

    return totalCounts;
  }

  /**
   * 计算摩尔质量与各元素质量分数
   */
  function calculateMolarMass(formula) {
    const counts = parseFormula(formula);
    let totalMass = 0;
    let totalAtoms = 0;

    const breakdown = Object.entries(counts).map(([symbol, count]) => {
      const info = ELEMENTS[symbol];
      const subtotalMass = info.weight * count;
      totalMass += subtotalMass;
      totalAtoms += count;
      return {
        symbol,
        name: info.name,
        count,
        atomicWeight: info.weight,
        subtotalMass
      };
    });

    const elements = breakdown.map((item) => ({
      ...item,
      massPercent: (item.subtotalMass / totalMass) * 100
    }));

    return {
      formula: formula.trim(),
      molarMass: totalMass,
      totalAtoms,
      elements
    };
  }

  /**
   * 计算配制目标溶液所需的溶质摩尔数、理论纯品质量与实际称量质量
   * @param {Object} params
   * @param {string} params.formula 溶质化学式
   * @param {number} params.concentrationMolL 目标浓度 (mol/L)
   * @param {number} params.volumeMl 目标体积 (mL)
   * @param {number} [params.purityPercent=100] 试剂纯度 (%)，范围 (0, 100]
   */
  function calculateSolutionMass(params) {
    if (!params || typeof params !== "object") {
      throw new Error("请提供有效的溶液配制参数。");
    }

    const {
      formula,
      concentrationMolL,
      volumeMl,
      purityPercent = 100
    } = params;

    if (typeof concentrationMolL !== "number" || !Number.isFinite(concentrationMolL) || concentrationMolL <= 0) {
      throw new Error("目标浓度必须为大于 0 的有效数字。");
    }

    if (typeof volumeMl !== "number" || !Number.isFinite(volumeMl) || volumeMl <= 0) {
      throw new Error("目标体积必须为大于 0 的有效数字。");
    }

    if (typeof purityPercent !== "number" || !Number.isFinite(purityPercent) || purityPercent <= 0 || purityPercent > 100) {
      throw new Error("试剂纯度必须在 (0, 100] 范围内（例如 99 表示 99%）。");
    }

    const molarResult = calculateMolarMass(formula);
    const molesNeeded = concentrationMolL * (volumeMl / 1000);
    const pureMassG = molesNeeded * molarResult.molarMass;
    const actualMassG = pureMassG / (purityPercent / 100);
    const actualMassMg = actualMassG * 1000;

    return {
      formula: molarResult.formula,
      molarMass: molarResult.molarMass,
      concentrationMolL,
      volumeMl,
      purityPercent,
      molesNeeded,
      pureMassG,
      actualMassG,
      actualMassMg
    };
  }

  const api = {
    ELEMENTS,
    parseFormula,
    calculateMolarMass,
    calculateSolutionMass
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    global.MatChem = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
