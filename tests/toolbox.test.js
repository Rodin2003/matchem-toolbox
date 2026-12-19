"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const {
  parseFormula,
  calculateMolarMass,
  calculateSolutionMass
} = require("../src/chemistry");
const {
  TARGETS,
  twoThetaToD,
  dToTwoTheta,
  calculateBragg
} = require("../src/xrd");
const {
  convertEnergy,
  convertTemperature
} = require("../src/units");

function assertApprox(actual, expected, tolerance, message) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message || "数值偏差超出容差"}: expected ${actual} to be within ${tolerance} of ${expected}`
  );
}

describe("模块 1：摩尔质量与元素组成 (src/chemistry.js)", () => {
  it("准确计算 H2O 的摩尔质量与元素组成", () => {
    const res = calculateMolarMass("H2O");
    assert.equal(res.formula, "H2O");
    assertApprox(res.molarMass, 18.015, 1e-6, "H2O 摩尔质量");
    assert.equal(res.totalAtoms, 3);
    assert.equal(res.elements.length, 2);

    const totalPercent = res.elements.reduce((sum, el) => sum + el.massPercent, 0);
    assertApprox(totalPercent, 100, 1e-9, "元素质量分数之和");
  });

  it("准确计算水合物 CuSO4·5H2O 的摩尔质量", () => {
    const res = calculateMolarMass("CuSO4·5H2O");
    // 63.546 + 32.06 + 4*15.999 + 5*(2*1.008 + 15.999) = 249.677
    assertApprox(res.molarMass, 249.677, 1e-6, "CuSO4·5H2O 摩尔质量");
    assert.deepEqual(parseFormula("CuSO4·5H2O"), {
      Cu: 1,
      S: 1,
      O: 9,
      H: 10
    });
  });

  it("准确计算非整比材料 LiNi0.8Mn0.1Co0.1O2 (NCM811) 的摩尔质量", () => {
    const res = calculateMolarMass("LiNi0.8Mn0.1Co0.1O2");
    // 6.94 + 0.8*58.693 + 0.1*54.938 + 0.1*58.933 + 2*15.999 = 97.2795
    assertApprox(res.molarMass, 97.2795, 1e-6, "LiNi0.8Mn0.1Co0.1O2 摩尔质量");
    assertApprox(res.totalAtoms, 4, 1e-9, "NCM811 化学式总原子数");
  });

  it("遇到非法元素符号或异常化学式时抛出错误", () => {
    assert.throws(() => calculateMolarMass("Xx2O"), /未识别的元素符号/);
    assert.throws(() => calculateMolarMass("Ab2C3"), /未识别的元素符号/);
    assert.throws(() => calculateMolarMass(""), /请输入化学式/);
    assert.throws(() => calculateMolarMass("Al2(SO43"), /括号未闭合/);
  });
});

describe("模块 2：溶液配制与固体称量 (src/chemistry.js)", () => {
  it("准确计算 CuSO4·5H2O 的称量质量（默认纯度与指定纯度）", () => {
    const pureRes = calculateSolutionMass({
      formula: "CuSO4·5H2O",
      concentrationMolL: 0.1,
      volumeMl: 100
    });
    assertApprox(pureRes.molesNeeded, 0.01, 1e-12, "CuSO4·5H2O 所需摩尔数");
    assertApprox(pureRes.pureMassG, 2.49677, 1e-6, "CuSO4·5H2O 理论纯品质量");
    assertApprox(pureRes.actualMassG, 2.49677, 1e-6, "CuSO4·5H2O 100%纯度称量质量");
    assertApprox(pureRes.actualMassMg, 2496.77, 1e-4, "CuSO4·5H2O 毫克换算");

    const reagentRes = calculateSolutionMass({
      formula: "CuSO4·5H2O",
      concentrationMolL: 0.1,
      volumeMl: 100,
      purityPercent: 99
    });
    assertApprox(reagentRes.actualMassG, 2.49677 / 0.99, 1e-6, "CuSO4·5H2O 99%纯度实际称量质量");
  });

  it("准确计算含纯度 HCl 的称量质量", () => {
    const res = calculateSolutionMass({
      formula: "HCl",
      concentrationMolL: 1,
      volumeMl: 500,
      purityPercent: 37
    });
    // M(HCl) = 1.008 + 35.45 = 36.458; n = 0.5 mol; pure = 18.229 g; actual = 18.229 / 0.37
    assertApprox(res.molarMass, 36.458, 1e-6, "HCl 摩尔质量");
    assertApprox(res.molesNeeded, 0.5, 1e-12, "HCl 所需摩尔数");
    assertApprox(res.pureMassG, 18.229, 1e-6, "HCl 理论纯品质量");
    assertApprox(res.actualMassG, 18.229 / 0.37, 1e-6, "37% HCl 实际称量质量");
    assertApprox(res.actualMassMg, (18.229 / 0.37) * 1000, 1e-3, "37% HCl 实际称量毫克数");
  });

  it("对非正数浓度/体积与非法纯度抛出错误", () => {
    assert.throws(
      () => calculateSolutionMass({ formula: "HCl", concentrationMolL: 0, volumeMl: 100 }),
      /目标浓度必须为大于 0/
    );
    assert.throws(
      () => calculateSolutionMass({ formula: "HCl", concentrationMolL: -0.5, volumeMl: 100 }),
      /目标浓度必须为大于 0/
    );
    assert.throws(
      () => calculateSolutionMass({ formula: "HCl", concentrationMolL: 1, volumeMl: 0 }),
      /目标体积必须为大于 0/
    );
    assert.throws(
      () => calculateSolutionMass({ formula: "HCl", concentrationMolL: 1, volumeMl: -50 }),
      /目标体积必须为大于 0/
    );
    assert.throws(
      () => calculateSolutionMass({ formula: "HCl", concentrationMolL: 1, volumeMl: 100, purityPercent: 0 }),
      /试剂纯度必须在 \(0, 100\] 范围内/
    );
    assert.throws(
      () => calculateSolutionMass({ formula: "HCl", concentrationMolL: 1, volumeMl: 100, purityPercent: -10 }),
      /试剂纯度必须在 \(0, 100\] 范围内/
    );
    assert.throws(
      () => calculateSolutionMass({ formula: "HCl", concentrationMolL: 1, volumeMl: 100, purityPercent: 105 }),
      /试剂纯度必须在 \(0, 100\] 范围内/
    );
  });
});

describe("模块 3：XRD 布拉格方程换算 (src/xrd.js)", () => {
  it("Cu Kα 下 Si 峰 2θ = 28.44° 正算 d 约 3.136 Å", () => {
    const res = twoThetaToD({
      twoTheta: 28.44,
      wavelength: TARGETS.cu.wavelength,
      n: 1
    });
    assert.equal(res.mode, "twoThetaToD");
    assertApprox(res.theta, 14.22, 1e-9, "半衍射角 θ");
    assertApprox(res.d, 3.136, 0.001, "Si (111) 晶面间距 d (Å)");
    assertApprox(res.dNm, res.d / 10, 1e-12, "晶面间距 nm 换算");
  });

  it("2θ → d 与 d → 2θ 互逆一致，且 calculateBragg 入口一致", () => {
    const wavelength = TARGETS.cu.wavelength;
    const forward = calculateBragg({
      mode: "twoThetaToD",
      twoTheta: 28.44,
      wavelength,
      n: 1
    });
    const backward = calculateBragg({
      mode: "dToTwoTheta",
      d: forward.d,
      wavelength,
      n: 1
    });

    assertApprox(backward.twoTheta, 28.44, 1e-9, "n=1 反算 2θ 互逆一致性");
    assertApprox(backward.d, forward.d, 1e-12, "n=1 晶面间距一致");

    const forwardN2 = twoThetaToD({ twoTheta: 58.88, wavelength, n: 2 });
    const backwardN2 = dToTwoTheta({ d: forwardN2.d, wavelength, n: 2 });
    assertApprox(backwardN2.twoTheta, 58.88, 1e-9, "n=2 反算 2θ 互逆一致性");
  });

  it("对非法衍射角、波长、级数、晶面间距及无解条件抛出错误", () => {
    const cuLambda = TARGETS.cu.wavelength;
    assert.throws(() => twoThetaToD({ twoTheta: 0, wavelength: cuLambda }), /\(0, 180\)°/);
    assert.throws(() => twoThetaToD({ twoTheta: 180, wavelength: cuLambda }), /\(0, 180\)°/);
    assert.throws(() => twoThetaToD({ twoTheta: -10, wavelength: cuLambda }), /\(0, 180\)°/);
    assert.throws(() => twoThetaToD({ twoTheta: 28.44, wavelength: 0 }), /波长 λ 必须为大于 0/);
    assert.throws(() => twoThetaToD({ twoTheta: 28.44, wavelength: cuLambda, n: 0 }), /衍射级数 n/);
    assert.throws(() => twoThetaToD({ twoTheta: 28.44, wavelength: cuLambda, n: 1.5 }), /衍射级数 n/);
    assert.throws(() => dToTwoTheta({ d: 0, wavelength: cuLambda }), /晶面间距 d 必须为大于 0/);
    assert.throws(() => dToTwoTheta({ d: 0.5, wavelength: cuLambda, n: 1 }), /无有效衍射角/);
    assert.throws(() => calculateBragg({ mode: "invalid" }), /不支持的换算模式/);
  });
});

describe("模块 4：材料常用单位换算 (src/units.js)", () => {
  it("能量/光谱换算：1.24 eV ≈ 1000 nm 且各单位互转一致", () => {
    const res = convertEnergy(1.24, "eV");
    assertApprox(res.eV, 1.24, 1e-12, "eV 数值");
    assertApprox(res.nm, 1000, 0.2, "1.24 eV 对应波长约 1000 nm");
    assertApprox(res.cmInv, 1.24 * 8065.543937, 1e-6, "波数换算");
    assertApprox(res.kJmol, 1.24 * 96.48533212, 1e-6, "摩尔能量换算");

    const roundTrip = convertEnergy(res.nm, "nm");
    assertApprox(roundTrip.eV, 1.24, 1e-9, "nm → eV 互逆一致性");
  });

  it("温度换算：25 ℃ = 298.15 K = 77 ℉，且不同温标输入互转一致", () => {
    const fromC = convertTemperature(25, "C");
    assertApprox(fromC.C, 25, 1e-9, "25 ℃ → ℃");
    assertApprox(fromC.K, 298.15, 1e-9, "25 ℃ → K");
    assertApprox(fromC.F, 77, 1e-9, "25 ℃ → ℉");

    const fromK = convertTemperature(298.15, "K");
    assertApprox(fromK.C, 25, 1e-9, "298.15 K → ℃");
    assertApprox(fromK.F, 77, 1e-9, "298.15 K → ℉");

    const fromF = convertTemperature(77, "F");
    assertApprox(fromF.C, 25, 1e-9, "77 ℉ → ℃");
    assertApprox(fromF.K, 298.15, 1e-9, "77 ℉ → K");

    const absZero = convertTemperature(0, "K");
    assert.equal(absZero.K, 0);
    assertApprox(absZero.C, -273.15, 1e-9, "绝对零度 ℃");
  });

  it("对低于绝对零度的温度及非法能量输入抛出错误", () => {
    assert.throws(() => convertTemperature(-273.16, "C"), /不能低于绝对零度/);
    assert.throws(() => convertTemperature(-0.01, "K"), /不能低于绝对零度/);
    assert.throws(() => convertTemperature(-460, "F"), /不能低于绝对零度/);
    assert.throws(() => convertTemperature(25, "X"), /不支持的温度单位/);

    assert.throws(() => convertEnergy(0, "eV"), /必须大于 0/);
    assert.throws(() => convertEnergy(-5, "nm"), /必须大于 0/);
    assert.throws(() => convertEnergy(1.24, "J"), /不支持的能量\/光谱单位/);
  });
});
