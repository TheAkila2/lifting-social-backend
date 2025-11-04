// Quick test script to verify login functionality
const bcrypt = require('bcryptjs');

async function testPassword() {
  const plainPassword = 'password123';
  const storedHash = await bcrypt.hash(plainPassword, 10);
  
  console.log('Plain password:', plainPassword);
  console.log('Stored hash:', storedHash);
  
  const isMatch = await bcrypt.compare(plainPassword, storedHash);
  console.log('Password match:', isMatch);
  
  // Test with a wrong password
  const wrongMatch = await bcrypt.compare('wrongpassword', storedHash);
  console.log('Wrong password match:', wrongMatch);
}

testPassword().catch(console.error);
