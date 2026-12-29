/**
 * DubaiPropKit — currency-agnostic calculations using user-entered assumptions.
 * All rates are percentage points (e.g. 4 = 4%).
 * All money inputs must share a single currency.
 */
function nonnegative(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new RangeError(label + ' must be a finite, nonnegative number.');
  return value;
}
function positive(value, label) {
  nonnegative(value, label);
  if (value === 0) throw new RangeError(label + ' must be greater than zero.');
  return value;
}
function percent(value, label, limit = 100) {
  nonnegative(value, label);
  if (value > limit) throw new RangeError(label + ' must not exceed ' + limit + '%.');
  return value / 100;
}
export function acquisitionCosts({price, registrationRate = 0, brokerageRate = 0, brokerageTaxRate = 0, adminFees = 0, otherFees = 0}) {
  positive(price, 'Property price');
  const registration = price * percent(registrationRate, 'Registration rate');
  const brokerage = price * percent(brokerageRate, 'Brokerage rate');
  const brokerageTax = brokerage * percent(brokerageTaxRate, 'Brokerage tax rate');
  nonnegative(adminFees, 'Administration fees');
  nonnegative(otherFees, 'Other fees');
  const totalFees = registration + brokerage + brokerageTax + adminFees + otherFees;
  return {price, registration, brokerage, brokerageTax, adminFees, otherFees, totalFees, totalAcquisition: price + totalFees};
}
export function mortgagePayment({loan, annualRate, termYears}) {
  nonnegative(loan, 'Loan');
  const monthlyRate = percent(annualRate, 'Annual interest rate') / 12;
  positive(termYears, 'Loan term');
  const months = Math.round(termYears * 12);
  if (Math.abs(months - termYears * 12) > 1e-8 || months < 1 || months > 1200) throw new RangeError('Loan term must be a whole number of months between 1 and 1,200.');
  const monthlyPayment = monthlyRate === 0 ? loan / months : loan * monthlyRate / -Math.expm1(-months * Math.log1p(monthlyRate));
  const totalPayment = monthlyPayment * months;
  return {loan, monthlyPayment, annualPayment: monthlyPayment * 12, totalPayment, totalInterest: totalPayment - loan, months};
}
export function rentalAnalysis({price, annualRent, vacancyRate = 0, serviceCharges = 0, managementRate = 0, maintenance = 0, otherAnnualCosts = 0, acquisitionFees = 0, annualDebtService = 0, loan = 0}) {
  positive(price, 'Property price');
  nonnegative(annualRent, 'Annual rent');
  const vacancy = percent(vacancyRate, 'Vacancy rate');
  const occupiedRent = annualRent * (1 - vacancy);
  const management = occupiedRent * percent(managementRate, 'Management rate');
  for (const [v,l] of [[serviceCharges,'Service charges'],[maintenance,'Maintenance'],[otherAnnualCosts,'Other annual costs'],[acquisitionFees,'Acquisition fees'],[annualDebtService,'Annual debt service'],[loan,'Loan']]) nonnegative(v,l);
  if (loan > price) throw new RangeError('Loan must not exceed property price.');
  const operatingCosts = serviceCharges + management + maintenance + otherAnnualCosts;
  const noi = occupiedRent - operatingCosts;
  const acquisitionCost = price + acquisitionFees;
  const cashInvested = acquisitionCost - loan;
  const annualCashFlow = noi - annualDebtService;
  const grossYield = 100 * annualRent / price;
  const netYield = 100 * noi / acquisitionCost;
  const cashOnCash = cashInvested > 0 ? 100 * annualCashFlow / cashInvested : null;
  const contributionMargin = (1 - vacancy) * (1 - managementRate / 100);
  const breakEvenRent = contributionMargin > 0 ? (serviceCharges + maintenance + otherAnnualCosts + annualDebtService) / contributionMargin : null;
  return {occupiedRent, management, operatingCosts, noi, acquisitionCost, cashInvested, annualCashFlow, monthlyCashFlow: annualCashFlow / 12, grossYield, netYield, cashOnCash, breakEvenRent};
}
export function paymentPlan({price, installments}) {
  positive(price, 'Property price');
  if (!Array.isArray(installments) || installments.length === 0) throw new RangeError('Provide at least one installment.');
  const rows = installments.map(({label, percentage}, i) => {
    const rate = percent(percentage, 'Installment ' + (i + 1));
    if (typeof label !== 'string' || !label.trim()) throw new RangeError('Every installment needs a label.');
    return {label: label.trim(), percentage, amount: price * rate};
  });
  const totalPercent = rows.reduce((sum, row) => sum + row.percentage, 0);
  if (totalPercent > 100 + 1e-8) throw new RangeError('Installments cannot exceed 100%.');
  const totalScheduled = rows.reduce((sum, row) => sum + row.amount, 0);
  return {rows, totalPercent, totalScheduled, unassigned: Math.max(0, price - totalScheduled), isComplete: Math.abs(totalPercent - 100) < 1e-8};
}
