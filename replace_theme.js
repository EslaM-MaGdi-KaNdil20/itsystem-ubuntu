const fs = require('fs');
const path = 'e:\\Teat AI Agent\\ITsys\\frontend\\src\\components\\ITManagement\\PrintManagement.jsx';

let content = fs.readFileSync(path, 'utf8');

// Color mappings (Dark -> Light)
const replacements = [
  // Backgrounds & Surfaces
  [/bg-\[\#0f0f11\]/g, "bg-slate-50"],
  [/bg-\[\#151518\]\/\[0\.06\]/g, "bg-white/60"],
  [/bg-\[\#151518\]\/5\/50/g, "bg-slate-100/50"],
  [/bg-\[\#151518\]\/5/g, "bg-slate-100"],
  [/bg-\[\#151518\]\/10/g, "bg-slate-200/50"],
  [/bg-\[\#151518\]\/80/g, "bg-white/80"],
  [/bg-\[\#151518\]/g, "bg-white/90 backdrop-blur-md"],
  [/bg-\[\#1e1e24\]/g, "bg-slate-100/80"],
  [/bg-\[\#222\]\/80/g, "bg-slate-200/80"],
  [/bg-\[\#222\]/g, "bg-slate-100"],
  [/bg-\[\#1a1a1f\]\/50/g, "bg-slate-50/50"],
  [/bg-\[\#1a1a1f\]/g, "bg-slate-50"],
  [/bg-\[\#2a2a2a\]\/50/g, "bg-slate-300/50"],
  [/bg-\[\#2a2a2a\]/g, "bg-slate-200"],
  [/bg-\[\#333\]\/50/g, "bg-slate-300/50"],
  [/bg-\[\#333\]\/80/g, "bg-slate-200/80"],
  [/bg-\[\#333\]/g, "bg-slate-200"],
  [/bg-\[\#0f0527\]/g, "bg-slate-50"],
  [/bg-\[\#1a0e3a\]/g, "bg-white"],
  [/bg-\[\#0d0424\]/g, "bg-slate-100"],
  
  // Borders
  [/border-\[\#222\]/g, "border-slate-200/60"],
  [/border-\[\#333\]\/80/g, "border-slate-200/80"],
  [/border-\[\#333\]\/50/g, "border-slate-200/50"],
  [/border-\[\#333\]/g, "border-slate-200/60"],
  [/border-\[\#2a2a2a\]\/50/g, "border-slate-200/50"],
  [/border-\[\#2a2a2a\]/g, "border-slate-200/60"],
  [/border-white\/10/g, "border-slate-200/60"],

  // Text colors
  [/text-gray-300/g, "text-slate-800"],
  [/text-gray-200/g, "text-slate-900"],
  [/text-gray-100/g, "text-slate-900"],
  [/text-\[\#a1a1aa\]/g, "text-slate-500"],
  [/text-white/g, "text-white"], // Keep explicitly text-white where used inside badges
  
  // Shadows
  [/shadow-\[0_4px_20px_rgba\(0,0,0,0\.5\)\]/g, "shadow-sm border-b border-slate-200/60"],
  [/shadow-\[0_2px_10px_rgba\(0,0,0,0\.5\)\]/g, "shadow-sm"],
  [/shadow-\[0_10px_40px_rgba\(0,0,0,0\.1\)\]/g, "shadow-lg shadow-slate-200/50"],
  
  // Recharts specific stuff
  [/stroke="#333"/g, 'stroke="#e2e8f0"'],
  [/fill: "#9ca3af"/g, 'fill: "#64748b"'],
  [/fill: "#6b7280"/g, 'fill: "#94a3b8"'],
  
  // Dark text on white bg that were originally light text
  [/bg-gradient-to-b from-slate-50 via-white to-slate-100/g, "bg-gradient-to-br from-slate-50 to-slate-100 border-r border-slate-200/60"],
  [/text-slate-400 font-medium/g, "text-slate-500 font-medium"],
  [/text-slate-400 hover:text-white/g, "text-slate-600 hover:text-slate-900 hover:bg-slate-100"],
];

replacements.forEach(([regex, replacement]) => {
  content = content.replace(regex, replacement);
});

// Update sidebar specifically to light theme gradient
content = content.replace(/bg-gradient-to-b from-\[\#0f0527\] via-\[\#1a0e3a\] to-\[\#0d0424\]/g, "bg-gradient-to-br from-slate-50 to-white");
// Sidebar links inactive text
content = content.replace(/text-slate-400 hover:text-white hover:bg-\[\#151518\]\/\[0\.06\]/g, "text-slate-600 hover:text-indigo-700 hover:bg-indigo-50");
// Sidebar active text
content = content.replace(/bg-gradient-to-r from-violet-500\/25 to-purple-500\/15 text-white/g, "bg-indigo-50 text-indigo-700 border border-indigo-100");

// Update top header background
content = content.replace(/bg-\[\#0f0f11\]\/90 backdrop-blur-2xl/g, "bg-white/90 backdrop-blur-md");

// Update some panel cards
content = content.replace(/className="-\[\#151518\]\/80"/g, "className=\"bg-white/90 backdrop-blur-md shadow-sm border border-slate-200/60 rounded-2xl p-5\"");

fs.writeFileSync(path, content, 'utf8');
console.log('Replacements applied.');
