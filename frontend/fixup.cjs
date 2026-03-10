const fs = require('fs');
let code = fs.readFileSync('e:/Teat AI Agent/ITsys/frontend/full_transform.cjs', 'utf8');
code = code.replace(/className=\\{printx-tab.*?\}/, "className={\elative px-4 py-4 text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap \\\\}");
fs.writeFileSync('e:/Teat AI Agent/ITsys/frontend/full_transform.cjs', code);
