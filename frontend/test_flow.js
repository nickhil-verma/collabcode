const http = require('http');

const API_BASE = 'http://127.0.0.1:4000';

async function makeRequest(url, method, body = null) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || 80,
      path: urlObj.pathname + urlObj.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTest() {
  console.log('🧪 Starting End-to-End API Integration Test...');

  // Generate random email addresses to prevent duplicate key conflicts
  const randomId = Math.random().toString(36).substring(2, 7);
  const emailA = `host-${randomId}@company.com`;
  const emailB = `guest-${randomId}@company.com`;

  try {
    // 1. Sign Up User A (Host)
    console.log(`\n1️⃣ Creating Host User Profile: ${emailA}`);
    const signUpARes = await makeRequest(`${API_BASE}/api/auth`, 'POST', {
      action: 'signup',
      email: emailA,
      password: 'SecurePassword123',
      username: `Host User ${randomId}`,
    });
    console.log('Response Status:', signUpARes.status);
    console.log('Response Body:', signUpARes.body);

    if (signUpARes.status !== 200 || !signUpARes.body.success) {
      throw new Error('Host registration failed.');
    }

    // 2. Sign Up User B (Invitee)
    console.log(`\n2️⃣ Creating Invitee User Profile: ${emailB}`);
    const signUpBRes = await makeRequest(`${API_BASE}/api/auth`, 'POST', {
      action: 'signup',
      email: emailB,
      password: 'TeammatePassword456',
      username: `Teammate User ${randomId}`,
    });
    console.log('Response Status:', signUpBRes.status);
    console.log('Response Body:', signUpBRes.body);

    if (signUpBRes.status !== 200 || !signUpBRes.body.success) {
      throw new Error('Invitee registration failed.');
    }

    // 3. Create an invitation from User A to User B for a simulated room
    const roomId = `room-${randomId}-abcd`;
    const roomName = `Sprint Plan Workspace ${randomId}`;
    console.log(`\n3️⃣ Creating Invitation for Room "${roomName}" (${roomId})`);
    const inviteRes = await makeRequest(`${API_BASE}/api/invite`, 'POST', {
      roomId: roomId,
      roomName: roomName,
      invitedEmail: emailB,
      invitedBy: emailA,
    });
    console.log('Response Status:', inviteRes.status);
    console.log('Response Body:', inviteRes.body);

    if (inviteRes.status !== 200 || !inviteRes.body.success) {
      throw new Error('Invitation creation failed.');
    }

    const joiningCode = inviteRes.body.invitation.code;
    console.log(`💡 Generated 6-Character Joining Code: "${joiningCode}"`);

    // 4. Resolve the invitation code (User B redeeming the code on their dashboard)
    console.log(`\n4️⃣ Verifying and Redeeming joining code "${joiningCode}"`);
    const resolveRes = await makeRequest(`${API_BASE}/api/invite?code=${joiningCode}`, 'GET');
    console.log('Response Status:', resolveRes.status);
    console.log('Response Body:', resolveRes.body);

    if (resolveRes.status !== 200 || !resolveRes.body.success) {
      throw new Error('Invitation redemption failed.');
    }

    console.log('\n✅ SUCCESS: Entire API flow from profile registration to invitation code redemption completed flawlessly!');
  } catch (error) {
    console.error('\n❌ TEST FAILED:', error);
  }
}

runTest();
