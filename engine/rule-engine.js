/**
 * Rule Engine — evaluates ALL rules in PARALLEL
 * Returns individual results + overall system suggestion
 */

const RULES = {
  CREDIT_SCORE: 'Credit Score',
  INCOME:       'Income Sufficiency',
  AGE:          'Age Eligibility',
  EXISTING_LOANS: 'Existing Loans',
  GOVT_VERIFICATION: 'Government Verification'
};

/**
 * Rule 1: Credit Score Check
 * ≥ 750 → Strong Pass | 650-749 → Pass | 500-649 → Marginal | < 500 → Fail
 */
async function checkCreditScore({ credit_score }) {
  let passed, details, score_label;

  if (credit_score >= 750) {
    passed = true;
    score_label = 'Excellent';
    details = `Credit score ${credit_score} is excellent (≥750). Strong eligibility.`;
  } else if (credit_score >= 650) {
    passed = true;
    score_label = 'Good';
    details = `Credit score ${credit_score} meets the minimum requirement (≥650).`;
  } else if (credit_score >= 500) {
    passed = false;
    score_label = 'Poor';
    details = `Credit score ${credit_score} is below the minimum threshold of 650. Marginal case.`;
  } else {
    passed = false;
    score_label = 'Very Poor';
    details = `Credit score ${credit_score} is critically low (<500). Loan not advisable.`;
  }

  return {
    rule_name: RULES.CREDIT_SCORE,
    passed,
    score: credit_score,
    threshold: 650,
    details,
    score_label
  };
}

/**
 * Rule 2: Income Sufficiency
 * Monthly income must be ≥ 3× the estimated EMI
 */
async function checkIncome({ monthly_income, amount, tenure }) {
  // Estimate EMI at ~10% annual rate for rule checking
  const r = 10 / 12 / 100;
  const n = tenure;
  const estimatedEMI = (amount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const ratio = monthly_income / estimatedEMI;
  const passed = ratio >= 3;

  return {
    rule_name: RULES.INCOME,
    passed,
    score: Math.round(ratio * 100) / 100,
    threshold: 3,
    details: passed
      ? `Monthly income ₹${monthly_income.toLocaleString()} is ${ratio.toFixed(2)}× estimated EMI ₹${Math.round(estimatedEMI).toLocaleString()}, meeting the minimum 3× requirement.`
      : `Monthly income ₹${monthly_income.toLocaleString()} is only ${ratio.toFixed(2)}× estimated EMI ₹${Math.round(estimatedEMI).toLocaleString()}. Minimum required: 3×.`,
    estimated_emi: Math.round(estimatedEMI)
  };
}

/**
 * Rule 3: Age Eligibility
 * 21 - 65 years
 */
async function checkAge({ age }) {
  const passed = age >= 21 && age <= 65;

  return {
    rule_name: RULES.AGE,
    passed,
    score: age,
    threshold_min: 21,
    threshold_max: 65,
    details: passed
      ? `Age ${age} is within the eligible range (21–65 years).`
      : age < 21
        ? `Age ${age} is below the minimum eligible age of 21 years.`
        : `Age ${age} exceeds the maximum eligible age of 65 years.`
  };
}

/**
 * Rule 4: Existing Loans
 * Must have ≤ 2 active existing loans
 */
async function checkExistingLoans({ existing_loans }) {
  const passed = existing_loans <= 2;

  return {
    rule_name: RULES.EXISTING_LOANS,
    passed,
    score: existing_loans,
    threshold: 2,
    details: passed
      ? `Applicant has ${existing_loans} existing loan(s), within the acceptable limit of 2.`
      : `Applicant has ${existing_loans} existing loans, exceeding the maximum allowed limit of 2.`
  };
}

/**
 * Rule 5: Government Verification
 * Must be verified in govt database
 */
async function checkGovtVerification({ verified }) {
  return {
    rule_name: RULES.GOVT_VERIFICATION,
    passed: verified === true,
    score: verified ? 1 : 0,
    threshold: 1,
    details: verified
      ? 'Identity successfully verified against government database.'
      : 'Identity could not be verified. Government database returned no matching record.'
  };
}

/**
 * Main Rule Engine — runs all checks in PARALLEL
 */
async function evaluateRules(applicationData, isVerified) {
  const data = { ...applicationData, verified: isVerified };

  // Run all rules in parallel
  const [creditResult, incomeResult, ageResult, loansResult, govtResult] = await Promise.all([
    checkCreditScore(data),
    checkIncome(data),
    checkAge(data),
    checkExistingLoans(data),
    checkGovtVerification(data)
  ]);

  const results = [creditResult, incomeResult, ageResult, loansResult, govtResult];

  // Calculate overall suggestion
  const passedCount = results.filter(r => r.passed).length;
  const failedCritical = !creditResult.passed || !ageResult.passed || !govtResult.passed;

  let system_suggestion;
  if (passedCount === 5) {
    system_suggestion = 'Strongly Eligible';
  } else if (passedCount >= 4 && !failedCritical) {
    system_suggestion = 'Eligible';
  } else if (passedCount >= 3 && !failedCritical) {
    system_suggestion = 'Marginally Eligible';
  } else {
    system_suggestion = 'Not Eligible';
  }

  return {
    results,
    system_suggestion,
    passed_count: passedCount,
    total_rules: results.length
  };
}

module.exports = { evaluateRules, RULES };
