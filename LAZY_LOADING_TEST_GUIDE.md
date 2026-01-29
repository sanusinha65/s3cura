# Lazy Loading Test Guide

This guide explains how to test and verify that lazy loading works correctly with 1000+ nodes.

## Quick Test Methods

### Method 1: Browser Console Script (Easiest - Recommended)

1. **Log in to your application**
2. **Open browser console** (F12 or Cmd+Option+I)
3. **Copy the entire contents of `scripts/browser-console-test.js`** and paste into console
4. **Press Enter** - it will automatically generate and create 1000 nodes
5. **Refresh the page** to see lazy loading in action

**OR** copy and paste this simplified version:

```javascript
// Quick Test Script - Copy entire block and paste in browser console
(async function() {
  // Get token from localStorage (stored as JSON under "auth" key)
  let token = null;
  let userId = 'test-user';
  try {
    const authData = localStorage.getItem('auth');
    if (authData) {
      const parsed = JSON.parse(authData);
      token = parsed.token;
      userId = parsed.userId || userId;
    }
  } catch(e) {}
  
  if (!token) { console.error('❌ Not logged in'); return; }
  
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
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(chain)
      });
      if (res.ok) { success++; if (success % 10 === 0) console.log(`✓ ${success}/50`); }
      await new Promise(r => setTimeout(r, 50));
    } catch(e) {}
  }
  console.log(`✅ Created ${success} chains (${success * 20} nodes). Refresh page!`);
})();
```

**OR use the full script** from `scripts/browser-console-test.js` for better logging and error handling.

### Method 1b: Original Detailed Script

If you prefer the detailed version with better logging:
```javascript
  // Get token from localStorage (stored as JSON under "auth" key)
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
    console.error('❌ Error reading auth:', e);
  }
  
  if (!token) {
    console.error('❌ Not logged in. Please log in first.');
    return;
  }
  
  const chains = [];
  const NODE_SPACING = 300;
  const CHAIN_SPACING = 300;
  const FIRST_NODE_X = 250;
  const CANVAS_CENTER_Y = 400;
  
  console.log('🚀 Generating 1000 test nodes...');
  
  for (let chainIndex = 0; chainIndex < 50; chainIndex++) {
    const chainId = `test-chain-${chainIndex + 1}`;
    const chainY = CANVAS_CENTER_Y + (chainIndex * CHAIN_SPACING);
    const nodes = [];
    
    for (let nodeIndex = 0; nodeIndex < 20; nodeIndex++) {
      const nodeX = FIRST_NODE_X + (nodeIndex * NODE_SPACING);
      nodes.push({
        id: `test-node-${chainIndex}-${nodeIndex}`,
        type: "queryNode",
        position: { x: nodeX, y: chainY },
        data: {
          query: `Test Query ${chainIndex + 1}-${nodeIndex + 1}`,
          response: `Test Response ${chainIndex + 1}-${nodeIndex + 1}: This is a test response for lazy loading verification.`,
          chainId: chainId,
          createdAt: new Date().toISOString(),
        },
      });
    }
    
    chains.push({
      chainId,
      userId,
      nodes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      x: FIRST_NODE_X,
      y: chainY,
    });
  }
  
  console.log(`Creating ${chains.length} chains...`);
  let success = 0;
  let errors = 0;
  
  for (const chain of chains) {
    try {
      const res = await fetch('/api/chains', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(chain),
      });
      
      if (res.ok) {
        success++;
        if (success % 10 === 0) console.log(`✓ Created ${success} chains...`);
      } else {
        errors++;
        console.error(`✗ Failed: ${chain.chainId}`);
      }
    } catch (error) {
      errors++;
      console.error(`✗ Error: ${chain.chainId}`, error);
    }
    
    // Small delay to avoid overwhelming server
    await new Promise(r => setTimeout(r, 50));
  }
  
  console.log(`\n✅ Complete! Created ${success} chains, ${errors} errors`);
  console.log('🔄 Refresh the page to see lazy loading in action!');
}

generateTestNodes();
```

4. **Run the function** - It will create 50 chains with 20 nodes each (1000 total nodes)
5. **Refresh the page** to see the nodes load
6. **Check the console** for lazy loading stats

### Method 2: Using the Test Script

1. **Install ts-node** (if not already installed):
   ```bash
   npm install -D ts-node
   ```

2. **Run the test data generator**:
   ```bash
   npx ts-node scripts/generate-test-nodes.ts
   ```

3. **Copy the output JSON** and insert into MongoDB using MongoDB Compass or mongo shell

4. **Refresh your application** to see the nodes

### Method 3: Enable Debug Panel

1. **Add `?debug=true` to your URL**: `http://localhost:3000?debug=true`
2. **Performance Monitor** will appear in bottom-right corner
3. **Shows real-time stats**:
   - Total nodes in store
   - Visible nodes (rendered)
   - Hidden nodes (not rendered)
   - Efficiency percentage
   - Render time

## What to Look For

### ✅ Success Indicators

1. **Console Logs**:
   ```
   🎨 Lazy Loading Stats:
   ├─ Total Nodes: 1000
   ├─ Visible Nodes: 25
   ├─ Hidden Nodes: 975 (2.5% efficiency)
   ├─ Viewport: (-100, -50) to (1920, 1080)
   └─ Zoom: 1.00x
   ```

2. **Performance Monitor**:
   - Total Nodes: 1000
   - Visible Nodes: ~20-50 (varies with viewport)
   - Efficiency: 2-5% (most nodes hidden)
   - Render Time: < 16ms (smooth 60fps)

3. **Browser DevTools**:
   - Open **Elements** tab
   - Search for `.react-flow__node`
   - Should see ~20-50 nodes, not 1000

4. **Performance**:
   - Smooth panning/zooming
   - No lag or stuttering
   - Fast initial load

### ❌ Failure Indicators

1. **All 1000 nodes rendered**:
   - Check console: "Visible Nodes: 1000"
   - Performance Monitor shows 100% efficiency
   - Browser lags when panning

2. **No nodes visible**:
   - Check viewport calculation
   - Verify nodes have valid positions
   - Check initial viewport detection

3. **Performance issues**:
   - Render time > 16ms
   - Stuttering during pan/zoom
   - High memory usage

## Testing Scenarios

### Test 1: Initial Load
1. Load page with 1000 nodes
2. **Expected**: Only nodes in initial viewport rendered (~20-50)
3. **Check**: Console shows "Initial viewport detected"

### Test 2: Panning
1. Pan canvas left/right/up/down
2. **Expected**: New nodes appear as you pan, old ones disappear
3. **Check**: Console logs update showing new visible node counts

### Test 3: Zooming
1. Zoom in (should see fewer nodes)
2. Zoom out (should see more nodes)
3. **Expected**: Visible node count changes with zoom level
4. **Check**: Console shows zoom level affecting visible count

### Test 4: Selected Node
1. Select a node outside viewport
2. **Expected**: Selected node becomes visible even if outside viewport
3. **Check**: Console shows selected node always included

### Test 5: Edge Filtering
1. Pan to different area
2. **Expected**: Only edges between visible nodes are rendered
3. **Check**: Console shows edge count matching visible nodes

## Performance Benchmarks

### Expected Performance with 1000 Nodes

| Metric | Target | Good | Acceptable | Poor |
|--------|--------|------|------------|------|
| Visible Nodes | 20-50 | 50-100 | 100-200 | 200+ |
| Efficiency | 2-5% | 5-10% | 10-20% | 20%+ |
| Render Time | < 8ms | 8-16ms | 16-32ms | 32ms+ |
| FPS | 60 | 30-60 | 15-30 | < 15 |
| Memory Usage | Low | Medium | High | Very High |

### Measuring Performance

1. **Open Chrome DevTools** → Performance tab
2. **Click Record**
3. **Pan/zoom the canvas** for 5 seconds
4. **Stop recording**
5. **Check**:
   - FPS should stay near 60
   - No long tasks (>50ms)
   - Smooth frame rendering

## Debugging Tips

### If Lazy Loading Isn't Working

1. **Check viewport calculation**:
   ```javascript
   // In browser console
   console.log('Viewport:', window.__REACT_FLOW_VIEWPORT__);
   ```

2. **Verify node positions**:
   ```javascript
   // Check if nodes have valid positions
   const nodes = window.__REDUX_STORE__.getState().canvas.nodes;
   console.log('Node positions:', nodes.map(n => n.position));
   ```

3. **Check ReactFlow props**:
   - Ensure `onlyRenderVisibleElements={true}` is set
   - Verify `nodes` prop contains filtered nodes

4. **Monitor re-renders**:
   ```javascript
   // Add to Canvas component
   useEffect(() => {
     console.log('Canvas re-rendered');
   });
   ```

### Common Issues

**Issue**: All nodes visible on initial load
- **Cause**: Initial viewport detection showing all nodes
- **Fix**: This is intentional - ensures nodes are visible on first load

**Issue**: Nodes not appearing when panning
- **Cause**: Viewport not updating correctly
- **Fix**: Check `handleViewportChange` callback

**Issue**: Performance still slow
- **Cause**: Too many nodes in viewport
- **Fix**: Reduce `VIEWPORT_BUFFER` or optimize node rendering

## Advanced Testing

### Load Test with 10,000 Nodes

```javascript
// Generate 10,000 nodes (200 chains × 50 nodes)
async function generateMassiveTest() {
  // Similar to above but with 200 chains and 50 nodes each
  // This tests extreme scalability
}
```

### Stress Test

1. Generate 1000 nodes
2. Rapidly pan/zoom for 30 seconds
3. Monitor:
   - Memory usage (should be stable)
   - CPU usage (should be reasonable)
   - No crashes or errors

### Visual Verification

1. **Enable React DevTools Profiler**
2. **Record a session** while panning
3. **Check component render counts**:
   - QueryNode should only render ~20-50 times
   - Not 1000 times

## Conclusion

With proper lazy loading:
- ✅ Only 20-50 nodes rendered at once (even with 1000+ total)
- ✅ Smooth 60fps performance
- ✅ Low memory usage
- ✅ Fast pan/zoom interactions

The lazy loading implementation ensures your canvas can scale to thousands of nodes while maintaining excellent performance!
