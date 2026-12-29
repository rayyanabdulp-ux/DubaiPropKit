import test from 'node:test';
import assert from 'node:assert/strict';
import {acquisitionCosts,mortgagePayment,rentalAnalysis,paymentPlan} from '../src/calculators.js';
const near=(actual,expected,tolerance=1e-7)=>assert.ok(Math.abs(actual-expected)<=tolerance, actual+' differs from '+expected);

test('acquisition: standard example separates registration and brokerage tax',()=>{
  const r=acquisitionCosts({price:2_500_000,registrationRate:4,brokerageRate:2,brokerageTaxRate:5,adminFees:5_000});
  assert.equal(r.registration,100_000);assert.equal(r.brokerage,50_000);assert.equal(r.brokerageTax,2_500);
  assert.equal(r.totalFees,157_500);assert.equal(r.totalAcquisition,2_657_500);
});
test('acquisition: zero and optional fees',()=>{
  assert.equal(acquisitionCosts({price:100}).totalAcquisition,100);
  assert.equal(acquisitionCosts({price:100,otherFees:20}).totalFees,20);
});
test('acquisition: validates positive price and percentages',()=>{
  assert.throws(()=>acquisitionCosts({price:0}),RangeError);
  assert.throws(()=>acquisitionCosts({price:100,registrationRate:101}),RangeError);
  assert.throws(()=>acquisitionCosts({price:100,adminFees:NaN}),RangeError);
});
test('mortgage: reference amortization',()=>{
  const r=mortgagePayment({loan:1_000_000,annualRate:5,termYears:25});
  near(r.monthlyPayment,5845.900415,0.001);
  near(r.totalInterest,r.monthlyPayment*300-1_000_000);
});
test('mortgage: zero interest and zero loan',()=>{
  assert.equal(mortgagePayment({loan:120_000,annualRate:0,termYears:10}).monthlyPayment,1000);
  assert.equal(mortgagePayment({loan:0,annualRate:4,termYears:25}).monthlyPayment,0);
});
test('mortgage: whole-month terms only',()=>{
  assert.equal(mortgagePayment({loan:1200,annualRate:0,termYears:1/12}).monthlyPayment,1200);
  assert.throws(()=>mortgagePayment({loan:1000,annualRate:4,termYears:0.1}),RangeError);
});
test('rental: accounts for vacancy, costs, financing and total capital employed',()=>{
  const r=rentalAnalysis({price:1_000_000,annualRent:100_000,vacancyRate:10,serviceCharges:10_000,managementRate:5,maintenance:5_000,acquisitionFees:40_000,annualDebtService:30_000,loan:500_000});
  assert.equal(r.occupiedRent,90_000);assert.equal(r.management,4500);assert.equal(r.noi,70_500);
  assert.equal(r.annualCashFlow,40_500);assert.equal(r.monthlyCashFlow,3375);assert.equal(r.grossYield,10);
  near(r.netYield,100*70_500/1_040_000);near(r.cashOnCash,7.5);
  near(r.breakEvenRent,45_000/(0.9*0.95));
});
test('rental: negative cash-flow and undefined return',()=>{
  const r=rentalAnalysis({price:100,annualRent:0,loan:100,annualDebtService:5});
  assert.equal(r.cashOnCash,null);assert.equal(r.annualCashFlow,-5);
  assert.equal(rentalAnalysis({price:100,annualRent:0,vacancyRate:100}).breakEvenRent,null);
});
test('rental: reject overfinancing',()=>assert.throws(()=>rentalAnalysis({price:100,annualRent:10,loan:101}),RangeError));
test('payment plan: complete schedule',()=>{
  const p=paymentPlan({price:3_000_000,installments:[{label:'Deposit',percentage:10},{label:'Handover',percentage:90}]});
  assert.equal(p.rows[0].amount,300_000);assert.equal(p.totalScheduled,3_000_000);assert.equal(p.unassigned,0);assert.equal(p.isComplete,true);
});
test('payment plan: incomplete and invalid schedules',()=>{
  const p=paymentPlan({price:100,installments:[{label:'Deposit',percentage:30}]});
  assert.equal(p.unassigned,70);assert.equal(p.isComplete,false);
  assert.throws(()=>paymentPlan({price:100,installments:[{label:'A',percentage:80},{label:'B',percentage:21}]}),RangeError);
  assert.throws(()=>paymentPlan({price:100,installments:[{label:'',percentage:10}]}),RangeError);
});
