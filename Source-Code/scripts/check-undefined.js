const fs = require('fs');
const path = require('path');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

const root = path.join(__dirname, '..', 'src');
const allowed = new Set([
  'console', 'Math', 'Number', 'String', 'Boolean', 'Array', 'Object', 'JSON', 'Date',
  'Promise', 'setTimeout', 'clearTimeout', 'process', 'require', 'module', 'exports',
  'undefined', 'NaN', 'Infinity', 'isNaN', 'parseInt', 'parseFloat', 'Error', 'RegExp',
  'Map', 'Set', 'Symbol', 'global', 'window', 'document', 'fetch',
]);
let issues = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (full.endsWith('.js')) check(full);
  }
}

function check(file) {
  const ast = parser.parse(fs.readFileSync(file, 'utf8'), { sourceType: 'unambiguous', plugins: ['jsx'] });
  traverse(ast, {
    Program(p) {
      const globals = Object.keys(p.scope.globals).filter((name) => !allowed.has(name));
      for (const name of globals) {
        console.log('UNDECLARED ' + path.relative(root, file) + ': ' + name);
        issues += 1;
      }
    },
  });
}

walk(root);
console.log('Undefined identifier check: ' + issues + ' issue(s).');
process.exit(issues ? 1 : 0);
