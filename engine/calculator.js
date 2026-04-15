/**
 * Loan Calculation Module
 * EMI using reducing balance formula, interest rate based on credit score
 */

/**
 * Determine interest rate based on credit score and loan amount
 */
function getInterestRate(creditScore, amount) {
  let baseRate;

  if (creditScore >= 750) {
    baseRate = 8.5;    // Excellent credit
  } else if (creditScore >= 700) {
    baseRate = 10.0;   // Good credit
  } else if (creditScore >= 650) {
    baseRate = 12.5;   // Fair credit
  } else if (creditScore >= 600) {
    baseRate = 15.0;   // Poor credit
  } else {
    baseRate = 18.0;   // Very poor credit
  }

  // Slight adjustment for loan amount
  if (amount > 5000000) baseRate += 0.5;       // > 50 Lakh
  else if (amount > 2000000) baseRate += 0.25;  // > 20 Lakh

  return Math.round(baseRate * 100) / 100;
}

/**
 * Calculate EMI using reducing balance formula
 * EMI = P × r × (1+r)^n / ((1+r)^n - 1)
 */
function calculateEMI(principal, annualRate, tenureMonths) {
  const r = annualRate / 12 / 100;
  if (r === 0) return principal / tenureMonths;
  const emi = (principal * r * Math.pow(1 + r, tenureMonths)) /
               (Math.pow(1 + r, tenureMonths) - 1);
  return Math.round(emi * 100) / 100;
}

/**
 * Generate month-by-month repayment schedule
 */
function generateSchedule(principal, emi, annualRate, tenureMonths) {
  const r = annualRate / 12 / 100;
  let balance = principal;
  const schedule = [];

  for (let month = 1; month <= tenureMonths; month++) {
    const interestComponent = Math.round(balance * r * 100) / 100;
    const principalComponent = Math.round((emi - interestComponent) * 100) / 100;
    balance = Math.round((balance - principalComponent) * 100) / 100;
    if (balance < 0) balance = 0;

    schedule.push({
      month,
      emi: Math.round(emi),
      principal_component: Math.round(principalComponent),
      interest_component: Math.round(interestComponent),
      closing_balance: Math.round(balance)
    });
  }
  return schedule;
}

/**
 * Main calculation function
 */
function calculateLoan(principal, creditScore, tenureMonths) {
  const interestRate = getInterestRate(creditScore, principal);
  const emi = calculateEMI(principal, interestRate, tenureMonths);
  const totalPayment = Math.round(emi * tenureMonths);
  const totalInterest = Math.round(totalPayment - principal);
  const schedule = generateSchedule(principal, emi, interestRate, tenureMonths);

  return {
    principal,
    interest_rate: interestRate,
    tenure_months: tenureMonths,
    emi: Math.round(emi),
    total_payment: totalPayment,
    total_interest: totalInterest,
    schedule
  };
}

module.exports = { calculateLoan, getInterestRate, calculateEMI };
