/**
 * Browser Console Test Script for Lazy Loading
 * 
 * Copy and paste this entire script into your browser console after logging in
 * 
 * This will:
 * 1. Generate 1000 test nodes (50 chains × 20 nodes)
 * 2. Create them via API
 * 3. Show progress and results
 * 4. You can then refresh to see lazy loading in action
 */

(async function generate1000TestNodes() {
  console.log('🚀 Starting 1000-node lazy loading test...\n');
  
  // Get auth token from localStorage (stored as JSON under "auth" key)
  let token = null;
  let userId = 'test-user';
  
  try {
    const authData = localStorage.getItem('auth');
    if (authData) {
      const parsed = JSON.parse(authData);
      token = parsed.token;
      userId = parsed.userId || userId;
    }
  } catch (e) {
    console.error('❌ Error reading auth from localStorage:', e);
  }
  
  if (!token) {
    console.error('❌ Not logged in. Please log in first.');
    console.log('💡 Tip: Make sure you are logged in and localStorage contains "auth" key');
    return;
  }
  
  console.log(`📝 Using token: ${token.substring(0, 20)}...`);
  console.log(`📝 Using userId: ${userId}\n`);
  
  // Configuration
  const NUM_CHAINS = 50;
  const NODES_PER_CHAIN = 20;
  const NODE_SPACING = 300;
  const CHAIN_SPACING = 300;
  const FIRST_NODE_X = 250;
  const CANVAS_CENTER_Y = 400;
  
  const chains = [];
  const now = new Date();
  
  // Generate chains
  console.log(`📦 Generating ${NUM_CHAINS} chains with ${NODES_PER_CHAIN} nodes each...`);
  
  for (let chainIndex = 0; chainIndex < NUM_CHAINS; chainIndex++) {
    const chainId = `test-chain-${Date.now()}-${chainIndex}`;
    const chainY = CANVAS_CENTER_Y + (chainIndex * CHAIN_SPACING);
    const nodes = [];
    
    for (let nodeIndex = 0; nodeIndex < NODES_PER_CHAIN; nodeIndex++) {
      const nodeX = FIRST_NODE_X + (nodeIndex * NODE_SPACING);
      nodes.push({
        id: `test-node-${chainIndex}-${nodeIndex}`,
        type: "queryNode",
        position: { x: nodeX, y: chainY },
        data: {
          query: `Test Query ${chainIndex + 1}-${nodeIndex + 1}: What is React?`,
          response: `Test Response ${chainIndex + 1}-${nodeIndex + 1}: React is a JavaScript library for building user interfaces. This is a test response to verify lazy loading works correctly with many nodes.`,
          chainId: chainId,
          createdAt: new Date(now.getTime() + (chainIndex * 60000) + (nodeIndex * 1000)).toISOString(),
        },
      });
    }
    
    chains.push({
      chainId,
      userId,
      nodes,
      createdAt: new Date(now.getTime() + chainIndex * 60000).toISOString(),
      updatedAt: new Date(now.getTime() + chainIndex * 60000).toISOString(),
      x: FIRST_NODE_X,
      y: chainY,
    });
  }
  
  console.log(`✅ Generated ${chains.length} chains with ${chains.reduce((sum, c) => sum + c.nodes.length, 0)} total nodes\n`);
  console.log('📤 Creating chains via API...\n');
  
  // Create chains via API
  let successCount = 0;
  let errorCount = 0;
  const errors = [];
  
  for (let i = 0; i < chains.length; i++) {
    const chain = chains[i];
    
    try {
      const response = await fetch('/api/chains', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(chain),
      });
      
      if (response.ok) {
        successCount++;
        if (successCount % 10 === 0) {
          console.log(`  ✓ Created ${successCount}/${chains.length} chains...`);
        }
      } else {
        errorCount++;
        const errorText = await response.text();
        errors.push({ chainId: chain.chainId, error: errorText });
        console.error(`  ✗ Failed: ${chain.chainId}`);
      }
    } catch (error) {
      errorCount++;
      errors.push({ chainId: chain.chainId, error: error.message });
      console.error(`  ✗ Error: ${chain.chainId}`, error);
    }
    
    // Small delay to avoid overwhelming server
    if (i < chains.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('📊 RESULTS:');
  console.log('='.repeat(50));
  console.log(`✅ Successfully created: ${successCount} chains`);
  console.log(`❌ Errors: ${errorCount} chains`);
  console.log(`📈 Total nodes created: ${successCount * NODES_PER_CHAIN}`);
  
  if (errors.length > 0) {
    console.log('\n⚠️ Errors:');
    errors.slice(0, 5).forEach(e => {
      console.log(`  - ${e.chainId}: ${e.error}`);
    });
    if (errors.length > 5) {
      console.log(`  ... and ${errors.length - 5} more errors`);
    }
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('🎯 NEXT STEPS:');
  console.log('='.repeat(50));
  console.log('1. Refresh the page (F5)');
  console.log('2. Open browser console to see lazy loading logs');
  console.log('3. Look for: "🎨 Lazy Loading Stats"');
  console.log('4. Check Performance Monitor (add ?debug=true to URL)');
  console.log('5. Pan/zoom to see nodes appear/disappear');
  console.log('\n💡 Expected: Only ~20-50 nodes visible at once, not 1000!');
  console.log('='.repeat(50));
  
  return {
    success: successCount,
    errors: errorCount,
    totalNodes: successCount * NODES_PER_CHAIN
  };
})();
