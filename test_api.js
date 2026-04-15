const fs = require('fs');
const path = require('path');

async function test() {
  try {
    // 1. register
    const regRes = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Testy',
        email: 'test' + Date.now() + '@loanapp.com',
        password: 'password123',
        phone: '1234567890'
      })
    });
    const regData = await regRes.json();
    console.log('Register:', regData);
    const token = regData.token;

    // 2. submit apply
    const FormDataInfo = require('form-data');
    const form = new FormDataInfo();
    form.append('name', 'Testy');
    form.append('age', '30');
    form.append('phone', '1234567890');
    form.append('id_number', 'TEST1234');
    form.append('address', '123 Test St');
    form.append('annual_income', '600000');
    form.append('employment_type', 'salaried');
    form.append('credit_score', '750');
    form.append('existing_loans', '0');
    form.append('amount', '500000');
    form.append('tenure', '12');
    form.append('purpose', 'Personal');

    form.append('id_proof', fs.createReadStream(path.join(__dirname, 'test.pdf')));
    form.append('income_proof', fs.createReadStream(path.join(__dirname, 'test.pdf')));

    const applyRes = await fetch('http://localhost:3000/api/loans', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        ...form.getHeaders()
      },
      body: form
    });

    const applyData = await applyRes.json();
    console.log('Apply status:', applyRes.status);
    console.log('Apply data:', applyData);
  } catch(e) {
    console.error(e);
  }
}
test();
