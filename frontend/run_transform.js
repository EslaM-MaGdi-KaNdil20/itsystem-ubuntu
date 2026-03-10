const fs = require('fs');
const file = 'e:/Teat AI Agent/ITsys/frontend/src/components/ITManagement/PrintManagement.jsx';
let code = fs.readFileSync(file, 'utf8');

code = code.replace(/import "\.\/PrintManagement\.css";\n?/, "");
code = code.replace(/<div\n\s*className="printx-shell"([^>]*)>/g, '<div className="p-6 space-y-6 max-w-[1400px] mx-auto" >');

code = code.replace(/className="printx-head-actions printx-head-actions--page"/g, 'className="flex flex-wrap items-center gap-3"');
code = code.replace(/className="printx-head-actions"/g, 'className="flex flex-wrap items-center gap-3 mb-4"');

code = code.replace(/className="printx-btn-soft"/g, 'className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 shadow-sm transition-all"');
code = code.replace(/className="printx-btn"/g, 'className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl font-bold text-sm hover:opacity-90 hover:shadow-lg shadow-sm transition-all"');

code = code.replace(/className="printx-wrap"/g, 'className="space-y-6"');
code = code.replace(/className="printx-sections"/g, 'className="space-y-6"');
code = code.replace(/className="printx-row-2"/g, 'className="grid grid-cols-1 lg:grid-cols-2 gap-6"');
code = code.replace(/className="printx-row-3"/g, 'className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"');
code = code.replace(/className="printx-row-4"/g, 'className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"');

code = code.replace(/className="printx-panel"/g, 'className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm flex flex-col"');
code = code.replace(/className="printx-panel-head"/g, 'className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-slate-50 to-gray-50 flex items-center justify-between"');
code = code.replace(/className="printx-panel-title"/g, 'className="text-sm font-bold text-slate-800 flex items-center gap-2"');
code = code.replace(/className="printx-panel-sub"/g, 'className="text-xs text-slate-500 mt-1"');
code = code.replace(/className="printx-panel-body"/g, 'className="p-5 flex-1"');

code = code.replace(/className="printx-stat"/g, 'className="relative overflow-hidden bg-gradient-to-br from-teal-500 to-emerald-600 rounded-2xl p-6 text-white shadow-lg border border-white/10"');
code = code.replace(/className="printx-stat-icon"/g, 'className="w-12 h-12 shrink-0 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm shadow-inner text-2xl"');
code = code.replace(/className="printx-stat-info"/g, 'className="min-w-0"');
code = code.replace(/className="printx-stat-title"/g, 'className="text-sm font-semibold opacity-90 mt-1"');
code = code.replace(/className="printx-stat-val"/g, 'className="text-3xl font-extrabold tracking-tight"');
code = code.replace(/className="printx-stat-sub"/g, 'className="text-[11px] font-medium opacity-80 mt-1.5 bg-black/10 inline-block px-2.5 py-0.5 rounded-full"');

code = code.replace(/<div className="printx-tabs">\s*([\s\S]*?)<\/div>/m, function(m, p1) {
    p1 = p1.replace(/className=\{printx-tab \\\$\{activeTab === tab\.id \? "active" : ""\}\}/g, 'className={elative px-5 py-4 text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap }');
    p1 = p1.replace(/<motion\.div layoutId="printxTabIndicator" className="printx-tab-indicator" \/>/g, '');
    return '<div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6">\n<div className="flex border-b border-gray-100 bg-gray-50/50 overflow-x-auto">\n' + p1 + '\n</div></div>';
});

code = code.replace(/<div className="printx-stage-content">/g, '<div className="">');

code = code.replace(/className="printx-table-wrap"/g, 'className="overflow-x-auto pb-4"');
code = code.replace(/className="printx-table"/g, 'className="w-full text-sm text-left"');
code = code.replace(/<th/g, '<th className="text-start py-3 px-4 text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100"');
code = code.replace(/<td/g, '<td className="py-3 px-4 text-gray-800 border-b border-gray-50"');
code = code.replace(/<tr/g, '<tr className="hover:bg-gray-50/50 transition-colors"');
code = code.replace(/<thead/g, '<thead className="bg-gray-50/50"');

code = code.replace(/className="printx-modal-backdrop"/g, 'className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 overflow-y-auto"');
code = code.replace(/className="printx-modal"/g, 'className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden my-auto"');
code = code.replace(/className="printx-modal-head"/g, 'className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50"');
code = code.replace(/className="printx-modal-title"/g, 'className="text-lg font-bold text-gray-800"');
code = code.replace(/className="printx-modal-body"/g, 'className="p-6 max-h-[70vh] overflow-y-auto"');
code = code.replace(/className="printx-modal-foot"/g, 'className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3"');
code = code.replace(/className="printx-action-btn"/g, 'className="text-gray-400 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg p-2 transition-colors"');

code = code.replace(/className="printx-form-group"/g, 'className="space-y-1.5 mb-4"');
code = code.replace(/className="printx-label"/g, 'className="block text-xs font-bold text-gray-700"');
code = code.replace(/className="printx-input"/g, 'className="w-full sm:text-sm bg-white border border-gray-300 text-gray-900 rounded-xl focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 px-3 py-2.5 transition-all shadow-sm"');
code = code.replace(/className="printx-select"/g, 'className="w-full sm:text-sm bg-white border border-gray-300 text-gray-900 rounded-xl focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 px-3 py-2.5 transition-all shadow-sm"');

code = code.replace(/className="printx-chip\s+([\w-]+)"/g, 'className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700 border border-gray-200"');
code = code.replace(/className="printx-chip"/g, 'className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700 border border-gray-200"');

code = code.replace(/printx-[a-zA-Z0-9-]+/g, '');

fs.writeFileSync(file, code);
