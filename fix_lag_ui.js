const fs = require('fs');
const path = 'frontend/src/components/ITManagement/SwitchManagement.jsx';
let content = fs.readFileSync(path, 'utf8');

// For lagPorts
const lagRegex = /{lagPorts\.map\([\s\S]*?bg-indigo-500\/10[^}]*\}[\s\S]*?<\/div>\s*\);\s*}\)}/m;

const newLagCode = `{lagPorts.map(p => (
                                    <div 
                                      key={p.id} 
                                      onMouseEnter={() => setHoveredPort(p)}
                                      onMouseLeave={() => setHoveredPort(null)}
                                      className={\`group relative flex flex-col items-center justify-center cursor-pointer transition-all duration-200 p-2 rounded-2xl
                                        \${hoveredPort?.id === p.id ? 'bg-indigo-500/10 scale-105 shadow-2xl z-20' : 'hover:bg-indigo-500/5'}\`}
                                    >
                                      {/* Virtual Port Label */}
                                      <span className={\`text-[10px] font-mono font-extrabold mb-2 tracking-wider transition-colors \${p.if_oper_status === 'up' ? 'text-indigo-400' : 'text-slate-500'} \${hoveredPort?.id === p.id ? 'scale-110' : ''}\`}>
                                        LAG / LACP
                                      </span>
                                      
                                      {/* Virtual Interface Look */}
                                      <div className={\`relative w-20 h-10 rounded-lg border-y-[3px] border-x-[2px] overflow-hidden flex flex-col items-center justify-center
                                          \${p.if_oper_status === 'up' 
                                            ? 'bg-gradient-to-b from-indigo-900/50 to-[#02050A] border-t-indigo-600/50 border-b-indigo-700/50 border-x-indigo-700/30' 
                                            : 'bg-gradient-to-b from-slate-800 to-slate-900 border-t-slate-600 border-b-slate-700 border-x-slate-700/50 opacity-60'}
                                          \${hoveredPort?.id === p.id ? 'ring-[3px] ring-indigo-500/40 border-indigo-500/50 shadow-[0_0_15px_rgba(99,102,241,0.2)]' : 'shadow-[inset_0_5px_15px_rgba(0,0,0,0.5)]'}
                                          transition-all\`}>
                                        
                                        <span className="text-sm font-mono font-black tracking-wider text-slate-200">
                                          {p.if_name?.replace('Port-channel', 'Po').replace('port-channel','Po') || \`Po\${p.if_index}\`}
                                        </span>

                                        {/* Status Line */}
                                        <div className={\`absolute bottom-0 w-full h-[3px] \${p.if_oper_status === 'up' ? 'bg-indigo-500 shadow-[0_-2px_10px_rgba(99,102,241,0.8)] animate-pulse' : 'bg-slate-700'}\`} />
                                      </div>
                                    </div>
                                  ))}`;

content = content.replace(lagRegex, newLagCode);
fs.writeFileSync(path, content, 'utf8');
console.log("Updated LAGs");
