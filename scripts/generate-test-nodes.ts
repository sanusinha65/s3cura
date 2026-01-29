/**
 * Script to generate test data with 1000 nodes for testing lazy loading
 * 
 * Usage:
 * 1. Run: npx ts-node scripts/generate-test-nodes.ts
 * 2. Copy the output JSON
 * 3. Use MongoDB Compass or mongo shell to insert into chains collection
 * 
 * Or use this in browser console after logging in:
 * - Copy the generateTestChains() function
 * - Run: generateTestChains()
 * - This will create chains via API calls
 */

import { v4 as uuidv4 } from 'uuid';

interface TestNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: {
    query: string;
    response: string;
    chainId: string;
    createdAt: string;
  };
}

interface TestChain {
  chainId: string;
  userId: string; // Replace with your userId
  nodes: TestNode[];
  createdAt: string;
  updatedAt: string;
  x: number;
  y: number;
}

const NODE_WIDTH = 280;
const NODE_HEIGHT = 200;
const NODE_SPACING = 300;
const CHAIN_SPACING = 300;
const FIRST_NODE_X = 250;
const CANVAS_CENTER_Y = 400;

function generateTestChains(numChains: number = 50, nodesPerChain: number = 20): TestChain[] {
  const chains: TestChain[] = [];
  const now = new Date();
  
  // You'll need to replace this with your actual userId
  const userId = "YOUR_USER_ID_HERE";
  
  for (let chainIndex = 0; chainIndex < numChains; chainIndex++) {
    const chainId = `test-chain-${chainIndex + 1}`;
    const chainY = CANVAS_CENTER_Y + (chainIndex * CHAIN_SPACING);
    const nodes: TestNode[] = [];
    
    for (let nodeIndex = 0; nodeIndex < nodesPerChain; nodeIndex++) {
      const nodeX = FIRST_NODE_X + (nodeIndex * NODE_SPACING);
      const nodeId = `test-node-${chainIndex}-${nodeIndex}`;
      
      nodes.push({
        id: nodeId,
        type: "queryNode",
        position: { x: nodeX, y: chainY },
        data: {
          query: `Test Query ${chainIndex + 1}-${nodeIndex + 1}: What is the meaning of life?`,
          response: `Test Response ${chainIndex + 1}-${nodeIndex + 1}: This is a test response for lazy loading verification. The response contains enough text to test truncation and rendering performance.`,
          chainId: chainId,
          createdAt: new Date(now.getTime() + nodeIndex * 1000).toISOString(),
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
  
  return chains;
}

// Generate 1000 nodes (50 chains × 20 nodes)
const testChains = generateTestChains(50, 20);

console.log(`Generated ${testChains.length} chains with ${testChains.reduce((sum, c) => sum + c.nodes.length, 0)} total nodes`);
console.log("\n=== MongoDB Insert Command ===");
console.log("Use MongoDB Compass or mongo shell:");
console.log("\n// Connect to your database");
console.log("use mindmap");
console.log("\n// Insert chains (replace YOUR_USER_ID with actual userId)");
console.log(JSON.stringify(testChains, null, 2));

// Export for use in browser console
if (typeof window !== 'undefined') {
  (window as any).generateTestChains = async function(userId: string, token: string) {
    const chains = generateTestChains(50, 20).map(c => ({ ...c, userId }));
    
    console.log(`Creating ${chains.length} chains with ${chains.reduce((sum, c) => sum + c.nodes.length, 0)} nodes...`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const chain of chains) {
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
          console.log(`✓ Created chain ${chain.chainId}`);
        } else {
          errorCount++;
          const error = await response.text();
          console.error(`✗ Failed to create chain ${chain.chainId}:`, error);
        }
      } catch (error) {
        errorCount++;
        console.error(`✗ Error creating chain ${chain.chainId}:`, error);
      }
      
      // Small delay to avoid overwhelming the server
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    console.log(`\n✅ Complete! Created ${successCount} chains, ${errorCount} errors`);
    console.log('Refresh the page to see the nodes');
  };
}

export { generateTestChains, TestChain, TestNode };
