/**
 * QUICK TEST SNIPPET - Copy and paste this into browser console
 * 
 * This is a minimal version that correctly reads token from localStorage.auth
 */

(async function() {
  // Get token from localStorage (stored as JSON under "auth" key)
  const authData = localStorage.getItem('auth');
  if (!authData) {
    console.error('❌ Not logged in. Please log in first.');
    return;
  }
  
  const parsed = JSON.parse(authData);
  const token = parsed.token;
  const userId = parsed.userId || 'test-user';
  
  if (!token) {
    console.error('❌ No token found in auth data');
    return;
  }
  
  console.log('🚀 Generating 1000 test nodes...');
  
  const chains = [];
  for (let c = 0; c < 50; c++) {
    const nodes = [];
    for (let n = 0; n < 20; n++) {
      nodes.push({
        id: `test-${c}-${n}`,
        type: "queryNode",
        position: { x: 250 + n * 300, y: 400 + c * 300 },
        data: {
          query: `Test ${c}-${n}`,
          response: `Response ${c}-${n}`,
          chainId: `chain-${c}`,
          createdAt: new Date().toISOString()
        }
      });
    }
    chains.push({
      chainId: `chain-${c}`,
      userId,
      nodes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      x: 250,
      y: 400 + c * 300
    });
  }
  
  let success = 0;
  for (const chain of chains) {
    try {
      const res = await fetch('/api/chains', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(chain)
      });
      if (res.ok) { 
        success++; 
        if (success % 10 === 0) console.log(`✓ ${success}/50`); 
      }
      await new Promise(r => setTimeout(r, 50));
    } catch(e) {
      console.error('Error:', e);
    }
  }
  console.log(`✅ Created ${success} chains (${success * 20} nodes). Refresh page!`);
})();
