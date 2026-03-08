const fs = require('fs');
const content = fs.readFileSync('e:\\Teat AI Agent\\ITsys\\frontend\\src\\components\\ITManagement\\PrintManagement.jsx', 'utf8');

const regexes = [
  /text-slate-[234]00/g,
  /text-gray-[234]00/g,
  /bg-slate-900/g,
  /bg-gray-900/g,
  /text-white/g,
  /shadow-violet/g,
  /shadow-amber/g,
];

regexes.forEach(r => {
  const matches = content.match(r);
  if (matches) {
    console.log(r, matches.length);
  } else {
    console.log(r, '0');
  }
});
