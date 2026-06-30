// Mock the 'vscode' module before requiring DeduplicationService
const Module = require('module');
const originalRequire = Module.prototype.require;

const mockVscode = {
    Position: class Position {
        constructor(line, character) {
            this.line = line;
            this.character = character;
        }
    },
    Range: class Range {
        constructor(startLine, startChar, endLine, endChar) {
            this.start = new mockVscode.Position(startLine, startChar);
            this.end = new mockVscode.Position(endLine, endChar);
        }
    }
};

Module.prototype.require = function (id) {
    if (id === 'vscode') {
        return mockVscode;
    }
    return originalRequire.apply(this, arguments);
};

const { DeduplicationService } = require('../out/services/deduplicationService');

class MockTextDocument {
    constructor(text) {
        this.lines = text.split('\n');
    }
    get lineCount() {
        return this.lines.length;
    }
    lineAt(lineNum) {
        if (lineNum < 0 || lineNum >= this.lines.length) {
            throw new Error(`Line ${lineNum} out of range`);
        }
        return {
            text: this.lines[lineNum]
        };
    }
}

function runDeduplicationBenchmark() {
    console.log("=== DeduplicationService Benchmark ===");

    const service = new DeduplicationService();

    // Define test cases
    const testCases = [
        {
            name: "Normal completion (should proceed)",
            document: "const x = 1;\nconst y = 2;\n",
            line: 2,
            char: 0,
            completion: "const z = x + y;\nconsole.log(z);",
            expectedProceed: true
        },
        {
            name: "Lookbehind duplication (complete overlap with preceding code)",
            document: "const x = 1;\nconst y = 2;\n",
            line: 2,
            char: 0,
            completion: "const x = 1;\nconst y = 2;\n",
            expectedProceed: false
        },
        {
            name: "Lookahead structural duplication (duplicates code below cursor)",
            document: "const x = 1;\n\nconsole.log(x);\nreturn x;",
            line: 1,
            char: 0,
            completion: "console.log(x);\nreturn x;",
            expectedProceed: false
        },
        {
            name: "Trailing overlap duplication (trailing braces duplicate below cursor)",
            document: "function test() {\n    const x = 1;\n    \n}",
            line: 2,
            char: 4,
            completion: "console.log(x);\n}",
            expectedProceed: false
        }
    ];

    // 1. Run accuracy checks
    console.log("\nAccuracy Results:");
    let successfulSuppresions = 0;
    let expectedSuppresions = 0;

    for (const tc of testCases) {
        const doc = new MockTextDocument(tc.document);
        const pos = new mockVscode.Position(tc.line, tc.char);
        const result = service.check(doc, pos, tc.completion);

        const matchesExpectation = result.proceed === tc.expectedProceed;
        console.log(`- [${matchesExpectation ? "PASS" : "FAIL"}] ${tc.name}`);
        console.log(`  Completion: ${JSON.stringify(tc.completion)}`);
        console.log(`  Result: proceed=${result.proceed}, reason=${result.reasonText || 'None'}, final_comp=${JSON.stringify(result.completion)}`);
        
        if (!tc.expectedProceed) {
            expectedSuppresions++;
            if (!result.proceed) {
                successfulSuppresions++;
            }
        }
    }

    const suppressionRate = (successfulSuppresions / expectedSuppresions) * 100;
    console.log(`- Suppression Rate for Duplicate Code: ${suppressionRate.toFixed(2)}% (${successfulSuppresions}/${expectedSuppresions})`);

    // 2. Measure Latency under repeated runs
    const iterations = 5000;
    const startTime = performance.now();
    for (let i = 0; i < iterations; i++) {
        for (const tc of testCases) {
            const doc = new MockTextDocument(tc.document);
            const pos = new mockVscode.Position(tc.line, tc.char);
            service.check(doc, pos, tc.completion);
        }
    }
    const endTime = performance.now();
    const duration = endTime - startTime;
    const totalRuns = iterations * testCases.length;
    const avgLatencyUs = (duration / totalRuns) * 1000;

    console.log(`\nLatency Results:`);
    console.log(`- Total Runs: ${totalRuns}`);
    console.log(`- Total Time: ${duration.toFixed(2)} ms`);
    console.log(`- Average Latency: ${avgLatencyUs.toFixed(3)} microseconds per check`);
    console.log(`- Throughput: ${(totalRuns / duration * 1000).toFixed(0)} checks/sec`);
}

runDeduplicationBenchmark();
