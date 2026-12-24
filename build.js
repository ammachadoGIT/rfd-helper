#!/usr/bin/env node
// Reads .env and injects THRESHOLD / RETAILERS / WORDS into DEFAULT_CONFIG,
// writing a configured userscript to dist/auto-hide-threads.user.js.
'use strict';

const fs = require('fs');
const path = require('path');

const root = __dirname;
const envPath = path.join(root, '.env');
const srcPath = path.join(root, 'auto-hide-threads.js');
const outPath = path.join(root, 'dist', 'auto-hide-threads.user.js');

function parseEnv(text) {
    const env = {};
    for (const line of text.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq === -1) continue;
        const key = trimmed.slice(0, eq).trim();
        let value = trimmed.slice(eq + 1).trim();
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
        }
        env[key] = value;
    }
    return env;
}

function splitList(value) {
    if (!value) return [];
    return value
        .split(/[\r\n,]+/)
        .map(s => s.trim())
        .filter(Boolean);
}

if (!fs.existsSync(envPath)) {
    console.error('build.js: .env not found. Create one with THRESHOLD, RETAILERS, WORDS.');
    process.exit(1);
}

const env = parseEnv(fs.readFileSync(envPath, 'utf8'));

let threshold = null;
if (env.THRESHOLD !== undefined && env.THRESHOLD !== '') {
    const n = Number(env.THRESHOLD);
    if (!Number.isInteger(n)) {
        console.error(`build.js: THRESHOLD must be an integer or empty, got "${env.THRESHOLD}"`);
        process.exit(1);
    }
    threshold = n;
}

const config = {
    threshold,
    retailers: splitList(env.RETAILERS || ''),
    words: splitList(env.WORDS || '')
};

const source = fs.readFileSync(srcPath, 'utf8');
const re = /const DEFAULT_CONFIG = \{[\s\S]*?\n    \};/;
if (!re.test(source)) {
    console.error('build.js: could not find DEFAULT_CONFIG block in auto-hide-threads.js');
    process.exit(1);
}

const literal = 'const DEFAULT_CONFIG = ' + JSON.stringify(config, null, 4)
    .replace(/\n/g, '\n    ') + ';';
const output = source.replace(re, literal);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, output);
console.log(`Wrote ${path.relative(root, outPath)} with ${config.words.length} keyword(s), ${config.retailers.length} retailer(s), threshold ${threshold ?? '(none)'}`);
