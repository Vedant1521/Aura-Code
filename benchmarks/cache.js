const { BoundedCache } = require('../out/cache/boundedCache');

function runCacheBenchmark() {
    console.log("=== BoundedCache Benchmark ===");

    const maxSize = 100;
    const cache = new BoundedCache(maxSize);

    // 1. Verify Eviction Correctness
    // Insert 150 items. The cache size must never exceed 100.
    for (let i = 0; i < 150; i++) {
        cache.set(`key-${i}`, `value-${i}`);
    }
    
    // Check that we can't find the early ones, and size is correct.
    let activeEntries = 0;
    for (let i = 0; i < 150; i++) {
        if (cache.get(`key-${i}`) !== undefined) {
            activeEntries++;
        }
    }
    console.log(`Eviction Validation: Cache size is bounded at ${activeEntries} entries (Expected: <= ${maxSize})`);

    // Reset cache
    cache.clear();

    // 2. Measure Hit Rate under a Zipf-like (repeated) Access Pattern
    // We generate a set of keys with a power-law-like frequency distribution.
    // Some keys are accessed frequently, others rarely.
    const uniqueKeys = 300; // Larger than cache size to force evictions
    const operations = 10000;
    const testKeys = [];
    
    // Generate test keys with Zipf-like distribution:
    // P(key) proportional to 1 / index
    for (let i = 0; i < operations; i++) {
        // Zipf approximation: select an index
        const rand = Math.random();
        // 80/20 rule: 80% of accesses go to 20% of keys (60 keys)
        let keyIdx;
        if (rand < 0.8) {
            keyIdx = Math.floor(Math.random() * (uniqueKeys * 0.2));
        } else {
            keyIdx = Math.floor(uniqueKeys * 0.2) + Math.floor(Math.random() * (uniqueKeys * 0.8));
        }
        testKeys.push(`key-${keyIdx}`);
    }

    // Warm up and populate cache
    let hits = 0;
    let misses = 0;
    
    const startTime = performance.now();
    for (let i = 0; i < operations; i++) {
        const key = testKeys[i];
        const val = cache.get(key);
        if (val !== undefined) {
            hits++;
        } else {
            misses++;
            cache.set(key, `value-${i}`);
        }
    }
    const endTime = performance.now();
    const duration = endTime - startTime;
    const hitRate = (hits / operations) * 100;
    const throughput = operations / duration; // ops/ms

    console.log(`\nHit Rate Results:`);
    console.log(`- Total Operations: ${operations}`);
    console.log(`- Hits: ${hits}`);
    console.log(`- Misses: ${misses}`);
    console.log(`- Measured Hit Rate: ${hitRate.toFixed(2)}%`);
    console.log(`- Retrieval & Insertion Latency: ${(duration / operations * 1000).toFixed(3)} microseconds per operation`);
    console.log(`- Throughput: ${throughput.toFixed(2)} ops/ms (${(throughput * 1000).toFixed(0)} ops/sec)`);

    // 3. Compare with Native ES6 Map (baseline lookup speed)
    const nativeMap = new Map();
    const nativeStart = performance.now();
    for (let i = 0; i < operations; i++) {
        const key = testKeys[i];
        const val = nativeMap.get(key);
        if (val === undefined) {
            nativeMap.set(key, `value-${i}`);
        }
    }
    const nativeEnd = performance.now();
    const nativeDuration = nativeEnd - nativeStart;
    const nativeThroughput = operations / nativeDuration;

    console.log(`\nComparison to Native Map (No eviction overhead):`);
    console.log(`- Native Map Latency: ${(nativeDuration / operations * 1000).toFixed(3)} microseconds per operation`);
    console.log(`- BoundedCache Overhead: ${(duration / nativeDuration).toFixed(1)}x slower due to eviction policy scoring`);
}

runCacheBenchmark();
