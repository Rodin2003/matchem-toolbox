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

  // 插入水合物中点符号 ·
  insertDotBtn.addEventListener("click", function () {
    const start = formulaInput.selectionStart || formulaInput.value.length;
    const end = formulaInput.selectionEnd || formulaInput.value.length;
    const value = formulaInput.value;
    formulaInput.value = value.slice(0, start) + "·" + value.slice(end);
    formulaInput.focus();
    formulaInput.setSelectionRange(start + 1, start + 1);
  });

  // 快捷化学式芯片点击
  document.querySelectorAll(".chip").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const formula = btn.getAttribute("data-formula");
      formulaInput.value = formula;
      renderCalculation(formula);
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
})();
