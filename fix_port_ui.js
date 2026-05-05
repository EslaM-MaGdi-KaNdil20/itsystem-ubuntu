const fs = require('fs');

const path = 'frontend/src/components/ITManagement/SwitchManagement.jsx';
let content = fs.readFileSync(path, 'utf8');

const regex = /{ethPorts\.map\([\s\S]*?className=\{`h-16 rounded-xl\s*border-\[2\.5px\][^\}]*\}[\s\S]*?<\/div>\s*\);\s*}\)}/m;

const newCode = `{ethPorts.map(p => {
                                    const label = p.if_name?.replace(/GigabitEthernet|FastEthernet|TenGigabitEthernet|Ethernet/, '').replace('Eth', '').replace(/^1\\//, '') || p.if_index;
                                    const isUp = p.if_oper_status === 'up' && p.if_admin_status === 'up';
                                    const isHovered = hoveredPort?.id === p.id;
                                    const isActive = isUp && (Number(p.in_octets) > 0 || Number(p.out_octets) > 0);
                                    
                                    return (
                                      <div 
                                        key={p.id} 
                                        onMouseEnter={() => setHoveredPort({...p, sys_descr: selectedSW.sys_descr})}
                                        onMouseLeave={() => setHoveredPort(null)}
                                        className={\`group relative flex flex-col items-center justify-center cursor-pointer transition-all duration-200 p-2 rounded-2xl
                                          \${isHovered ? 'bg-white/5 dark:bg-white/5 scale-105 shadow-2xl z-20' : 'hover:bg-white/5'}\`}
                                      >
                                        {/* Port Label */}
                                        <span className={\`text-[10px] font-mono font-extrabold mb-2 tracking-wider transition-colors \${isUp ? 'text-emerald-400' : 'text-slate-500'} \${isHovered ? 'scale-110' : ''}\`}>
                                          {label}
                                        </span>
                                        
                                        {/* Hardware RJ45 Socket */}
                                        <div className={\`relative w-12 h-[3.25rem] rounded-md border-y-[3px] border-x-[2px] overflow-hidden shadow-[inset_0_5px_15px_rgba(0,0,0,0.5)] flex flex-col items-center pt-2
                                            \${isUp 
                                              ? 'bg-gradient-to-b from-slate-900 to-[#02050A] border-t-slate-600 border-b-slate-700 border-x-slate-700/50' 
                                              : (p.if_admin_status === 'down' ? 'bg-[#0F172A] border-t-slate-800 border-b-slate-900 border-x-slate-900/50 opacity-40' : 'bg-gradient-to-b from-slate-800 to-slate-900 border-t-slate-600 border-b-slate-700 border-x-slate-700/50')}
                                            \${isHovered ? 'ring-[3px] ring-indigo-500/40 border-indigo-500/50' : ''}
                                            transition-all\`}>
                                          
                                          {/* RJ45 Top Notch */}
                                          <div className={\`absolute top-0 w-6 h-2 rounded-b-md \${isUp ? 'bg-black/60 shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]' : 'bg-black/80'}\`} />

                                          {/* Copper Pins */}
                                          <div className="flex gap-[1.5px] mt-1 z-10">
                                            {[...Array(8)].map((_,i) => (
                                              <div key={i} className={\`w-[1px] h-3.5 rounded-full \${isUp ? 'bg-gradient-to-b from-amber-200 to-amber-500 shadow-[0_0_5px_theme(colors.amber.500/30)]' : 'bg-slate-700/80'}\`} />
                                            ))}
                                          </div>

                                          {/* Status LEDs on the module base */}
                                          <div className="absolute bottom-1.5 w-full flex justify-between px-1.5 z-10">
                                            {/* Link LED (Left) */}
                                            <div className={\`w-2 h-1.5 rounded-[1px] \${isUp ? 'bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse duration-700' : 'bg-slate-800'}\`} />
                                            {/* Activity LED (Right) */}
                                            <div className={\`w-2 h-1.5 rounded-[1px] \${isActive ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24] animate-[pulse_0.2s_ease-in-out_infinite]' : 'bg-slate-800'}\`} />
                                          </div>

                                          {/* Subtle metallic reflection */}
                                          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
                                        </div>
                                      </div>
                                    );
                                  })}`;

content = content.replace(regex, newCode);
fs.writeFileSync(path, content, 'utf8');
console.log("Updated");
