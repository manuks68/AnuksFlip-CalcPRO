const ids = [
  'dealName','market','notes','purchasePrice','arv','rehabCost','contingencyPct',
  'closingCostsBuy','initialUtilities','ltvPct','interestRate','pointsPct',
  'loanTermMonths','holdMonths','lenderFees','taxesMonthly','insuranceMonthly',
  'hoaMonthly','utilitiesMonthly','miscMonthly','stagingCleaning','salesCostsPct',
  'sellerCredits'
];

let dealChart;

function num(id){
  return parseFloat(document.getElementById(id).value) || 0;
}

function val(id){
  return document.getElementById(id).value || '';
}

function money(n){
  return new Intl.NumberFormat('en-US', {
    style:'currency',
    currency:'USD',
    maximumFractionDigits:0
  }).format(n || 0);
}

function pct(n){
  return `${(n || 0).toFixed(1)}%`;
}

function getFormData(){
  const data = {};
  ids.forEach(id => data[id] = document.getElementById(id).value);
  return data;
}

function setFormData(data){
  ids.forEach(id => {
    if (data[id] !== undefined) document.getElementById(id).value = data[id];
  });
}

function analyzeDeal(){
  const purchasePrice = num('purchasePrice');
  const arv = num('arv');
  const rehabCost = num('rehabCost');
  const contingencyPct = num('contingencyPct');
  const closingCostsBuy = num('closingCostsBuy');
  const initialUtilities = num('initialUtilities');

  const ltvPct = num('ltvPct');
  const interestRate = num('interestRate');
  const pointsPct = num('pointsPct');
  const holdMonths = num('holdMonths');
  const lenderFees = num('lenderFees');

  const taxesMonthly = num('taxesMonthly');
  const insuranceMonthly = num('insuranceMonthly');
  const hoaMonthly = num('hoaMonthly');
  const utilitiesMonthly = num('utilitiesMonthly');
  const miscMonthly = num('miscMonthly');
  const stagingCleaning = num('stagingCleaning');

  const salesCostsPct = num('salesCostsPct');
  const sellerCredits = num('sellerCredits');

  const contingency = rehabCost * (contingencyPct / 100);
  const totalRehab = rehabCost + contingency;

  const monthlyCarryBase = taxesMonthly + insuranceMonthly + hoaMonthly + utilitiesMonthly + miscMonthly;
  const estimatedLoanBase = purchasePrice + rehabCost + closingCostsBuy;
  const loanAmount = estimatedLoanBase * (ltvPct / 100);

  const monthlyInterest = loanAmount * (interestRate / 100) / 12;
  const totalInterest = monthlyInterest * holdMonths;
  const totalHoldingCosts = (monthlyCarryBase * holdMonths) + totalInterest + initialUtilities + stagingCleaning;

  const pointsCost = loanAmount * (pointsPct / 100);
  const totalProjectCost = purchasePrice + totalRehab + closingCostsBuy + totalHoldingCosts + lenderFees + pointsCost;

  const salesCosts = arv * (salesCostsPct / 100);
  const netSaleProceeds = arv - salesCosts - sellerCredits;
  const payoffAtSale = loanAmount;
  const netProfit = netSaleProceeds - payoffAtSale - (totalProjectCost - loanAmount);

  const uncoveredProject = Math.max(0, totalProjectCost - loanAmount);
  const cashNeeded = uncoveredProject;
  const roi = cashNeeded > 0 ? (netProfit / cashNeeded) * 100 : 0;

  let verdict = 'Weak Deal ❌';
  let verdictSub = 'Margin is thin relative to the required cash and execution risk.';
  let borderColor = '#dc2626';
  let bgColor = '#fee2e2';

  if (netProfit > 0 && roi >= 15 && ((arv - purchasePrice) / Math.max(arv,1)) >= 0.20) {
    verdict = 'Strong Deal ✅';
    verdictSub = 'This deal shows healthy margin, solid ROI on cash, and room for execution risk.';
    borderColor = '#16a34a';
    bgColor = '#dcfce7';
  } else if (netProfit > 0 && roi >= 8) {
    verdict = 'Moderate Deal ⚠️';
    verdictSub = 'Potentially workable, but pressure-test rehab, timeline, and exit assumptions.';
    borderColor = '#d97706';
    bgColor = '#fef3c7';
  }

  const verdictBox = document.getElementById('verdictBox');
  verdictBox.style.borderColor = borderColor;
  verdictBox.style.background = `linear-gradient(180deg, ${bgColor}, #ffffff)`;

  document.getElementById('verdictText').textContent = verdict;
  document.getElementById('verdictSub').textContent = verdictSub;

  document.getElementById('outTotalProjectCost').textContent = money(totalProjectCost);
  document.getElementById('outLoanAmount').textContent = money(loanAmount);
  document.getElementById('outCashNeeded').textContent = money(cashNeeded);
  document.getElementById('outMonthlyInterest').textContent = money(monthlyInterest);
  document.getElementById('outHoldingCosts').textContent = money(totalHoldingCosts);
  document.getElementById('outNetSaleProceeds').textContent = money(netSaleProceeds);
  document.getElementById('outNetProfit').textContent = money(netProfit);
  document.getElementById('outROI').textContent = pct(roi);

  const quickRead = [
    `Target ARV: ${money(arv)}`,
    `Estimated sales costs: ${money(salesCosts)}`,
    `Points + lender fees: ${money(pointsCost + lenderFees)}`,
    `Estimated cash to close and carry: ${money(cashNeeded)}`,
    `Projected net profit: ${money(netProfit)}`,
    `ROI on cash: ${pct(roi)}`
  ];

  const quickReadEl = document.getElementById('quickRead');
  quickReadEl.innerHTML = '';
  quickRead.forEach(item => {
    const li = document.createElement('li');
    li.textContent = item;
    quickReadEl.appendChild(li);
  });

  renderChart(totalProjectCost, arv, netProfit);
  return { totalProjectCost, loanAmount, cashNeeded, monthlyInterest, totalHoldingCosts, netSaleProceeds, netProfit, roi, verdict };
}

function renderChart(totalProjectCost, arv, netProfit){
  const ctx = document.getElementById('dealChart');
  if (dealChart) dealChart.destroy();

  dealChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Total Project Cost', 'ARV', 'Net Profit'],
      datasets: [{
        label: 'Deal Comparison',
        data: [totalProjectCost, arv, netProfit]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          ticks: {
            callback: (value) => '$' + Number(value).toLocaleString()
          }
        }
      }
    }
  });
}

function saveDeal(){
  const analysis = analyzeDeal();
  const saved = JSON.parse(localStorage.getItem('houseflipDeals') || '[]');
  const now = new Date().toLocaleString();
  const dealName = val('dealName') || 'Untitled Deal';
  const market = val('market') || 'No market entered';

  const payload = {
    id: Date.now(),
    createdAt: now,
    data: getFormData(),
    summary: {
      dealName,
      market,
      verdict: analysis.verdict,
      cashNeeded: analysis.cashNeeded,
      netProfit: analysis.netProfit,
      roi: analysis.roi
    }
  };

  saved.unshift(payload);
  localStorage.setItem('houseflipDeals', JSON.stringify(saved.slice(0, 25)));
  renderSavedDeals();
}

function renderSavedDeals(){
  const wrap = document.getElementById('savedDealsList');
  const saved = JSON.parse(localStorage.getItem('houseflipDeals') || '[]');

  if (!saved.length){
    wrap.innerHTML = '<div class="saved-item"><div class="saved-item-title">No saved deals yet</div><div class="saved-item-meta">Save a deal after analysis and it will appear here.</div></div>';
    return;
  }

  wrap.innerHTML = '';
  saved.forEach(item => {
    const div = document.createElement('div');
    div.className = 'saved-item';
    div.innerHTML = `
      <div class="saved-item-head">
        <div class="saved-item-title">${item.summary.dealName}</div>
        <div class="pill pill-indigo">${item.summary.verdict}</div>
      </div>
      <div class="saved-item-meta">
        ${item.summary.market}<br>
        Saved: ${item.createdAt}<br>
        Cash Needed: ${money(item.summary.cashNeeded)} | Profit: ${money(item.summary.netProfit)} | ROI: ${pct(item.summary.roi)}
      </div>
      <div class="saved-actions">
        <button data-action="load" data-id="${item.id}" class="secondary">Load</button>
        <button data-action="delete" data-id="${item.id}" class="secondary">Delete</button>
      </div>
    `;
    wrap.appendChild(div);
  });
}

function clearForm(){
  ids.forEach(id => document.getElementById(id).value = '');
  document.getElementById('contingencyPct').value = 10;
  document.getElementById('ltvPct').value = 70;
  document.getElementById('interestRate').value = 12;
  document.getElementById('pointsPct').value = 2.5;
  document.getElementById('loanTermMonths').value = 12;
  document.getElementById('holdMonths').value = 6;
  document.getElementById('salesCostsPct').value = 8;
}

document.getElementById('analyzeBtn').addEventListener('click', analyzeDeal);
document.getElementById('saveBtn').addEventListener('click', saveDeal);
document.getElementById('clearBtn').addEventListener('click', clearForm);
document.getElementById('printBtn').addEventListener('click', () => window.print());

document.getElementById('sectionJump').addEventListener('change', (e) => {
  const id = e.target.value;
  if (!id) return;
  document.getElementById(id).scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.getElementById('savedDealsList').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;

  const saved = JSON.parse(localStorage.getItem('houseflipDeals') || '[]');
  const id = Number(btn.dataset.id);
  const item = saved.find(x => x.id === id);
  if (!item) return;

  if (btn.dataset.action === 'load'){
    setFormData(item.data);
    analyzeDeal();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (btn.dataset.action === 'delete'){
    const filtered = saved.filter(x => x.id !== id);
    localStorage.setItem('houseflipDeals', JSON.stringify(filtered));
    renderSavedDeals();
  }
});

renderSavedDeals();
analyzeDeal();
