import {acquisitionCosts, mortgagePayment, rentalAnalysis, paymentPlan} from './calculators.js';
const $ = id => document.getElementById(id);
const money = v => Number.isFinite(v) ? new Intl.NumberFormat('en-AE',{style:'currency',currency:'AED',maximumFractionDigits:0}).format(v) : 'N/A';
const pct = v => Number.isFinite(v) ? v.toFixed(2) + '%' : 'N/A';
function set(id, value, formatted) {
  const el = $(id);
  el.textContent = formatted;
  el.classList.toggle('negative', value < 0);
}
function getForm(form) {
  if (!form.checkValidity()) throw new RangeError('Check the inputs. All amounts and rates must be within their allowed ranges.');
  return Object.fromEntries([...new FormData(form)].map(([key,value]) => [key,Number(value)]));
}
function lines(id, rows) {
  $(id).replaceChildren(...rows.map(([label,value,total]) => {
    const div = document.createElement('div');
    if (total) div.className = 'total';
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label;dd.textContent = typeof value === 'number' ? money(value) : value;
    if (typeof value === 'number' && value < 0) dd.classList.add('negative');
    div.append(dt,dd);return div;
  }));
}
function state(name, error) {
  $(name+'-error').textContent = error?.message || '';
  $(name+'-results').classList.toggle('invalid-results',Boolean(error));
  for (const b of $(name+'-results').querySelectorAll('button')) b.disabled = Boolean(error);
}
const csvEscape = value => '"' + String(value).replace(/"/g,'""').replace(/^([=+\-@\t\r])/,"'$1") + '"';
function download(name, rows) {
  const blob = new Blob([rows.map(row=>row.map(v=>typeof v==='number'? v:csvEscape(v)).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const a = document.createElement('a'); a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
let dealExport, planExport;
function renderDeal() {
  try {
    const v=getForm($('deal-form'));
    const c=acquisitionCosts(v), m=mortgagePayment(v);
    const a=rentalAnalysis({...v,acquisitionFees:c.totalFees,annualDebtService:m.annualPayment});
    set('noi',a.noi,money(a.noi));
    set('grossYield',a.grossYield,pct(a.grossYield));set('netYield',a.netYield,pct(a.netYield));
    set('cashOnCash',a.cashOnCash,pct(a.cashOnCash));set('monthlyCashFlow',a.monthlyCashFlow,money(a.monthlyCashFlow));
    const costs=[['Purchase price',c.price],['Registration allowance',c.registration],['Brokerage',c.brokerage],['Brokerage tax',c.brokerageTax],['Admin & other fees',c.adminFees+c.otherFees],['Total acquisition cost',c.totalAcquisition,true],['Cash invested',a.cashInvested,true]];
    const flows=[['Effective rental income',a.occupiedRent],['Operating expenses',-a.operatingCosts],['Mortgage payments',-m.annualPayment],['Annual cash flow',a.annualCashFlow,true],['Break-even annual rent',a.breakEvenRent===null?'N/A':money(a.breakEvenRent),true]];
    lines('acquisition-detail',costs);lines('cashflow-detail',flows);
    dealExport=[['Metric','Value','Unit'],...Object.entries(v).map(([k,val])=>[k,val,k.endsWith('Rate')?'percent':k==='termYears'?'years':'AED']),...costs.map(([k,val])=>[k,val,'AED']),...flows.map(([k,val])=>[k,val,'AED']),['Gross yield',a.grossYield,'%'],['Net yield',a.netYield,'%'],['Cash on cash',a.cashOnCash??'N/A','%']];
    state('deal');
  }catch(e){dealExport=null; state('deal',e);}
}
function renderFinance() {
  try {
    const v=getForm($('finance-form')), loan=v.price*(1-v.downRate/100), m=mortgagePayment({...v,loan});
    set('mortgageMonthly',m.monthlyPayment,money(m.monthlyPayment));
    const principal=m.totalPayment>0?loan/m.totalPayment*100:0;
    $('principalBar').style.width=principal+'%';$('interestBar').style.width=m.totalPayment>0?(100-principal)+'%':'0%';
    lines('mortgage-detail',[['Property price',v.price],['Down payment',v.price-loan],['Loan principal',loan],['Total interest',m.totalInterest],['Total loan repayment',m.totalPayment,true]]);
    state('finance');
  }catch(e){state('finance',e);}
}
const defaultPlan=[['Booking',10],['During construction',50],['On handover',40]];
function addInstallment(label='',percentage=0) {
  const parent=$('installments'), row=document.createElement('div');
  row.className='installment';
  row.innerHTML='<span class="input-wrap"><input class="milestone" type="text" aria-label="Milestone name" required maxlength="80"></span><span class="input-wrap"><input class="share" type="number" aria-label="Installment percentage" min="0" max="100" step="0.01" required><span>%</span></span><button type="button" class="remove-button" aria-label="Remove installment">×</button>';
  row.querySelector('.milestone').value=label;row.querySelector('.share').value=percentage;
  row.querySelector('button').addEventListener('click',()=>{row.remove();renderPlan()});
  parent.append(row);
}
function resetPlan(){ $('plan-form').reset(); $('installments').replaceChildren(); defaultPlan.forEach(([label,percentage])=>addInstallment(label,percentage));renderPlan(); }
function renderPlan() {
  try {
    if (!$('plan-form').checkValidity()) throw new RangeError('Enter a milestone name and valid percentage for each installment.');
    const price=Number($('plan-form').elements.price.value);
    const installments=[...$('installments').children].map(row=>({label:row.querySelector('.milestone').value,percentage:Number(row.querySelector('.share').value)}));
    const p=paymentPlan({price,installments});
    set('scheduledTotal',p.totalScheduled,money(p.totalScheduled));
    $('scheduledCaption').textContent=pct(p.totalPercent)+' of purchase price'+(p.isComplete?' · Complete':' · Unassigned '+money(p.unassigned));
    $('plan-progress').setAttribute('aria-valuenow',p.totalPercent.toFixed(2));$('plan-progress').firstElementChild.style.width=p.totalPercent+'%';
    lines('plan-detail',[...p.rows.map(row=>[row.label+' ('+pct(row.percentage)+')',row.amount]),['Unassigned balance',p.unassigned,true]]);
    planExport=[['Milestone','Percentage','Amount (AED)'],...p.rows.map(row=>[row.label,row.percentage,row.amount]),['Total scheduled',p.totalPercent,p.totalScheduled],['Unassigned',100-p.totalPercent,p.unassigned]];
    state('plan');
  }catch(e){planExport=null;state('plan',e);}
}
for(const [id,fn] of [['deal-form',renderDeal],['finance-form',renderFinance],['plan-form',renderPlan]]){
  const form=$(id);form.addEventListener('input',fn);form.addEventListener('submit',e=>e.preventDefault());form.addEventListener('reset',()=>setTimeout(fn,0));
}
$('add-installment').addEventListener('click',()=>{addInstallment();renderPlan();$('installments').lastElementChild.querySelector('input').focus()});
$('reset-plan').addEventListener('click',resetPlan);
$('export-deal').addEventListener('click',()=>{if(dealExport)download('investment-analysis.csv',dealExport)});
$('export-plan').addEventListener('click',()=>{if(planExport)download('payment-plan.csv',planExport)});
const tabs=[...document.querySelectorAll('[role=tab]')];
function activateTab(tab) {
  tabs.forEach(t=>{const active=t===tab;t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1;$(t.dataset.tab).hidden=!active;});
}
tabs.forEach((tab,index)=>{tab.addEventListener('click',()=>activateTab(tab));tab.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();
  const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  activateTab(tabs[next]);tabs[next].focus();
})});
activateTab(tabs[0]);renderDeal();renderFinance();resetPlan();
