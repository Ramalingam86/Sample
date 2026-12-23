const fs = require('fs');
const path = require('path');
const parser = require('@babel/parser');

const root = path.join(__dirname, '..');
let errors = 0;
let checked = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'assets' || entry.name === 'scripts') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.js')) checkFile(full);
  }
}

function checkFile(file) {
  checked += 1;
  const code = fs.readFileSync(file, 'utf8');
  let ast;
  try {
    ast = parser.parse(code, { sourceType: 'unambiguous', plugins: ['jsx'] });
  } catch (err) {
    console.log('SYNTAX ' + path.relative(root, file) + ': ' + err.message);
    errors += 1;
    return;
  }
  const imports = [];
  for (const node of ast.program.body) {
    if (node.type === 'ImportDeclaration') imports.push(node.source.value);
    if (node.type === 'ExportNamedDeclaration' && node.source) imports.push(node.source.value);
  }
  for (const spec of imports) {
    if (!spec.startsWith('.')) {
      try {
        require.resolve(spec, { paths: [path.dirname(file), root] });
      } catch (e) {
        console.log('MISSING PKG ' + path.relative(root, file) + ' -> ' + spec);
        errors += 1;
      }
      continue;
    }
    const base = path.resolve(path.dirname(file), spec);
    const candidates = [base, base + '.js', path.join(base, 'index.js')];
    if (!candidates.some((c) => fs.existsSync(c) && fs.statSync(c).isFile())) {
      console.log('MISSING FILE ' + path.relative(root, file) + ' -> ' + spec);
      errors += 1;
    }
  }
}

walk(root);
console.log('Checked ' + checked + ' JS files, ' + errors + ' error(s).');
process.exit(errors ? 1 : 0);
