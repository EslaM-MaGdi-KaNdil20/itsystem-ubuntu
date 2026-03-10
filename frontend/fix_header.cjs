const fs = require('fs');
const file = 'e:/Teat AI Agent/ITsys/frontend/src/components/ITManagement/PrintManagement.jsx';
let code = fs.readFileSync(file, 'utf8');

code = code.replace(
  /<div className="printx-head-actions printx-head-actions--page">([\s\S]*?)<\/div>/m,
  function(match, inner) {
    let rep = inner;
    rep = rep.replace(/className="printx-btn-soft"/g, 'className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-50 transition-colors shadow-sm"');
    rep = rep.replace(/className="printx-btn"/g, 'className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl font-bold text-sm hover:opacity-90 hover:shadow-lg hover:shadow-teal-500/25 transition-all border border-teal-400/20"');
    return \<div className="flex flex-wrap items-center gap-2.5">\ + rep + \</div>\;
  }
);
fs.writeFileSync(file, code);
