const ScientificCalculator = (() => {
  let expression = '';
  let result = '0';
  let isDegrees = true;
  let memory = 0;
  let history = [];
  let lastResultCalculated = false;

  const displayExpr = document.getElementById('calcExpr');
  const displayRes = document.getElementById('calcRes');
  const btnDeg = document.getElementById('calcDeg');
  const btnRad = document.getElementById('calcRad');
  const historyPanel = document.getElementById('calcHistory');
  const historyList = document.getElementById('calcHistoryList');
  const historyToggle = document.getElementById('calcHistoryBtn');
  const clearHistoryBtn = document.getElementById('calcClearHistory');

  function updateDisplay() {
    displayExpr.textContent = expression;
    displayRes.textContent = result;
    // Scroll text to end if too long
    displayRes.scrollLeft = displayRes.scrollWidth;
  }

  function factorial(n) {
    if (n < 0) return NaN;
    if (n === 0 || n === 1) return 1;
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  }

  function safeEval(expr) {
    try {
      // Replace labels with Math equivalents
      let processed = expr
        .replace(/÷/g, '/')
        .replace(/×/g, '*')
        .replace(/π/g, 'Math.PI')
        .replace(/e/g, 'Math.E')
        .replace(/mod/g, '%');

      // Functions
      processed = processed.replace(/sin\(/g, isDegrees ? 'Math.sin(Math.PI/180*' : 'Math.sin(');
      processed = processed.replace(/cos\(/g, isDegrees ? 'Math.cos(Math.PI/180*' : 'Math.cos(');
      processed = processed.replace(/tan\(/g, isDegrees ? 'Math.tan(Math.PI/180*' : 'Math.tan(');
      processed = processed.replace(/log\(/g, 'Math.log10(');
      processed = processed.replace(/ln\(/g, 'Math.log(');
      processed = processed.replace(/sqrt\(/g, 'Math.sqrt(');
      processed = processed.replace(/exp\(/g, 'Math.exp(');

      // Powers: find base^exponent and replace with Math.pow(base, exponent)
      // Basic regex for single numbers/brackets
      while (processed.includes('^')) {
        processed = processed.replace(/([0-9.]+|\([^)]+\))\^([0-9.]+|\([^)]+\))/, 'Math.pow($1,$2)');
      }

      // Percentage
      processed = processed.replace(/%/g, '/100');

      // Evaluator
      const val = eval(processed);
      if (isNaN(val) || !isFinite(val)) return 'Error';
      return parseFloat(val.toFixed(10)).toString();
    } catch (e) {
      return 'Error';
    }
  }

  function handleAction(op) {
    if (op === 'AC') {
      expression = '';
      result = '0';
      lastResultCalculated = false;
    } else if (op === 'DEL') {
      if (lastResultCalculated) {
        expression = '';
        lastResultCalculated = false;
      } else {
        expression = expression.slice(0, -1);
      }
    } else if (op === '=') {
      calculate();
    } else if (op === 'MC') {
      memory = 0;
    } else if (op === 'MR') {
      expression += memory.toString();
    } else if (op === 'M+') {
      memory += parseFloat(result) || 0;
    } else if (op === 'M-') {
      memory -= parseFloat(result) || 0;
    } else if (op === 'MS') {
      memory = parseFloat(result) || 0;
    } else if (['sin', 'cos', 'tan', 'log', 'ln', 'sqrt', 'exp'].includes(op)) {
      if (lastResultCalculated) {
        expression = op + '(' + result + ')';
        lastResultCalculated = false;
      } else {
        expression += op + '(';
      }
    } else if (op === 'fact') {
      const val = parseFloat(result);
      result = factorial(val).toString();
      expression = `fact(${val})`;
      lastResultCalculated = true;
    } else if (op === 'inv') {
      expression = `1/(${expression || result})`;
      calculate();
    } else if (op === 'pow') {
      expression += '^';
      lastResultCalculated = false;
    } else if (op === 'pi') {
      expression += 'π';
    } else if (op === 'e') {
      expression += 'e';
    } else if (op === 'mod') {
      expression += 'mod';
    } else if (op === 'percent') {
      expression += '%';
    } else {
      expression += op;
      lastResultCalculated = false;
    }
    updateDisplay();
  }

  function calculate() {
    if (!expression) return;
    const res = safeEval(expression);
    if (res !== 'Error') {
      addToHistory(expression, res);
    }
    result = res;
    lastResultCalculated = true;
    updateDisplay();
  }

  function addToHistory(exp, res) {
    history.unshift({ exp, res });
    if (history.length > 50) history.pop();
    renderHistory();
  }

  function renderHistory() {
    if (!historyList) return;
    historyList.innerHTML = '';
    history.forEach((item, idx) => {
      const div = document.createElement('div');
      div.className = 'history-item';
      div.innerHTML = `
        <div class="history-item-exp">${item.exp} =</div>
        <div class="history-item-res">${item.res}</div>
      `;
      div.addEventListener('click', () => {
        expression = item.res;
        result = item.res;
        lastResultCalculated = false;
        historyPanel.classList.remove('open');
        updateDisplay();
      });
      historyList.appendChild(div);
    });
  }

  function init() {
    if (!displayRes) return;

    document.querySelectorAll('.calc-btn[data-num]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (lastResultCalculated) {
          expression = '';
          lastResultCalculated = false;
        }
        expression += btn.dataset.num;
        updateDisplay();
      });
    });

    document.querySelectorAll('.calc-btn[data-op]').forEach(btn => {
      btn.addEventListener('click', () => handleAction(btn.dataset.op));
    });

    document.getElementById('calcEquals')?.addEventListener('click', calculate);

    btnDeg?.addEventListener('click', () => {
      isDegrees = true;
      btnDeg.classList.add('active');
      btnRad.classList.remove('active');
    });

    btnRad?.addEventListener('click', () => {
      isDegrees = false;
      btnRad.classList.add('active');
      btnDeg.classList.remove('active');
    });

    historyToggle?.addEventListener('click', () => {
      historyPanel.classList.toggle('open');
    });

    clearHistoryBtn?.addEventListener('click', () => {
      history = [];
      renderHistory();
    });

    // Close history on click outside
    document.addEventListener('mousedown', (e) => {
      if (historyPanel.classList.contains('open') && 
          !historyPanel.contains(e.target) && 
          !historyToggle.contains(e.target)) {
        historyPanel.classList.remove('open');
      }
    });

    // Keyboard support
    document.addEventListener('keydown', (e) => {
      if (!document.getElementById('page-calc').classList.contains('active')) return;
      
      const key = e.key;
      if (/[0-9.]/.test(key)) {
        if (lastResultCalculated) { expression = ''; lastResultCalculated = false; }
        expression += key;
      } else if (key === '+') expression += '+';
      else if (key === '-') expression += '-';
      else if (key === '*') expression += '×';
      else if (key === '/') { e.preventDefault(); expression += '÷'; }
      else if (key === 'Enter' || key === '=') calculate();
      else if (key === 'Backspace') handleAction('DEL');
      else if (key === 'Escape') handleAction('AC');
      else if (key === '(') expression += '(';
      else if (key === ')') expression += ')';
      else if (key === '^') expression += '^';
      
      updateDisplay();
    });
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', ScientificCalculator.init);
