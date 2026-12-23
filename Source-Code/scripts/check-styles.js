const fs = require('fs');
const path = require('path');
const parser = require('@babel/parser');

const root = path.join(__dirname, '..', 'src');
const forbidden = new Set(['colors', 'spacing', 'borderRadius', 'fontSizes', 'shadows']);
let errors = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (full.endsWith('.js')) check(full);
  }
}

function check(file) {
  const ast = parser.parse(fs.readFileSync(file, 'utf8'), { sourceType: 'unambiguous', plugins: ['jsx'] });
  for (const node of ast.program.body) {
    if (node.type !== 'VariableDeclaration') continue;
    for (const decl of node.declarations) {
      const init = decl.init;
      if (!init || init.type !== 'CallExpression' || init.callee.name !== 'StyleSheet') continue;
      const obj = init.arguments[0];
      if (!obj || obj.type !== 'ObjectExpression') continue;
      for (const id of collectIdentifiers(obj)) {
        if (forbidden.has(id)) {
          console.log('STYLE SCOPE ' + path.relative(root, file) + ': ' + id + ' used inside StyleSheet.create');
          errors += 1;
        }
      }
    }
  }
}

function collectIdentifiers(node) {
  const out = [];
  function visit(n) {
    if (!n || typeof n !== 'object') return;
    if (n.type === 'Identifier') out.push(n.name);
    for (const key of Object.keys(n)) {
      if (key === 'loc' || key === 'start' || key === 'end') continue;
      const val = n[key];
      if (Array.isArray(val)) val.forEach(visit);
      else if (val && typeof val === 'object') visit(val);
    }
  }
  visit(node);
  return new Set(out);
}

walk(root);
console.log('StyleSheet scope check: ' + errors + ' issue(s).');
process.exit(errors ? 1 : 0);
