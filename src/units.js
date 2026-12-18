/**
 * 材料常用单位换算器 (MatChemUnits)
 * 零依赖，同时兼容浏览器 (window.MatChemUnits) 与 Node.js (module.exports)
 */
(function (root) {
  "use strict";

  // 物理常数 (CODATA)
  // hc = 1239.8419843320026 eV·nm
  const HC_EV_NM = 1239.841984;
  // 1 eV = 8065.543937 cm^-1
  const EV_TO_CM_INV = 8065.543937;
  // 1 eV = 96.48533212 kJ/mol
  const EV_TO_KJ_MOL = 96.48533212;

  const ABSOLUTE_ZERO_C = -273.15;

  /**
   * 校验正数输入（用于能量、波数、波长）
   */
  function validatePositiveNumber(value, label) {
    if (value === null || value === undefined || String(value).trim() === "") {
      throw new Error("请输入" + label + "数值。");
    }
    const num = Number(value);
    if (!Number.isFinite(num)) {
      throw new Error(label + "必须是有效的数字。");
    }
    if (num <= 0) {
      throw new Error(label + "必须大于 0。");
    }
    return num;
  }

  /**
   * 校验温度输入
   */
  function validateTemperatureNumber(value, label) {
    if (value === null || value === undefined || String(value).trim() === "") {
      throw new Error("请输入" + label + "数值。");
    }
    const num = Number(value);
    if (!Number.isFinite(num)) {
      throw new Error(label + "必须是有效的数字。");
    }
    return num;
  }

  /**
   * 能量 / 光谱互转
   * @param {number|string} value 输入数值
   * @param {"eV"|"kJ/mol"|"cm-1"|"nm"} unit 输入单位
   * @returns {{ eV: number, kJmol: number, cmInv: number, nm: number }}
   */
  function convertEnergy(value, unit) {
    const unitLabels = {
      eV: "能量 (eV)",
      "kJ/mol": "摩尔能量 (kJ/mol)",
      "cm-1": "波数 (cm⁻¹)",
      nm: "波长 (nm)"
    };

    if (!unitLabels[unit]) {
      throw new Error("不支持的能量/光谱单位：" + unit);
    }

    const num = validatePositiveNumber(value, unitLabels[unit]);
    let eV;

    switch (unit) {
      case "eV":
        eV = num;
        break;
      case "kJ/mol":
        eV = num / EV_TO_KJ_MOL;
        break;
      case "cm-1":
        eV = num / EV_TO_CM_INV;
        break;
      case "nm":
        eV = HC_EV_NM / num;
        break;
    }

    return {
      eV: eV,
      kJmol: eV * EV_TO_KJ_MOL,
      cmInv: eV * EV_TO_CM_INV,
      nm: HC_EV_NM / eV
    };
  }

  /**
   * 温度互转 (℃ ↔ K ↔ ℉)
   * @param {number|string} value 输入数值
   * @param {"C"|"K"|"F"} unit 输入单位
   * @returns {{ C: number, K: number, F: number }}
   */
  function convertTemperature(value, unit) {
    const unitLabels = {
      C: "摄氏温度 (℃)",
      K: "热力学温度 (K)",
      F: "华氏温度 (℉)"
    };

    if (!unitLabels[unit]) {
      throw new Error("不支持的温度单位：" + unit);
    }

    const num = validateTemperatureNumber(value, unitLabels[unit]);
    let C;

    switch (unit) {
      case "C":
        C = num;
        break;
      case "K":
        C = num + ABSOLUTE_ZERO_C;
        break;
      case "F":
        C = ((num - 32) * 5) / 9;
        break;
    }

    const K = C - ABSOLUTE_ZERO_C;
    if (K < -1e-9) {
      throw new Error("温度不能低于绝对零度（0 K / -273.15 ℃ / -459.67 ℉）。");
    }

    const safeK = Math.max(0, K);
    const F = (C * 9) / 5 + 32;

    return {
      C: C,
      K: safeK,
      F: F
    };
  }

  function formatValue(num, decimals) {
    if (!Number.isFinite(num)) return "—";
    if (Math.abs(num) >= 1e6 || (Math.abs(num) > 0 && Math.abs(num) < 1e-4)) {
      return num.toExponential(4);
    }
    return Number(num.toFixed(decimals)).toString();
  }

  /**
   * 绑定页面交互事件
   */
  function bindUI() {
    if (typeof document === "undefined") return;

    const panel = document.getElementById("panel-unit-conv");
    if (!panel) return;

    // 能量/光谱换算元素
    const energyForm = document.getElementById("energy-form");
    const energyInput = document.getElementById("energy-value-input");
    const energyUnit = document.getElementById("energy-unit-select");
    const energyError = document.getElementById("energy-error");
    const energyResult = document.getElementById("energy-result");
    const resEv = document.getElementById("res-unit-ev");
    const resKj = document.getElementById("res-unit-kj");
    const resCm = document.getElementById("res-unit-cm");
    const resNm = document.getElementById("res-unit-nm");

    // 温度换算元素
    const tempForm = document.getElementById("temp-form");
    const tempInput = document.getElementById("temp-value-input");
    const tempUnit = document.getElementById("temp-unit-select");
    const tempError = document.getElementById("temp-error");
    const tempResult = document.getElementById("temp-result");
    const resC = document.getElementById("res-unit-c");
    const resK = document.getElementById("res-unit-k");
    const resF = document.getElementById("res-unit-f");

    function renderEnergy() {
      if (!energyInput || !energyUnit) return;
      try {
        const res = convertEnergy(energyInput.value, energyUnit.value);
        energyError.classList.add("hidden");
        energyResult.classList.remove("hidden");
        resEv.textContent = formatValue(res.eV, 4);
        resKj.textContent = formatValue(res.kJmol, 3);
        resCm.textContent = formatValue(res.cmInv, 2);
        resNm.textContent = formatValue(res.nm, 2);
      } catch (err) {
        energyResult.classList.add("hidden");
        energyError.textContent = err.message || "输入有误，请检查能量/光谱数值。";
        energyError.classList.remove("hidden");
      }
    }

    function renderTemperature() {
      if (!tempInput || !tempUnit) return;
      try {
        const res = convertTemperature(tempInput.value, tempUnit.value);
        tempError.classList.add("hidden");
        tempResult.classList.remove("hidden");
        resC.textContent = formatValue(res.C, 2);
        resK.textContent = formatValue(res.K, 2);
        resF.textContent = formatValue(res.F, 2);
      } catch (err) {
        tempResult.classList.add("hidden");
        tempError.textContent = err.message || "输入有误，请检查温度数值。";
        tempError.classList.remove("hidden");
      }
    }

    if (energyForm) {
      energyForm.addEventListener("submit", function (e) {
        e.preventDefault();
        renderEnergy();
      });
    }

    if (energyUnit) {
      energyUnit.addEventListener("change", renderEnergy);
    }

    if (tempForm) {
      tempForm.addEventListener("submit", function (e) {
        e.preventDefault();
        renderTemperature();
      });
    }

    if (tempUnit) {
      tempUnit.addEventListener("change", renderTemperature);
    }

    // 快捷示例按钮
    panel.querySelectorAll(".chip[data-conv-type]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        const type = chip.dataset.convType;
        const val = chip.dataset.value;
        const unit = chip.dataset.unit;

        if (type === "energy" && energyInput && energyUnit) {
          energyInput.value = val;
          energyUnit.value = unit;
          renderEnergy();
        } else if (type === "temp" && tempInput && tempUnit) {
          tempInput.value = val;
          tempUnit.value = unit;
          renderTemperature();
        }
      });
    });

    // 初始化默认结果
    renderEnergy();
    renderTemperature();
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindUI);
    } else {
      bindUI();
    }
  }

  const api = {
    convertEnergy: convertEnergy,
    convertTemperature: convertTemperature
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MatChemUnits = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
