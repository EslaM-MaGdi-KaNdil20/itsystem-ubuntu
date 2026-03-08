const fs = require('fs');
const file = 'e:/Teat AI Agent/ITsys/frontend/src/components/ITManagement/PrintManagement.jsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/bg-gradient-to-br from-slate-50 via-blue-50\/30 to-indigo-50\/20/g, 'bg-[#0f0f11] text-gray-300');
content = content.replace(/bg-gradient-to-b from-\\[#0f0527\\] via-\\[#1a0e3a\\] to-\\[#0d0424\\]/g, 'bg-[#151518]/80 backdrop-blur-xl border-r border-[#222]');

content = content.replace(/bg-white\/90 backdrop-blur-2xl border-b border-gray-200\/40/g, 'bg-[#0f0f11]/90 backdrop-blur-2xl border-b border-[#222]');
content = content.replace(/text-gray-900/g, 'text-gray-100');
content = content.replace(/shadow-sm shadow-gray-100\/50/g, 'shadow-[0_4px_20px_rgba(0,0,0,0.5)]');
content = content.replace(/bg-gradient-to-br from-violet-100 to-purple-50/g, 'bg-gradient-to-br from-violet-500/20 to-purple-500/10 text-white');
content = content.replace(/border-gray-200\/60/g, 'border-[#222]');
content = content.replace(/bg-white border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50/g, 'bg-[#1a1a1f] border border-[#333] text-sm font-bold text-gray-300 hover:bg-[#25252b]');
content = content.replace(/border-gray-200/g, 'border-[#333]');
content = content.replace(/border-gray-100/g, 'border-[#2a2a2a]');

content = content.replace(/bg-white\/80 backdrop-blur-sm border border-white\/60/g, 'bg-[#151518]/80 backdrop-blur-xl border border-[#2a2a2a]');
content = content.replace(/shadow-lg shadow-gray-100\/50/g, 'shadow-[0_0_15px_rgba(0,0,0,0.6)]');
content = content.replace(/shadow-xl transition-shadow duration-300/g, 'shadow-[0_0_25px_rgba(0,0,0,0.8)] transition-shadow duration-300 hover:border-violet-500/30');

content = content.replace(/text-gray-700/g, 'text-gray-200');
content = content.replace(/text-gray-800/g, 'text-gray-100');
content = content.replace(/text-gray-600/g, 'text-gray-300');

content = content.replace(/bg-white border border-gray-200\/80/g, 'bg-[#151518] border border-[#2a2a2a]');
content = content.replace(/bg-gray-50\/80/g, 'bg-[#1e1e24]');
content = content.replace(/divide-y divide-gray-100/g, 'divide-y divide-[#2a2a2a]');
content = content.replace(/hover:bg-violet-50\/50/g, 'hover:bg-[#1e1e24]');
content = content.replace(/text-gray-500/g, 'text-gray-400');
content = content.replace(/bg-white border border-gray-200/g, 'bg-[#151518] border border-[#333] text-gray-200');

content = content.replace(/fill: "#94a3b8"/g, 'fill: "#6b7280"');
content = content.replace(/fill: "#64748b"/g, 'fill: "#9ca3af"');

content = content.replace(/bg-white border border-gray-200 rounded-xl/g, 'bg-[#151518] border border-[#333] rounded-xl text-gray-200');
content = content.replace(/focus:ring-violet-400/g, 'focus:ring-violet-500/50 focus:border-violet-500/50');
content = content.replace(/shadow-xl shadow-violet-200\/50/g, 'shadow-[0_0_20px_rgba(139,92,246,0.3)] border border-violet-500/30');
content = content.replace(/shadow-xl shadow-emerald-200\/50/g, 'shadow-[0_0_20px_rgba(16,185,129,0.3)] border border-emerald-500/30');
content = content.replace(/shadow-xl shadow-blue-200\/50/g, 'shadow-[0_0_20px_rgba(59,130,246,0.3)] border border-blue-500/30');
content = content.replace(/shadow-xl shadow-amber-200\/50/g, 'shadow-[0_0_20px_rgba(245,158,11,0.3)] border border-amber-500/30');
content = content.replace(/shadow-xl shadow-red-200\/50/g, 'shadow-[0_0_20px_rgba(239,68,68,0.3)] border border-red-500/30');

content = content.replace(/bg-white rounded-2xl/g, 'bg-[#151518] rounded-2xl border border-[#333] shadow-[0_0_40px_rgba(0,0,0,0.8)]');
content = content.replace(/bg-gray-50 rounded-xl/g, 'bg-[#1a1a1f] rounded-xl border border-[#2a2a2a]');

content = content.replace(/bg-gradient-to-br from-gray-50 to-white/g, 'bg-[#151518]');
content = content.replace(/bg-gray-100/g, 'bg-[#222]');

content = content.replace(/bg-gradient-to-r from-gray-50 to-gray-50\/50/g, 'bg-gradient-to-r from-[#1a1a1f] to-[#1a1a1f]/50');
content = content.replace(/bg-gradient-to-r from-violet-50\/50 to-purple-50\/30/g, 'bg-gradient-to-r from-violet-900/20 to-purple-900/10');
content = content.replace(/border border-gray-100\/50/g, 'border border-[#2a2a2a]');
content = content.replace(/border border-violet-100\/50/g, 'border border-violet-500/20');
content = content.replace(/bg-cyan-50\/50/g, 'bg-cyan-900/20');
content = content.replace(/text-cyan-600/g, 'text-cyan-400');
content = content.replace(/hover:bg-gray-50/g, 'hover:bg-white/5');

content = content.replace(/bg-emerald-50 border border-emerald-200 text-emerald-700/g, 'bg-emerald-900/30 border border-emerald-500/30 text-emerald-400');
content = content.replace(/bg-orange-50 border border-orange-200 text-orange-700/g, 'bg-orange-900/30 border border-orange-500/30 text-orange-400');
content = content.replace(/bg-red-50 border border-red-200 text-red-700/g, 'bg-red-900/30 border border-red-500/30 text-red-400');
content = content.replace(/bg-blue-50 border border-blue-200 text-blue-700/g, 'bg-blue-900/30 border border-blue-500/30 text-blue-400');
content = content.replace(/bg-violet-50 border border-violet-200 text-violet-700/g, 'bg-violet-900/30 border border-violet-500/30 text-violet-400');

content = content.replace(/bg-violet-50/g, 'bg-violet-900/30');
content = content.replace(/bg-blue-50/g, 'bg-blue-900/30');
content = content.replace(/bg-red-50/g, 'bg-red-900/30');
content = content.replace(/bg-emerald-50/g, 'bg-emerald-900/30');
content = content.replace(/bg-orange-50/g, 'bg-orange-900/30');
content = content.replace(/bg-white/g, 'bg-[#151518]');

content = content.replace(/className=\"([^\"]*)bg-\[#151518\]\/80([^\"]*)\"/g, 'className="\-[#151518]/80\"');
content = content.replace(/className=\"([^\"]*)bg-\[#151518\]\/90([^\"]*)\"/g, 'className="\-[#151518]/90\"');

content = content.replace(/text-gray-400/g, 'text-[#a1a1aa]');
content = content.replace(/bg-\[#151518\]\/50/g, 'bg-[#151518]/50');
content = content.replace(/stroke=\"#f1f5f9\"/g, 'stroke=\"#333\"');
content = content.replace(/bg-gray-50/g, 'bg-[#1a1a1f]');
content = content.replace(/shadow-sm/g, 'shadow-[0_2px_10px_rgba(0,0,0,0.5)]');

fs.writeFileSync(file, content, 'utf8');
console.log("Transform completed");
