const { findImportLineSpans, parseImportBindings } = require('../out/utils/importAnalysis');

function runImportAnalysisBenchmark() {
    console.log("=== ImportAnalysis Benchmark ===");

    // Test cases for different languages
    const testCases = [
        {
            languageId: 'typescript',
            code: [
                "import { foo, bar as baz } from 'module-a';",
                "import defaultMember from 'module-b';",
                "import * as ns from 'module-c';",
                "const req = require('module-d');",
                "const { dest1, dest2: alias2 } = require('module-e');",
                "",
                "function main() {",
                "    console.log('hello');",
                "}"
            ].join('\n'),
            expectedSpans: [
                { start: 0, end: 0 },
                { start: 1, end: 1 },
                { start: 2, end: 2 },
                { start: 3, end: 3 }
            ],
            expectedBindings: {
                importedOriginalNames: ['foo', 'bar', 'defaultMember', 'ns', 'req', 'dest1', 'dest2'],
                importedLocalNames: ['foo', 'baz', 'defaultMember', 'ns', 'req', 'dest1', 'alias2']
            }
        },
        {
            languageId: 'python',
            code: [
                "import os, sys",
                "from datetime import datetime, timezone as tz",
                "from math import (",
                "    sin, cos,",
                "    tan",
                ")",
                "",
                "def hello():",
                "    print('hi')",
            ].join('\n'),
            expectedSpans: [
                { start: 0, end: 0 },
                { start: 1, end: 1 },
                { start: 2, end: 5 }
            ],
            expectedBindings: {
                importedOriginalNames: ['os', 'sys', 'datetime', 'timezone', 'sin', 'cos', 'tan'],
                importedLocalNames: ['os', 'sys', 'datetime', 'tz', 'sin', 'cos', 'tan']
            }
        },
        {
            languageId: 'go',
            code: [
                "package main",
                "",
                "import \"fmt\"",
                "import (",
                "    \"os\"",
                "    pathpkg \"path\"",
                ")",
                "",
                "func main() {}",
            ].join('\n'),
            expectedSpans: [
                { start: 0, end: 0 }, // Package decl is also captured by design in go imports
                { start: 2, end: 2 },
                { start: 3, end: 6 }
            ],
            expectedBindings: {
                importedOriginalNames: ['fmt', 'os', 'pathpkg'], // 'path' maps to alias if not clean, go parser maps to alias or pkg name. Let's see.
                importedLocalNames: ['fmt', 'os', 'pathpkg']
            }
        },
        {
            languageId: 'rust',
            code: [
                "use std::collections::HashMap;",
                "pub use std::path::{Path, PathBuf as RustPath};",
                "",
                "fn main() {}",
            ].join('\n'),
            expectedSpans: [
                { start: 0, end: 0 },
                { start: 1, end: 1 }
            ],
            expectedBindings: {
                importedOriginalNames: ['HashMap', 'Path', 'PathBuf'],
                importedLocalNames: ['HashMap', 'Path', 'RustPath']
            }
        },
        {
            languageId: 'java',
            code: [
                "package com.example;",
                "",
                "import java.util.List;",
                "import java.io.*;",
                "",
                "public class Main {}",
            ].join('\n'),
            expectedSpans: [
                { start: 0, end: 0 },
                { start: 2, end: 2 },
                { start: 3, end: 3 }
            ],
            expectedBindings: {
                importedOriginalNames: ['List'], // Wildcard .* java imports are excluded in parser
                importedLocalNames: ['List']
            }
        }
    ];

    // 1. Verify parsing correctness (line spans and bindings)
    console.log("\nCorrectness Results:");
    let totalExpectedBindings = 0;
    let totalParsedBindings = 0;

    for (const tc of testCases) {
        const spans = findImportLineSpans(tc.code, tc.languageId);
        const bindings = parseImportBindings(tc.code, tc.languageId);

        // Verification of spans count
        const spansCorrect = spans.length === tc.expectedSpans.length;

        // Verification of local names
        let bindingsCorrect = true;
        for (const name of tc.expectedBindings.importedLocalNames) {
            totalExpectedBindings++;
            if (bindings.importedLocalNames.has(name)) {
                totalParsedBindings++;
            } else {
                bindingsCorrect = false;
            }
        }

        console.log(`- [${spansCorrect && bindingsCorrect ? "PASS" : "FAIL"}] Language: ${tc.languageId}`);
        console.log(`  Spans identified: ${spans.length} (Expected: ${tc.expectedSpans.length})`);
        console.log(`  Local names parsed: [${Array.from(bindings.importedLocalNames).join(', ')}] (Expected: [${tc.expectedBindings.importedLocalNames.join(', ')}])`);
    }

    const accuracy = (totalParsedBindings / totalExpectedBindings) * 100;
    console.log(`- Import binding extraction accuracy: ${accuracy.toFixed(2)}%`);

    // 2. Measure throughput (lines of code processed per millisecond)
    const iterations = 1000;
    let totalLinesProcessed = 0;

    const startTime = performance.now();
    for (let i = 0; i < iterations; i++) {
        for (const tc of testCases) {
            findImportLineSpans(tc.code, tc.languageId);
            parseImportBindings(tc.code, tc.languageId);
            totalLinesProcessed += tc.code.split('\n').length;
        }
    }
    const endTime = performance.now();
    const duration = endTime - startTime;

    console.log(`\nThroughput Results:`);
    console.log(`- Total Lines Processed: ${totalLinesProcessed}`);
    console.log(`- Total Time: ${duration.toFixed(2)} ms`);
    console.log(`- Parse Speed: ${(totalLinesProcessed / duration).toFixed(2)} lines/ms (${(totalLinesProcessed / duration * 1000).toFixed(0)} lines/sec)`);
    console.log(`- Latency: ${(duration / totalLinesProcessed * 1000).toFixed(3)} microseconds per line`);
}

runImportAnalysisBenchmark();
