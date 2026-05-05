import re

with open('frontend/src/components/ITManagement/SwitchManagement.jsx', 'r') as f:
    content = f.read()

# Replace HardDrive icon with Hash since HardDrive might not be imported correctly if it wasn't.
# Wait, I imported `HardDrive` in the first update but we can use something else or keep it.
# Also fix the import just in case.

import_str = """import { 
  Network, Activity, AlertTriangle, CheckCircle2, XCircle, 
  Server, Search, Plus, RefreshCw, ShieldAlert,
  Edit2, Trash2, X, Info, Power, Zap, ArrowUpRight, ArrowDownRight, Clock,
  Layers, HardDrive, Cpu, Radio, Terminal, Target
} from 'lucide-react';"""

content = re.sub(r"import \{[^}]+\}\s*from\s*'lucide-react';", import_str, content)

start_marker = r"\{\/\*\s*════════════════════════════════════════════════════════════════════\s*PORT VISUALIZATION MODAL.*?\*\/\}"
end_marker = r"\{\/\*\s*════════════════════════════════════════════════════════════════════\s*ALERTS MODAL.*?\*\/\}"

new_modal = """{/* ════════════════════════════════════════════════════════════════════
          PORT VISUALIZATION MODAL (WORLD-CLASS CHASSIS DESIGN)
      ════════════════════════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {selectedSW && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 lg:p-8 bg-slate-900/80 backdrop-blur-lg">
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className={`w-full max-w-[1400px] h-[90vh] flex flex-col rounded-[2rem] bg-white dark:bg-[#060B14] shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800`}>

              {/* Enhanced Header With Smart Inspector */}
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between p-6 lg:px-8 lg:py-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0A101D] gap-6 shrink-0 relative z-20">
                
                {/* Switch Info */}
                <div className="flex items-center gap-4">
                  <div className="p-3.5 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.1)]">
                    <Server className="w-7 h-7 text-indigo-500" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-800 dark:text-white flex items-center gap-3 tracking-tight">
                      {selectedSW.name}
                    </h2>
                    <p className="text-sm font-medium text-slate-500 font-mono mt-1 flex items-center gap-2">
                      <Target className="w-4 h-4 text-slate-400" /> {selectedSW.ip_address}
                      {selectedSW.location && <><span className="mx-1 text-slate-300 dark:text-slate-700">|</span> {selectedSW.location}</>}
                    </p>
                  </div>
                </div>

                {/* Dynamic Smart Inspector Panel */}
                <div className="flex-1 w-full flex items-center justify-center lg:justify-end min-h-[72px]">
                   <AnimatePresence mode="wait">
                     {hoveredPort ? (
                       <motion.div 
                          key="inspector"
                          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                          className="bg-slate-900 border border-indigo-500/50 dark:border-indigo-500/30 rounded-2xl p-4 shadow-[0_0_30px_rgba(99,102,241,0.2)] flex items-center gap-5 w-full max-w-[450px]">
                          <div className={`p-2.5 rounded-xl ${hoveredPort.if_oper_status === 'up' && hoveredPort.if_admin_status === 'up' ? 'bg-emerald-500/20 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 'bg-rose-500/20 text-rose-400'}`}>
                             {hoveredPort.if_oper_status === 'up' ? <Activity className="w-6 h-6 animate-pulse" /> : <Power className="w-6 h-6" />}
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-center mb-1.5">
                              <span className="font-mono text-white font-bold text-lg leading-none">{hoveredPort.if_name}</span>
                              <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-md ${hoveredPort.if_oper_status === 'up' && hoveredPort.if_admin_status === 'up' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                                 {hoveredPort.if_admin_status === 'down' ? 'ADMIN DOWN' : hoveredPort.if_oper_status}
                              </span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-xs text-slate-400 font-mono mt-2">
                               <span title="RX Rate" className="flex items-center gap-1 font-bold"><ArrowDownRight className="w-3.5 h-3.5 text-emerald-400"/> {fmtTraffic(hoveredPort?.in_octets)}</span>
                               <span title="TX Rate" className="flex items-center gap-1 font-bold"><ArrowUpRight className="w-3.5 h-3.5 text-indigo-400"/> {fmtTraffic(hoveredPort?.out_octets)}</span>
                               {hoveredPort.if_speed_mbps > 0 && <span className="text-right text-slate-300 font-bold">{hoveredPort.if_speed_mbps >= 1000 ? `${hoveredPort.if_speed_mbps/1000}G` : `${hoveredPort.if_speed_mbps}M`}</span>}
                            </div>
                          </div>
                       </motion.div>
                     ) : (
                       <motion.div 
                          key="placeholder"
                          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                          className="text-slate-400 dark:text-slate-500 text-sm font-semibold flex items-center gap-3 px-5 py-3 rounded-2xl bg-white/50 dark:bg-slate-800/30 border border-dashed border-slate-300 dark:border-slate-700">
                          <Search className="w-5 h-5 opacity-50" />
                          Hover over any port module to inspect real-time telemetry
                       </motion.div>
                     )}
                   </AnimatePresence>
                </div>

                <button onClick={() => { setSelectedSW(null); setHoveredPort(null); }} className="p-3 bg-slate-200/50 hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 dark:bg-slate-800 dark:hover:bg-rose-500/20 rounded-xl transition-all shrink-0 group">
                  <X className="w-6 h-6 group-hover:scale-110 transition-transform" />
                </button>
              </div>

              {/* View Layout split */}
              <div className="flex flex-1 overflow-hidden relative">
                 {/* Left Panel: Port Grid */}
                 <div className="flex-1 overflow-y-auto p-8 bg-slate-100 dark:bg-[#030712] relative lg:border-r border-slate-200 dark:border-slate-800 pattern-dots-md dark:pattern-slate-900/40">
                   {loadingPorts ? (
                    <div className="flex flex-col items-center justify-center h-full gap-5">
                      <div className="w-14 h-14 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin shadow-[0_0_20px_rgba(99,102,241,0.3)]" />
                      <p className="text-slate-500 font-bold tracking-widest uppercase text-sm animate-pulse">Initializing Telemetry...</p>
                    </div>
                  ) : (
                    <div className="space-y-10 max-w-5xl mx-auto pb-10">
                      
                      {/* Port stats row */}
                      {ports.length > 0 && (
                        <div className="flex gap-4">
                          {[
                            { label: 'Active Links', count: ports.filter(p => p.if_oper_status === 'up' && p.if_admin_status === 'up').length, dot: 'bg-emerald-500 glow-emerald' },
                            { label: 'Down / Idle', count: ports.filter(p => p.if_oper_status !== 'up' && p.if_admin_status === 'up').length, dot: 'bg-slate-600' },
                            { label: 'Admin Down', count: ports.filter(p => p.if_admin_status === 'down').length, dot: 'bg-rose-500' },
                            { label: 'LAG / Virtual', count: ports.filter(p => p.if_type === 161).length, dot: 'bg-indigo-500' },
                          ].map((s, i) => (
                            <div key={i} className="flex-1 flex items-center justify-center gap-3 bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl py-3 px-4 shadow-sm">
                              <span className={`w-3 h-3 rounded-full ${s.dot}`} />
                              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest"><strong className="text-slate-900 dark:text-white ml-1">{s.count}</strong> {s.label}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Ports Hardware Modules */}
                      {(() => {
                        const ethPorts = ports.filter(p => p.if_type === 6);
                        const lagPorts = ports.filter(p => p.if_type === 161);
                        return (
                          <>
                            {ethPorts.length > 0 && (
                              <div className="bg-slate-800 dark:bg-[#0B1221] border border-slate-700 dark:border-slate-800/80 rounded-3xl shadow-2xl p-8 relative">
                                {/* Hardware details */}
                                <div className="absolute top-4 left-5 flex gap-2"><div className="w-2.5 h-2.5 rounded-full bg-slate-700/50 shadow-inner"/><div className="w-2.5 h-2.5 rounded-full bg-slate-700/50 shadow-inner"/></div>
                                <div className="absolute top-4 right-5 flex gap-2"><div className="w-2.5 h-2.5 rounded-full bg-slate-700/50 shadow-inner"/><div className="w-2.5 h-2.5 rounded-full bg-slate-700/50 shadow-inner"/></div>
                                <div className="absolute bottom-4 left-5 flex gap-2"><div className="w-2.5 h-2.5 rounded-full bg-slate-700/50 shadow-inner"/><div className="w-2.5 h-2.5 rounded-full bg-slate-700/50 shadow-inner"/></div>
                                <div className="absolute bottom-4 right-5 flex gap-2"><div className="w-2.5 h-2.5 rounded-full bg-slate-700/50 shadow-inner"/><div className="w-2.5 h-2.5 rounded-full bg-slate-700/50 shadow-inner"/></div>
                                
                                <div className="mb-8 flex justify-center text-center px-4">
                                  <div className="text-slate-500 font-mono text-sm uppercase tracking-[0.2em] font-black italic flex items-center gap-3">
                                    <span className="w-12 h-px bg-slate-600 block"></span>
                                    {selectedSW.sys_descr?.split(',')[0].split(' ')[0] || 'CISCO'} ETHERNET SWITCH MODULE
                                    <span className="w-12 h-px bg-slate-600 block"></span>
                                  </div>
                                </div>
                                
                                {/* Sleek Simple Port Grid */}
                                <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(70px, 1fr))' }}>
                                  {ethPorts.map(p => {
                                    const label = p.if_name?.replace(/GigabitEthernet|FastEthernet|TenGigabitEthernet|Ethernet/, '').replace('Eth', '').replace(/^1\//, '') || p.if_index;
                                    const isUp = p.if_oper_status === 'up' && p.if_admin_status === 'up';
                                    const isHovered = hoveredPort?.id === p.id;
                                    
                                    return (
                                      <div 
                                        key={p.id} 
                                        onMouseEnter={() => setHoveredPort({...p, sys_descr: selectedSW.sys_descr})}
                                        onMouseLeave={() => setHoveredPort(null)}
                                        className={`h-16 rounded-xl border-[2.5px] flex flex-col items-center justify-between p-1.5 cursor-crosshair transition-all duration-200 ${getPortColor(p)} ${isHovered ? 'scale-110 shadow-xl z-20 ring-4 ring-indigo-500/30' : 'hover:scale-105'}`}>
                                        <div className="w-full flex justify-end px-1">
                                          <div className={`w-2 h-2 rounded-full ${isUp ? 'bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse' : 'bg-slate-700'}`} />
                                        </div>
                                        <div className="flex-1 w-full bg-[#03060C] rounded-lg mt-1 mb-1 flex items-center justify-center opacity-80 overflow-hidden shadow-inner">
                                            <div className="flex gap-px opacity-40">
                                              {[...Array(6)].map((_,i)=><div key={i} className={`w-[2px] h-3.5 ${isUp ? 'bg-emerald-500/50' : 'bg-white'}`}/>)}
                                            </div>
                                        </div>
                                        <span className={`text-[11px] font-mono font-black leading-none ${isUp ? 'text-emerald-300' : 'text-slate-400'}`}>{label}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {lagPorts.length > 0 && (
                              <div className="bg-slate-800 dark:bg-[#0B1221] border border-slate-700 dark:border-slate-800/80 rounded-3xl shadow-2xl p-8 relative mt-8">
                                <div className="mb-6 flex justify-center text-center px-4">
                                  <div className="text-indigo-400/70 font-mono text-sm uppercase tracking-[0.2em] font-black italic flex items-center gap-3">
                                    <span className="w-12 h-px bg-indigo-500/30 block"></span>
                                    PORT CHANNELS (LAG)
                                    <span className="w-12 h-px bg-indigo-500/30 block"></span>
                                  </div>
                                </div>
                                <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
                                  {lagPorts.map(p => (
                                    <div 
                                      key={p.id} 
                                      onMouseEnter={() => setHoveredPort(p)}
                                      onMouseLeave={() => setHoveredPort(null)}
                                      className={`h-14 px-4 rounded-xl flex items-center justify-center cursor-crosshair transition-all duration-200 border-[2.5px] ${p.if_oper_status === 'up' ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-300 shadow-[0_0_15px_rgba(99,102,241,0.15)]' : 'bg-slate-800/50 border-slate-700 text-slate-500'} ${hoveredPort?.id === p.id ? 'scale-105 shadow-xl ring-4 ring-indigo-500/30' : ''}`}>
                                      <span className="text-sm font-mono font-black tracking-wider">
                                        {p.if_name?.replace('Port-channel', 'Po').replace('port-channel','Po') || `Po${p.if_index}`}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  )}
                 </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ════════════════════════════════════════════════════════════════════
          ALERTS MODAL
      ════════════════════════════════════════════════════════════════════════ */}"""

content = re.sub(start_marker + r".*?" + end_marker, new_modal, content, flags=re.DOTALL)

with open('frontend/src/components/ITManagement/SwitchManagement.jsx', 'w') as f:
    f.write(content)

