const path = require('path');
const { ASTService } = require('../out/services/astService');
const { extractDeclaredNames } = require('../out/services/astAnalysis');

async function runASTBenchmark() {
    console.log("=== ASTService & Tree-Sitter Benchmark ===");

    const workspaceRoot = path.resolve(__dirname, '..');
    const service = new ASTService(workspaceRoot);

    // 1. Measure initialization and WASM load latency
    const initStart = performance.now();
    await service.initialize();
    const initEnd = performance.now();
    console.log(`- WebAssembly Parser Engine Init: ${(initEnd - initStart).toFixed(2)} ms`);

    const langStart = performance.now();
    const langLoaded = await service.ensureLanguage('javascript');
    const langEnd = performance.now();
    
    if (!langLoaded) {
        console.error("Failed to load JavaScript tree-sitter grammar. Exiting benchmark.");
        return;
    }
    console.log(`- JavaScript Grammar Load & Compilation: ${(langEnd - langStart).toFixed(2)} ms`);

    // 2. Synthesize representative inputs of different sizes
    const generateJSCode = (numFunctions) => {
        const lines = [];
        for (let i = 0; i < numFunctions; i++) {
            lines.push(`class HelperClass${i} {`);
            lines.push(`    constructor() { this.val = ${i}; }`);
            lines.push(`    getValue() { return this.val; }`);
            lines.push(`}`);
            lines.push(`function calculateSum${i}(a, b) {`);
            lines.push(`    const x = a + b;`);
            lines.push(`    const y = x * ${i};`);
            lines.push(`    return y;`);
            lines.push(`}`);
        }
        return lines.join('\n');
    };

    // Sizes: 10 functions (~90 lines), 100 functions (~900 lines), 500 functions (~4500 lines)
    const sizes = [
        { label: "Small (90 lines)", count: 10 },
        { label: "Medium (900 lines)", count: 100 },
        { label: "Large (4500 lines)", count: 500 }
    ];

    console.log("\nParsing Latency & Throughput Results:");
    
    for (const size of sizes) {
        const code = generateJSCode(size.count);
        const lineCount = code.split('\n').length;

        // Warm up
        const treeWarm = service.parseSync(code);
        if (treeWarm) treeWarm.delete();

        // Benchmark parsing
        const parseIterations = 50;
        const parseStart = performance.now();
        for (let i = 0; i < parseIterations; i++) {
            const tree = service.parseSync(code);
            if (tree) {
                tree.delete();
            }
        }
        const parseEnd = performance.now();
        const parseDuration = parseEnd - parseStart;
        const avgParseTime = parseDuration / parseIterations;
        const parseThroughput = (lineCount * parseIterations) / parseDuration;

        // Benchmark AST traversal / query (extractDeclaredNames)
        const tree = service.parseSync(code);
        const queryIterations = 50;
        const queryStart = performance.now();
        let declaredNames;
        for (let i = 0; i < queryIterations; i++) {
            declaredNames = extractDeclaredNames(tree);
        }
        const queryEnd = performance.now();
        const queryDuration = queryEnd - queryStart;
        const avgQueryTime = queryDuration / queryIterations;

        console.log(`- ${size.label}:`);
        console.log(`  * Size: ${lineCount} lines of JS`);
        console.log(`  * Avg Parse Time: ${avgParseTime.toFixed(3)} ms`);
        console.log(`  * Parse Throughput: ${parseThroughput.toFixed(0)} lines/ms (${(parseThroughput * 1000).toFixed(0)} lines/sec)`);
        console.log(`  * Declarations Extracted: ${declaredNames.size} symbols`);
        console.log(`  * Avg Query (extractDeclaredNames) Time: ${avgQueryTime.toFixed(3)} ms`);
        
        if (tree) tree.delete();
    }

    service.dispose();
}

runASTBenchmark().catch(err => {
    console.error("Benchmark failed with error:", err);
});
