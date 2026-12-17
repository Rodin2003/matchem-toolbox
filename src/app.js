/**
 * 页面交互逻辑：负责表单输入、结果渲染与标签页切换
 */
(function () {
  "use strict";

  const form = document.getElementById("molar-form");
  const formulaInput = document.getElementById("formula-input");
  const insertDotBtn = document.getElementById("insert-dot-btn");
  const errorBox = document.getElementById("molar-error");
  const resultArea = document.getElementById("molar-result");

  const resMolarMass = document.getElementById("res-molar-mass");
  const resElementCount = document.getElementById("res-element-count");
  const resAtomCount = document.getElementById("res-atom-count");
  const resTableBody = document.getElementById("res-table-body");

  function formatNumber(num, maxDecimals = 4) {
    return Number(num.toFixed(maxDecimals)).toString();
  }

  function renderCalculation(formula) {
    try {
      const result = window.MatChem.calculateMolarMass(formula);
      errorBox.classList.add("hidden");
      resultArea.classList.remove("hidden");

      resMolarMass.textContent = result.molarMass.toFixed(3);
      resElementCount.textContent = String(result.elements.length);
      resAtomCount.textContent = formatNumber(result.totalAtoms, 3);

      resTableBody.innerHTML = result.elements
        .map((el) => {
          const pct = el.massPercent.toFixed(2);
          return `
            <tr>
              <td><strong>${el.symbol}</strong>（${el.name}）</td>
              <td>${formatNumber(el.count, 4)}</td>
              <td>${el.atomicWeight}</td>
              <td>${el.subtotalMass.toFixed(3)}</td>
              <td>
                <div class="pct-bar-wrap">
                  <span>${pct}%</span>
                  <div class="pct-bar">
                    <div class="pct-bar-fill" style="width: ${Math.min(100, el.massPercent)}%"></div>
                  </div>
                </div>
              </td>
            </tr>
          `;
        })
        .join("");
    } catch (err) {
      resultArea.classList.add("hidden");
      errorBox.textContent = err.message || "无法解析该化学式，请检查输入格式。";
      errorBox.classList.remove("hidden");
    }
  }

  // 表单提交
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    renderCalculation(formulaInput.value);
  });

  // 共享辅助函数：在输入框光标处插入水合物中点符号 ·
  function insertHydrateDot(inputEl) {
    const start = inputEl.selectionStart ?? inputEl.value.length;
    const end = inputEl.selectionEnd ?? inputEl.value.length;
    const value = inputEl.value;
    inputEl.value = value.slice(0, start) + "·" + value.slice(end);
    inputEl.focus();
    inputEl.setSelectionRange(start + 1, start + 1);
  }

  // 插入水合物中点符号 ·
  insertDotBtn.addEventListener("click", function () {
    insertHydrateDot(formulaInput);
  });

  // 快捷化学式芯片点击（仅限摩尔质量面板）
  document.querySelectorAll("#panel-molar-mass .chip").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const formula = btn.getAttribute("data-formula");
      formulaInput.value = formula;
      renderCalculation(formula);
    });
  });

  // ================= 模块 2：溶液配制与固体称量计算器 =================
  const solForm = document.getElementById("solution-form");
  const solFormulaInput = document.getElementById("sol-formula-input");
  const solInsertDotBtn = document.getElementById("sol-insert-dot-btn");
  const solConcInput = document.getElementById("sol-conc-input");
  const solConcUnit = document.getElementById("sol-conc-unit");
  const solVolInput = document.getElementById("sol-vol-input");
  const solVolUnit = document.getElementById("sol-vol-unit");
  const solPurityInput = document.getElementById("sol-purity-input");
  const solErrorBox = document.getElementById("sol-error");
  const solResultArea = document.getElementById("sol-result");

  const solResMolar = document.getElementById("sol-res-molar");
  const solResMoles = document.getElementById("sol-res-moles");
  const solResMolesUnit = document.getElementById("sol-res-moles-unit");
  const solResPure = document.getElementById("sol-res-pure");
  const solResActualG = document.getElementById("sol-res-actual-g");
  const solResActualMg = document.getElementById("sol-res-actual-mg");
  const solFormulaNote = document.getElementById("sol-formula-note");

  function renderSolutionCalculation() {
    try {
      const concRaw = parseFloat(solConcInput.value);
      const volRaw = parseFloat(solVolInput.value);
      const purityRaw = parseFloat(solPurityInput.value);

      const concentrationMolL = solConcUnit.value === "mmol/L" ? concRaw / 1000 : concRaw;
      const volumeMl = solVolUnit.value === "L" ? volRaw * 1000 : volRaw;

      const result = window.MatChem.calculateSolutionMass({
        formula: solFormulaInput.value,
        concentrationMolL,
        volumeMl,
        purityPercent: purityRaw
      });

      solErrorBox.classList.add("hidden");
      solResultArea.classList.remove("hidden");

      solResMolar.textContent = result.molarMass.toFixed(3);
      solResMoles.textContent = formatNumber(result.molesNeeded, 6);
      solResMolesUnit.textContent = `mol（${formatNumber(result.molesNeeded * 1000, 4)} mmol）`;
      solResPure.textContent = formatNumber(result.pureMassG, 4);
      solResActualG.textContent = formatNumber(result.actualMassG, 4);
      solResActualMg.textContent = `g（${formatNumber(result.actualMassMg, 2)} mg）`;
      solFormulaNote.textContent =
        `配制 ${formatNumber(volRaw, 4)} ${solVolUnit.value} 浓度为 ${formatNumber(concRaw, 4)} ${solConcUnit.value} 的 ${result.formula} 溶液` +
        `（纯度 ${formatNumber(result.purityPercent, 2)}%），实际应称取固体试剂 ${formatNumber(result.actualMassG, 4)} g（${formatNumber(result.actualMassMg, 2)} mg）。`;
    } catch (err) {
      solResultArea.classList.add("hidden");
      solErrorBox.textContent = err.message || "无法计算称量质量，请检查输入参数。";
      solErrorBox.classList.remove("hidden");
    }
  }

  solForm.addEventListener("submit", function (event) {
    event.preventDefault();
    renderSolutionCalculation();
  });

  solConcUnit.addEventListener("change", renderSolutionCalculation);
  solVolUnit.addEventListener("change", renderSolutionCalculation);

  solInsertDotBtn.addEventListener("click", function () {
    insertHydrateDot(solFormulaInput);
  });

  document.querySelectorAll("#panel-solution .chip").forEach(function (btn) {
    btn.addEventListener("click", function () {
      solFormulaInput.value = btn.getAttribute("data-formula");
      solConcInput.value = btn.getAttribute("data-conc");
      solConcUnit.value = btn.getAttribute("data-conc-unit");
      solVolInput.value = btn.getAttribute("data-vol");
      solVolUnit.value = btn.getAttribute("data-vol-unit");
      solPurityInput.value = btn.getAttribute("data-purity");
      renderSolutionCalculation();
    });
  });

  // 顶部模块标签切换（为后续新增功能模块预留）
  document.getElementById("tab-nav").addEventListener("click", function (event) {
    const btn = event.target.closest(".tab-btn");
    if (!btn) return;
    const targetTab = btn.getAttribute("data-tab");

    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));

    btn.classList.add("active");
    const panel = document.getElementById("panel-" + targetTab);
    if (panel) panel.classList.add("active");
  });

  // 页面加载后自动计算默认示例
  renderCalculation(formulaInput.value);
  renderSolutionCalculation();
})();
