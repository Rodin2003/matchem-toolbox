/**
 * XRD 布拉格方程换算核心模块与页面交互绑定
 * 布拉格方程：nλ = 2d·sinθ
 * 零依赖，同时兼容浏览器 (window.MatChemXRD) 与 Node.js (module.exports)
 */
(function (global) {
  "use strict";

  const TARGETS = {
    cu: { label: "Cu Kα", wavelength: 1.5406 },
    co: { label: "Co Kα", wavelength: 1.78897 },
    mo: { label: "Mo Kα", wavelength: 0.71073 }
  };

  /**
   * 校验波长与衍射级数参数
   * @param {number} wavelength 入射 X 射线波长 λ (Å)
   * @param {number} n 衍射级数 (正整数，默认 1)
   */
  function validateCommonParams(wavelength, n) {
    if (typeof wavelength !== "number" || !Number.isFinite(wavelength) || wavelength <= 0) {
      throw new Error("波长 λ 必须为大于 0 的有效数字（单位：Å）。");
    }
    if (typeof n !== "number" || !Number.isFinite(n) || !Number.isInteger(n) || n < 1) {
      throw new Error("衍射级数 n 必须为大于等于 1 的整数。");
    }
  }

  /**
   * 已知衍射角 2θ（度）计算晶面间距 d（Å）
   * @param {object} params
   * @param {number} params.twoTheta 衍射角 2θ（°），范围 (0, 180)
   * @param {number} params.wavelength 波长 λ（Å），> 0
   * @param {number} [params.n=1] 衍射级数（正整数）
   */
  function twoThetaToD(params) {
    if (!params || typeof params !== "object") {
      throw new Error("请提供有效的 XRD 换算参数。");
    }
    const { twoTheta, wavelength, n = 1 } = params;

    validateCommonParams(wavelength, n);

    if (typeof twoTheta !== "number" || !Number.isFinite(twoTheta)) {
      throw new Error("衍射角 2θ 必须为有效数字（单位：°）。");
    }
    if (twoTheta <= 0 || twoTheta >= 180) {
      throw new Error("衍射角 2θ 必须在 (0, 180)° 范围内。");
    }

    const theta = twoTheta / 2;
    const thetaRad = (theta * Math.PI) / 180;
    const sinTheta = Math.sin(thetaRad);
    const d = (n * wavelength) / (2 * sinTheta);

    return {
      mode: "twoThetaToD",
      twoTheta,
      theta,
      d,
      dNm: d / 10,
      wavelength,
      n,
      sinTheta
    };
  }

  /**
   * 已知晶面间距 d（Å）反算衍射角 2θ（度）
   * @param {object} params
   * @param {number} params.d 晶面间距 d（Å），> 0
   * @param {number} params.wavelength 波长 λ（Å），> 0
   * @param {number} [params.n=1] 衍射级数（正整数）
   */
  function dToTwoTheta(params) {
    if (!params || typeof params !== "object") {
      throw new Error("请提供有效的 XRD 换算参数。");
    }
    const { d, wavelength, n = 1 } = params;

    validateCommonParams(wavelength, n);

    if (typeof d !== "number" || !Number.isFinite(d) || d <= 0) {
      throw new Error("晶面间距 d 必须为大于 0 的有效数字（单位：Å）。");
    }

    const sinTheta = (n * wavelength) / (2 * d);
    if (sinTheta >= 1) {
      const minD = (n * wavelength) / 2;
      throw new Error(
        `无有效衍射角：当前条件下 nλ/(2d) ≥ 1，晶面间距 d 必须大于 ${minD.toFixed(4)} Å。`
      );
    }

    const thetaRad = Math.asin(sinTheta);
    const theta = (thetaRad * 180) / Math.PI;
    const twoTheta = theta * 2;

    return {
      mode: "dToTwoTheta",
      twoTheta,
      theta,
      d,
      dNm: d / 10,
      wavelength,
      n,
      sinTheta
    };
  }

  /**
   * 统一换算入口
   * @param {object} params
   * @param {"twoThetaToD"|"dToTwoTheta"} params.mode
   */
  function calculateBragg(params) {
    if (!params || typeof params !== "object") {
      throw new Error("请提供有效的 XRD 换算参数。");
    }
    if (params.mode === "twoThetaToD") {
      return twoThetaToD(params);
    }
    if (params.mode === "dToTwoTheta") {
      return dToTwoTheta(params);
    }
    throw new Error("不支持的换算模式，请选择 2θ→d 或 d→2θ。");
  }

  const api = {
    TARGETS,
    twoThetaToD,
    dToTwoTheta,
    calculateBragg
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (typeof global !== "undefined") {
    global.MatChemXRD = api;
  }

  // ================= 浏览器页面交互绑定 =================
  function formatNumber(num, maxDecimals) {
    return Number(num.toFixed(maxDecimals)).toString();
  }

  function initXrdPanel() {
    if (typeof document === "undefined") return;

    const panel = document.getElementById("panel-xrd");
    if (!panel) return;

    const form = document.getElementById("xrd-form");
    const modeButtons = panel.querySelectorAll(".xrd-mode-btn");
    const targetSelect = document.getElementById("xrd-target-select");
    const wavelengthInput = document.getElementById("xrd-wavelength-input");
    const orderInput = document.getElementById("xrd-order-input");
    const valueLabel = document.getElementById("xrd-value-label");
    const valueInput = document.getElementById("xrd-value-input");
    const valueUnit = document.getElementById("xrd-value-unit");
    const errorBox = document.getElementById("xrd-error");
    const resultArea = document.getElementById("xrd-result");

    const resPrimaryLabel = document.getElementById("xrd-res-primary-label");
    const resPrimaryValue = document.getElementById("xrd-res-primary-value");
    const resPrimaryUnit = document.getElementById("xrd-res-primary-unit");
    const resSecondaryLabel = document.getElementById("xrd-res-secondary-label");
    const resSecondaryValue = document.getElementById("xrd-res-secondary-value");
    const resSecondaryUnit = document.getElementById("xrd-res-secondary-unit");
    const resWavelength = document.getElementById("xrd-res-wavelength");
    const resWavelengthMeta = document.getElementById("xrd-res-wavelength-meta");
    const resOrder = document.getElementById("xrd-res-order");
    const resSinTheta = document.getElementById("xrd-res-sintheta");
    const formulaNote = document.getElementById("xrd-formula-note");

    let currentMode = "twoThetaToD";

    function updateModeUI(mode) {
      currentMode = mode;
      modeButtons.forEach(function (btn) {
        btn.classList.toggle("active", btn.getAttribute("data-mode") === mode);
      });

      if (mode === "twoThetaToD") {
        valueLabel.textContent = "衍射角 2θ (°)";
        valueInput.placeholder = "例如：28.44";
        valueUnit.textContent = "°";
      } else {
        valueLabel.textContent = "晶面间距 d (Å)";
        valueInput.placeholder = "例如：3.1356";
        valueUnit.textContent = "Å";
      }
    }

    function getTargetLabel() {
      const key = targetSelect.value;
      if (TARGETS[key]) {
        return TARGETS[key].label;
      }
      return "自定义靶材";
    }

    function renderXrdCalculation() {
      try {
        const wavelength = parseFloat(wavelengthInput.value);
        const nRaw = Number(orderInput.value);
        const inputValue = parseFloat(valueInput.value);

        const result =
          currentMode === "twoThetaToD"
            ? twoThetaToD({ twoTheta: inputValue, wavelength, n: nRaw })
            : dToTwoTheta({ d: inputValue, wavelength, n: nRaw });

        errorBox.classList.add("hidden");
        resultArea.classList.remove("hidden");

        if (currentMode === "twoThetaToD") {
          resPrimaryLabel.textContent = "晶面间距 (d)";
          resPrimaryValue.textContent = result.d.toFixed(4);
          resPrimaryUnit.textContent = `Å（${result.dNm.toFixed(4)} nm）`;

          resSecondaryLabel.textContent = "半衍射角 (θ)";
          resSecondaryValue.textContent = `${result.theta.toFixed(3)}°`;
          resSecondaryUnit.textContent = `2θ = ${formatNumber(result.twoTheta, 4)}°`;
        } else {
          resPrimaryLabel.textContent = "衍射角 (2θ)";
          resPrimaryValue.textContent = `${result.twoTheta.toFixed(3)}°`;
          resPrimaryUnit.textContent = `θ = ${result.theta.toFixed(3)}°`;

          resSecondaryLabel.textContent = "晶面间距 (d)";
          resSecondaryValue.textContent = result.d.toFixed(4);
          resSecondaryUnit.textContent = `Å（${result.dNm.toFixed(4)} nm）`;
        }

        resWavelength.textContent = `${formatNumber(result.wavelength, 5)} Å`;
        resWavelengthMeta.textContent = getTargetLabel();
        resOrder.textContent = `n = ${result.n}`;
        resSinTheta.textContent = `sin θ = ${result.sinTheta.toFixed(5)}`;

        formulaNote.textContent =
          `布拉格方程验证：nλ = ${result.n} × ${formatNumber(result.wavelength, 5)} = ` +
          `${(result.n * result.wavelength).toFixed(5)} Å；` +
          `2d·sinθ = 2 × ${result.d.toFixed(4)} × ${result.sinTheta.toFixed(5)} = ` +
          `${(2 * result.d * result.sinTheta).toFixed(5)} Å。`;
      } catch (err) {
        resultArea.classList.add("hidden");
        errorBox.textContent = err.message || "无法完成 XRD 换算，请检查输入参数。";
        errorBox.classList.remove("hidden");
      }
    }

    modeButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const nextMode = btn.getAttribute("data-mode");
        if (nextMode === currentMode) return;
        updateModeUI(nextMode);
        renderXrdCalculation();
      });
    });

    targetSelect.addEventListener("change", function () {
      const key = targetSelect.value;
      if (TARGETS[key]) {
        wavelengthInput.value = String(TARGETS[key].wavelength);
      }
      renderXrdCalculation();
    });

    wavelengthInput.addEventListener("input", function () {
      const val = parseFloat(wavelengthInput.value);
      let matched = "custom";
      Object.keys(TARGETS).forEach(function (key) {
        if (Math.abs(TARGETS[key].wavelength - val) < 1e-7) {
          matched = key;
        }
      });
      targetSelect.value = matched;
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      renderXrdCalculation();
    });

    panel.querySelectorAll(".chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        const mode = chip.getAttribute("data-mode") || "twoThetaToD";
        const target = chip.getAttribute("data-target") || "cu";
        const order = chip.getAttribute("data-order") || "1";
        const val = chip.getAttribute("data-value");

        updateModeUI(mode);
        targetSelect.value = target;
        if (TARGETS[target]) {
          wavelengthInput.value = String(TARGETS[target].wavelength);
        }
        orderInput.value = order;
        if (val !== null) {
          valueInput.value = val;
        }
        renderXrdCalculation();
      });
    });

    // 页面加载后自动计算默认示例（Si 峰 2θ = 28.44°）
    updateModeUI("twoThetaToD");
    renderXrdCalculation();
  }

  initXrdPanel();
})(typeof window !== "undefined" ? window : globalThis);
