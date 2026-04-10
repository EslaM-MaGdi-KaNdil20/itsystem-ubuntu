import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLang } from '../../contexts/LanguageContext';
import {
  PieChart, Pie, Cell, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  Network, Activity, AlertTriangle, CheckCircle2, XCircle,
  Server, Search, Plus, RefreshCw, ShieldAlert,
  Edit2, Trash2, X, Info, Power, Zap, ArrowUpRight, ArrowDownRight, Clock,
  Layers, Radio, Terminal, Target, BarChart3, Database, ChevronDown, Loader2,
  GitBranch, ArrowRight, Bell, Send, Save, ToggleLeft, ToggleRight, Mail,
  Cpu, Thermometer, Fan, BatteryCharging, GitMerge, Shield, Users,
} from 'lucide-react';

const API = `${window.location.protocol}//${window.location.hostname}:3000/api`;
const fetchJson = (p, o = {}) => fetch(`${API}${p}`, { credentials: 'include', ...o });

/* ═══ Helpers ════════════════════════════════════════════════════════════════ */
const fmtUptime = s => { if (!s) return '—'; const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60); return d>0?`${d}d ${h}h`:h>0?`${h}h ${m}m`:`${m}m`; };
const fmtTraffic = b => { const n=Number(b); if(!n)return '0 B'; if(n>1e12)return (n/1e12).toFixed(1)+' TB'; if(n>1e9)return (n/1e9).toFixed(1)+' GB'; if(n>1e6)return (n/1e6).toFixed(1)+' MB'; return (n/1e3).toFixed(1)+' KB'; };
const timeAgo = (ts,t) => { if(!ts)return t('switches.never')||'Never'; const d=Math.floor((Date.now()-new Date(ts))/1000); if(d<60)return t('switches.just_now')||'Just now'; if(d<3600)return `${Math.floor(d/60)}${t('switches.min_ago')||'m'}`; return `${Math.floor(d/3600)}${t('switches.hr_ago')||'h'}`; };
const getStatusColor = s => s==='online'?'bg-emerald-500/10 text-emerald-400 border-emerald-500/20':s==='offline'?'bg-rose-500/10 text-rose-400 border-rose-500/20':'bg-slate-500/10 text-slate-400 border-slate-500/20';

/* ═══ Constants ══════════════════════════════════════════════════════════════ */
const GLASS = 'rounded-2xl bg-white/50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/80 backdrop-blur-xl shadow-sm';
const BG = 'bg-slate-50 dark:bg-[#030712] min-h-screen text-slate-900 dark:text-slate-100 font-sans';
const CC = ['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#3b82f6','#ec4899','#14b8a6'];
const TABS = [
  { id:'dashboard',      icon: BarChart3,   en:'Dashboard',       ar:'لوحة المراقبة' },
  { id:'infrastructure', icon: Server,      en:'Infrastructure',  ar:'البنية التحتية' },
  { id:'alerts',         icon: ShieldAlert, en:'Alerts',          ar:'التنبيهات' },
  { id:'mac',            icon: Database,    en:'MAC Table',       ar:'جدول MAC' },
  { id:'topology',       icon: GitBranch,   en:'Topology',        ar:'خريطة الشبكة' },
  { id:'vlans',          icon: Layers,      en:'VLANs',           ar:'VLANs' },
  { id:'health',         icon: Cpu,         en:'Health & PoE',    ar:'الصحة والطاقة' },
  { id:'stp',            icon: GitMerge,    en:'STP',             ar:'STP' },
  { id:'portutil',       icon: Activity,    en:'Port Report',     ar:'تقرير البورتات' },
  { id:'avail',          icon: Clock,       en:'Availability',    ar:'التوافر' },
  { id:'portsec',        icon: Shield,      en:'Port Security',   ar:'أمان البورتات' },
];

const ChartTip = ({active,payload,label}) => {
  if(!active||!payload?.length) return null;
  return (<div className="bg-[#0f172a] border border-slate-700/50 rounded-xl px-3 py-2 shadow-xl text-xs">
    <p className="text-slate-400 font-medium mb-1">{label}</p>
    {payload.map((p,i)=>(<p key={i} className="font-bold" style={{color:p.color}}>{p.name}: {typeof p.value==='number'&&p.value>1e6?fmtTraffic(p.value):p.value?.toLocaleString()}</p>))}
  </div>);
};

/* ════════════════════════════════════════════════════════════════════════════ */
export default function SwitchManagement() {
  const { t, lang } = useLang();
  const isRTL = lang === 'ar';

  /* state */
  const [switches,setSwitches]=useState([]);
  const [stats,setStats]=useState({});
  const [alerts,setAlerts]=useState([]);
  const [ports,setPorts]=useState([]);
  const [loading,setLoading]=useState(true);
  const [polling,setPolling]=useState(false);
  const [searchTerm,setSearchTerm]=useState('');
  const [hoveredPort,setHoveredPort]=useState(null);
  const [tooltipPos,setTooltipPos]=useState({x:0,y:0});
  const [activeTab,setActiveTab]=useState('dashboard');
  const [dashData,setDashData]=useState(null);
  const [trafficHistory,setTrafficHistory]=useState([]);
  const [macData,setMacData]=useState([]);
  const [macLoading,setMacLoading]=useState(false);
  const [macSwitchId,setMacSwitchId]=useState(null);
  const [macSearch,setMacSearch]=useState('');
  const [neighborsData,setNeighborsData]=useState([]);
  const [neighborsLoading,setNeighborsLoading]=useState(false);
  const [neighborsSwitchId,setNeighborsSwitchId]=useState(null);
  const [topoData,setTopoData]=useState(null);
  const [topoLoading,setTopoLoading]=useState(false);
  const [vlanData,setVlanData]=useState(null);
  const [vlanLoading,setVlanLoading]=useState(false);
  const [vlanSwitchId,setVlanSwitchId]=useState(null);
  const [vlanOverview,setVlanOverview]=useState(null);
  const [vlanOverviewLoading,setVlanOverviewLoading]=useState(false);
  const [vlanViewMode,setVlanViewMode]=useState('overview');
  const [healthData,setHealthData]=useState(null);
  const [healthLoading,setHealthLoading]=useState(false);
  const [healthSwitchId,setHealthSwitchId]=useState(null);
  const [healthOverview,setHealthOverview]=useState(null);
  const [healthOverviewLoading,setHealthOverviewLoading]=useState(false);
  const [poeData,setPoeData]=useState(null);
  const [poeLoading,setPoeLoading]=useState(false);
  const [poeSwitchId,setPoeSwitchId]=useState(null);
  const [stpData,setStpData]=useState(null);
  const [stpLoading,setStpLoading]=useState(false);
  const [stpSwitchId,setStpSwitchId]=useState(null);
  const [portUtilData,setPortUtilData]=useState(null);
  const [portUtilLoading,setPortUtilLoading]=useState(false);
  const [portUtilFilter,setPortUtilFilter]=useState('all');
  const [availData,setAvailData]=useState(null);
  const [availLoading,setAvailLoading]=useState(false);
  const [availDays,setAvailDays]=useState(30);
  const [portSecData,setPortSecData]=useState(null);
  const [portSecLoading,setPortSecLoading]=useState(false);
  const [portSecSwitchId,setPortSecSwitchId]=useState(null);
  const [connectedDevices,setConnectedDevices]=useState(null);
  const [connectedLoading,setConnectedLoading]=useState(false);

  /* notification settings state */
  const [notifySettings,setNotifySettings]=useState(null);
  const [notifyLoading,setNotifyLoading]=useState(false);
  const [notifySaving,setNotifySaving]=useState(false);
  const [testingTelegram,setTestingTelegram]=useState(false);

  /* modals */
  const [selectedSW,setSelectedSW]=useState(null);
  const [editSW,setEditSW]=useState(null);
  const [deleteSW,setDeleteSW]=useState(null);
  const [detailPort,setDetailPort]=useState(null);
  const [loadingPorts,setLoadingPorts]=useState(false);

  /* form */
  const empty={name:'',ip_address:'',location:'',group_name:'',snmp_community:'SOBEK-RO',snmp_port:'161'};
  const [form,setForm]=useState(empty);
  const [saving,setSaving]=useState(false);
  const [testResult,setTestResult]=useState(null);

  /* fetch */
  const fetchAll=useCallback(async()=>{
    try{
      const [sw,st,al,db,th]=await Promise.all([fetchJson('/switches'),fetchJson('/switches/stats'),fetchJson('/switches/alerts'),fetchJson('/switches/dashboard'),fetchJson('/switches/traffic-history?hours=24')]);
      if(sw.ok)setSwitches(await sw.json());
      if(st.ok)setStats(await st.json());
      if(al.ok)setAlerts(await al.json());
      if(db.ok)setDashData(await db.json());
      if(th.ok)setTrafficHistory(await th.json());
    }finally{setLoading(false);}
  },[]);
  useEffect(()=>{fetchAll();},[fetchAll]);
  useEffect(()=>{const t=setInterval(fetchAll,30000);return()=>clearInterval(t);},[fetchAll]);

  const pollNow=async()=>{setPolling(true);await fetchJson('/switches/poll-now',{method:'POST'});setTimeout(()=>{fetchAll();setPolling(false);},5000);};
  const viewPorts=async sw=>{setSelectedSW(sw);setLoadingPorts(true);const r=await fetchJson(`/switches/${sw.id}/ports`);if(r.ok)setPorts(await r.json());setLoadingPorts(false);};
  const saveSwitch=async()=>{setSaving(true);const m=editSW?.id?'PUT':'POST',p=editSW?.id?`/switches/${editSW.id}`:'/switches';await fetchJson(p,{method:m,headers:{'Content-Type':'application/json'},body:JSON.stringify(form)});setSaving(false);setEditSW(null);fetchAll();};
  const confirmDelete=async()=>{await fetchJson(`/switches/${deleteSW.id}`,{method:'DELETE'});setDeleteSW(null);fetchAll();};
  const testConn=async()=>{if(!editSW?.id)return;setTestResult(null);const r=await fetchJson(`/switches/${editSW.id}/test`,{method:'POST'});if(r.ok)setTestResult(await r.json());};
  const resolveAlert=async id=>{await fetchJson(`/switches/alerts/${id}/resolve`,{method:'PUT'});fetchAll();};
  const resolveAll=async()=>{await fetchJson('/switches/alerts/resolve-all',{method:'PUT'});fetchAll();};
  const fetchMacTable=async(swId)=>{setMacLoading(true);setMacSwitchId(swId);setMacData([]);const r=await fetchJson(`/switches/${swId}/mac-table`);if(r.ok)setMacData(await r.json());setMacLoading(false);};
  const fetchNeighbors=async(swId)=>{setNeighborsLoading(true);setNeighborsSwitchId(swId);setNeighborsData([]);const r=await fetchJson(`/switches/${swId}/neighbors`);if(r.ok)setNeighborsData(await r.json());setNeighborsLoading(false);};
  const fetchTopology=async()=>{setTopoLoading(true);const r=await fetchJson('/switches/topology');if(r.ok)setTopoData(await r.json());setTopoLoading(false);};
  const fetchVlanOverview=async()=>{setVlanOverviewLoading(true);const r=await fetchJson('/switches/vlans/overview');if(r.ok)setVlanOverview(await r.json());setVlanOverviewLoading(false);};
  const fetchSwitchVlans=async(swId)=>{setVlanLoading(true);setVlanSwitchId(swId);setVlanData(null);const r=await fetchJson(`/switches/${swId}/vlans`);if(r.ok)setVlanData(await r.json());setVlanLoading(false);};
  const fetchHealthOverview=async()=>{setHealthOverviewLoading(true);const r=await fetchJson('/switches/health/overview');if(r.ok)setHealthOverview(await r.json());setHealthOverviewLoading(false);};
  const fetchSwitchHealth=async(swId)=>{setHealthLoading(true);setHealthSwitchId(swId);setHealthData(null);const r=await fetchJson(`/switches/${swId}/health`);if(r.ok)setHealthData(await r.json());setHealthLoading(false);};
  const fetchSwitchPoe=async(swId)=>{setPoeLoading(true);setPoeSwitchId(swId);setPoeData(null);const r=await fetchJson(`/switches/${swId}/poe`);if(r.ok)setPoeData(await r.json());setPoeLoading(false);};
  const fetchSwitchStp=async(swId)=>{setStpLoading(true);setStpSwitchId(swId);setStpData(null);const r=await fetchJson(`/switches/${swId}/stp`);if(r.ok)setStpData(await r.json());setStpLoading(false);};
  const fetchPortUtil=async()=>{setPortUtilLoading(true);const r=await fetchJson('/switches/port-utilization');if(r.ok)setPortUtilData(await r.json());setPortUtilLoading(false);};
  const fetchAvailability=async(d)=>{setAvailLoading(true);const r=await fetchJson(`/switches/availability?days=${d||availDays}`);if(r.ok)setAvailData(await r.json());setAvailLoading(false);};
  const fetchPortSecurity=async(swId)=>{setPortSecLoading(true);setPortSecSwitchId(swId);setPortSecData(null);const r=await fetchJson(`/switches/${swId}/port-security`);if(r.ok)setPortSecData(await r.json());setPortSecLoading(false);};
  const fetchConnectedDevices=async(swId,ifIdx)=>{setConnectedLoading(true);setConnectedDevices(null);const r=await fetchJson(`/switches/${swId}/ports/${ifIdx}/connected`);if(r.ok)setConnectedDevices(await r.json());setConnectedLoading(false);};

  /* notification settings */
  const fetchNotifySettings=async()=>{setNotifyLoading(true);const r=await fetchJson('/switches/notify-settings');if(r.ok)setNotifySettings(await r.json());setNotifyLoading(false);};
  const saveNotifySettings=async()=>{if(!notifySettings)return;setNotifySaving(true);await fetchJson('/switches/notify-settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(notifySettings)});setNotifySaving(false);};
  const testTelegramConn=async()=>{if(!notifySettings?.switch_telegram_bot_token||!notifySettings?.switch_telegram_chat_id)return;setTestingTelegram(true);const r=await fetchJson('/switches/test-telegram',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bot_token:notifySettings.switch_telegram_bot_token,chat_id:notifySettings.switch_telegram_chat_id})});const d=await r.json();setTestingTelegram(false);alert(d.success?(isRTL?'تم الاتصال بنجاح!':'Connection successful!'):(isRTL?'فشل الاتصال: '+d.error:'Connection failed: '+d.error));};
  useEffect(()=>{if(activeTab==='alerts'&&!notifySettings)fetchNotifySettings();},[activeTab]);
  const toggleNotify=(key)=>setNotifySettings(p=>({...p,[key]:!p[key]}));

  const openEdit=(sw=null)=>{setForm(sw?{...sw,snmp_port:String(sw.snmp_port||161)}:empty);setEditSW(sw||{});setTestResult(null);};

  /* search */
  const filtered=useMemo(()=>{if(!searchTerm)return switches;const l=searchTerm.toLowerCase();return switches.filter(s=>(s.name||'').toLowerCase().includes(l)||(s.ip_address||'').toLowerCase().includes(l)||(s.location||'').toLowerCase().includes(l));},[switches,searchTerm]);
  const groups=[...new Set(filtered.map(s=>s.group_name||'Ungrouped'))];
  const filteredMac=useMemo(()=>{if(!macSearch)return macData;const l=macSearch.toLowerCase();return macData.filter(m=>(m.mac||'').toLowerCase().includes(l)||(m.ifName||'').toLowerCase().includes(l)||(m.ip||'').toLowerCase().includes(l)||(m.hostname||'').toLowerCase().includes(l)||(m.assignedTo||'').toLowerCase().includes(l)||String(m.vlan).includes(l));},[macData,macSearch]);

  /* chart data */
  const switchStatusData=useMemo(()=>{
    if(!dashData?.switch_status)return[];
    const m={online:isRTL?'متصل':'Online',offline:isRTL?'منقطع':'Offline',unknown:isRTL?'غير معروف':'Unknown'};
    return dashData.switch_status.map(s=>({name:m[s.status]||s.status,value:s.count,color:s.status==='online'?CC[1]:s.status==='offline'?CC[3]:CC[7]}));
  },[dashData,isRTL]);

  const portStatusData=useMemo(()=>{
    if(!dashData?.port_status)return[];const ps=dashData.port_status;
    return [{name:isRTL?'متصل':'Up',value:ps.up,color:CC[1]},{name:isRTL?'منقطع':'Down',value:ps.down,color:CC[3]},{name:isRTL?'معطل':'Admin Down',value:ps.admin_down,color:'#64748b'},{name:'LAG',value:ps.lag,color:CC[0]}].filter(d=>d.value>0);
  },[dashData,isRTL]);

  const trafficChartData=useMemo(()=>trafficHistory.map(t=>({time:new Date(t.bucket).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),in:Number(t.in_octets),out:Number(t.out_octets)})),[trafficHistory]);

  const alertTimelineData=useMemo(()=>{
    if(!dashData?.alert_timeline)return[];
    return dashData.alert_timeline.map(a=>({hour:new Date(a.hour).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),count:a.count}));
  },[dashData]);

  const errorTrendData=useMemo(()=>{
    if(!dashData?.error_trends)return[];
    return dashData.error_trends.map(e=>({time:new Date(e.bucket).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),rx:Number(e.in_errors),tx:Number(e.out_errors)}));
  },[dashData]);

  const portHeatmapData=useMemo(()=>{
    if(!dashData?.port_utilization)return[];
    return dashData.port_utilization.map(p=>{
      const total=Number(p.in_octets)+Number(p.out_octets);
      const maxBytes=p.if_speed_mbps*125000*2; // bytes/sec (both directions) * ~2s sample window approximation
      const pct=maxBytes>0?Math.min(100,Math.round((total/(maxBytes*60))*100)):0; // rough utilization %
      return{name:p.if_name?.replace(/GigabitEthernet|TenGigabitEthernet/,'Gi').replace('Eth','E'),sw:p.switch_name,total,speed:p.if_speed_mbps,up:p.if_oper_status==='up',pct};
    });
  },[dashData]);

  /* loading */
  if(loading) return (<div className={`flex items-center justify-center min-h-screen ${BG}`}><div className="relative flex justify-center items-center"><div className="absolute animate-ping w-16 h-16 rounded-full bg-indigo-500/20"/><Network className="w-10 h-10 text-indigo-500 animate-pulse"/></div></div>);

  /* ════════════════════════════════════════════════════════════════════════ */
  return (
    <div className={`p-4 md:p-8 space-y-6 ${BG} ${isRTL?'rtl':'ltr'}`} dir={isRTL?'rtl':'ltr'}>
      <div className="fixed top-0 left-0 w-full h-96 bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none"/>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4 z-10">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 rounded-2xl border border-indigo-500/20"><Server className="w-8 h-8 text-indigo-500"/></div>
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-400 tracking-tight">{t('switches.title')||'Network Infrastructure'}</h1>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5">{t('switches.subtitle')||'Real-time SNMP monitoring dashboard'}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative group">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors"/>
            <input type="text" placeholder={t('search')||'Search...'} value={searchTerm} onChange={e=>setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2.5 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm w-44"/>
          </div>
          <button onClick={pollNow} disabled={polling} className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium disabled:opacity-50">
            <RefreshCw className={`w-4 h-4 ${polling?'animate-spin text-indigo-500':''}`}/>{t('switches.poll_now')||'Sync'}
          </button>
          <button onClick={()=>openEdit()} className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 rounded-xl font-medium text-sm">
            <Plus className="w-4 h-4"/>{t('switches.add')||'Add Switch'}
          </button>
        </div>
      </div>

      {/* ── Tab Bar ────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 border-b border-slate-200 dark:border-white/10 relative z-10">
        {TABS.map(tab=>{const Icon=tab.icon;const act=activeTab===tab.id;return(
          <button key={tab.id} onClick={()=>setActiveTab(tab.id)}
            className={`relative flex items-center gap-2 px-5 py-3 text-sm font-semibold transition-colors ${act?'text-indigo-600 dark:text-indigo-400':'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>
            <Icon className="w-4 h-4"/><span>{isRTL?tab.ar:tab.en}</span>
            {tab.id==='alerts'&&alerts.length>0&&(<span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400">{alerts.length}</span>)}
            {act&&<motion.span layoutId="sw-tab" className="absolute bottom-0 inset-x-0 h-0.5 bg-indigo-600 dark:bg-indigo-400 rounded-full"/>}
          </button>);
        })}
      </div>

      {/* ── Tab Content ────────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">

        {/* ═══════════════════ TAB: DASHBOARD ═══════════════════════════ */}
        {activeTab==='dashboard'&&(
          <motion.div key="dash" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} className="space-y-6 relative z-10">

            {/* KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                {l:isRTL?'إجمالي السويتشات':'Total Switches',v:stats.total||0,icon:Network,color:'text-indigo-500',bg:'bg-indigo-500/10'},
                {l:isRTL?'متصل':'Online',v:stats.online||0,icon:CheckCircle2,color:'text-emerald-500',bg:'bg-emerald-500/10'},
                {l:isRTL?'منقطع':'Offline',v:stats.offline||0,icon:XCircle,color:'text-rose-500',bg:'bg-rose-500/10'},
                {l:isRTL?'إجمالي البورتات':'Total Ports',v:stats.total_ports||0,icon:Layers,color:'text-blue-500',bg:'bg-blue-500/10'},
                {l:isRTL?'بورتات نشطة':'Active Ports',v:stats.active_ports||0,icon:Zap,color:'text-amber-500',bg:'bg-amber-500/10'},
                {l:isRTL?'تنبيهات نشطة':'Alerts',v:stats.unresolved_alerts||0,icon:AlertTriangle,color:'text-rose-500',bg:'bg-rose-500/10',click:()=>setActiveTab('alerts')},
              ].map((k,i)=>(
                <motion.div key={i} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:i*0.06}}
                  onClick={k.click} className={`${GLASS} p-4 flex items-center gap-3 hover:border-slate-300 dark:hover:border-slate-700 transition-all ${k.click?'cursor-pointer':''}`}>
                  <div className={`p-2.5 rounded-xl ${k.bg}`}><k.icon className={`w-5 h-5 ${k.color}`}/></div>
                  <div><p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{k.l}</p><h3 className="text-xl font-bold font-mono">{k.v}</h3></div>
                </motion.div>
              ))}
            </div>

            {/* Row 1: Donut charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Switch Status */}
              <div className={`${GLASS} p-5`}>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Network className="w-4 h-4 text-indigo-500"/>{isRTL?'حالة السويتشات':'Switch Status'}</h3>
                {switchStatusData.length>0?(
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart><Pie data={switchStatusData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value" stroke="none">
                      {switchStatusData.map((e,i)=>(<Cell key={i} fill={e.color}/>))}
                    </Pie><Tooltip content={<ChartTip/>}/></PieChart>
                  </ResponsiveContainer>
                ):(<div className="h-[220px] flex items-center justify-center text-slate-500 text-sm">{isRTL?'لا توجد بيانات':'No data'}</div>)}
                <div className="flex justify-center gap-4 mt-2">{switchStatusData.map((d,i)=>(<div key={i} className="flex items-center gap-1.5 text-xs"><span className="w-2.5 h-2.5 rounded-full" style={{background:d.color}}/><span className="text-slate-500 font-medium">{d.name}</span><span className="font-bold">{d.value}</span></div>))}</div>
              </div>
              {/* Port Status */}
              <div className={`${GLASS} p-5`}>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Layers className="w-4 h-4 text-blue-500"/>{isRTL?'حالة البورتات':'Port Status'}</h3>
                {portStatusData.length>0?(
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart><Pie data={portStatusData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value" stroke="none">
                      {portStatusData.map((e,i)=>(<Cell key={i} fill={e.color}/>))}
                    </Pie><Tooltip content={<ChartTip/>}/></PieChart>
                  </ResponsiveContainer>
                ):(<div className="h-[220px] flex items-center justify-center text-slate-500 text-sm">{isRTL?'لا توجد بيانات':'No data'}</div>)}
                <div className="flex justify-center gap-4 mt-2">{portStatusData.map((d,i)=>(<div key={i} className="flex items-center gap-1.5 text-xs"><span className="w-2.5 h-2.5 rounded-full" style={{background:d.color}}/><span className="text-slate-500 font-medium">{d.name}</span><span className="font-bold">{d.value}</span></div>))}</div>
              </div>
            </div>

            {/* Row 2: Bar charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Traffic by Switch */}
              <div className={`${GLASS} p-5`}>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Activity className="w-4 h-4 text-emerald-500"/>{isRTL?'حركة البيانات حسب السويتش':'Traffic by Switch'}</h3>
                {dashData?.traffic_by_switch?.length>0?(
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={dashData.traffic_by_switch.map(s=>({name:s.name,in:Number(s.in_octets),out:Number(s.out_octets)}))} layout="vertical" margin={{left:10,right:10}}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false}/>
                      <XAxis type="number" tick={{fill:'#94a3b8',fontSize:10}} tickFormatter={v=>fmtTraffic(v)}/>
                      <YAxis type="category" dataKey="name" tick={{fill:'#94a3b8',fontSize:11}} width={80}/>
                      <Tooltip content={<ChartTip/>}/>
                      <Bar dataKey="in" name={isRTL?'وارد':'Inbound'} fill="#6366f1" radius={[0,4,4,0]} barSize={10}/>
                      <Bar dataKey="out" name={isRTL?'صادر':'Outbound'} fill="#10b981" radius={[0,4,4,0]} barSize={10}/>
                    </BarChart>
                  </ResponsiveContainer>
                ):(<div className="h-[260px] flex items-center justify-center text-slate-500 text-sm">{isRTL?'لا توجد بيانات':'No data'}</div>)}
              </div>
              {/* Speed Distribution */}
              <div className={`${GLASS} p-5`}>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Zap className="w-4 h-4 text-amber-500"/>{isRTL?'توزيع سرعات البورتات':'Port Speed Distribution'}</h3>
                {dashData?.port_speed?.length>0?(
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={dashData.port_speed} margin={{top:10}}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false}/>
                      <XAxis dataKey="speed" tick={{fill:'#94a3b8',fontSize:11}}/>
                      <YAxis tick={{fill:'#94a3b8',fontSize:10}}/>
                      <Tooltip content={<ChartTip/>}/>
                      <Bar dataKey="count" name={isRTL?'عدد البورتات':'Ports'} radius={[6,6,0,0]} barSize={40}>
                        {dashData.port_speed.map((_,i)=>(<Cell key={i} fill={CC[i%CC.length]}/>))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ):(<div className="h-[260px] flex items-center justify-center text-slate-500 text-sm">{isRTL?'لا توجد بيانات':'No data'}</div>)}
              </div>
            </div>

            {/* Row 3: Traffic Trend Area Chart */}
            <div className={`${GLASS} p-5`}>
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Activity className="w-4 h-4 text-indigo-500"/>{isRTL?'اتجاه حركة البيانات (24 ساعة)':'Traffic Trend (24h)'}</h3>
              {trafficChartData.length>2?(
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={trafficChartData} margin={{top:5,right:10,left:10,bottom:5}}>
                    <defs>
                      <linearGradient id="gIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity={0.2}/><stop offset="95%" stopColor="#6366f1" stopOpacity={0}/></linearGradient>
                      <linearGradient id="gOut" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.2}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155"/>
                    <XAxis dataKey="time" tick={{fill:'#94a3b8',fontSize:10}}/>
                    <YAxis tick={{fill:'#94a3b8',fontSize:10}} tickFormatter={v=>fmtTraffic(v)}/>
                    <Tooltip content={<ChartTip/>}/>
                    <Area type="monotone" dataKey="in" name={isRTL?'وارد':'Inbound'} stroke="#6366f1" fill="url(#gIn)" strokeWidth={2}/>
                    <Area type="monotone" dataKey="out" name={isRTL?'صادر':'Outbound'} stroke="#10b981" fill="url(#gOut)" strokeWidth={2}/>
                  </AreaChart>
                </ResponsiveContainer>
              ):(<div className="h-[250px] flex flex-col items-center justify-center text-slate-500">
                <Clock className="w-10 h-10 mb-2 opacity-30"/><p className="text-sm font-medium">{isRTL?'البيانات ستظهر بعد عدة دورات رصد':'Data will populate after polling cycles'}</p>
              </div>)}
            </div>

            {/* Row 4: Errors table + Alert timeline */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Errors */}
              <div className={`${GLASS} p-5`}>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500"/>{isRTL?'أعلى بورتات بها أخطاء':'Top Ports by Errors'}</h3>
                {dashData?.top_errors?.length>0?(
                  <div className="overflow-auto max-h-[260px]">
                    <table className="w-full text-xs">
                      <thead className="sticky top-0"><tr className="text-left text-slate-500 bg-slate-50 dark:bg-slate-900/50">
                        <th className="px-3 py-2 font-semibold rounded-tl-lg">{isRTL?'البورت':'Port'}</th>
                        <th className="px-3 py-2 font-semibold">{isRTL?'السويتش':'Switch'}</th>
                        <th className="px-3 py-2 font-semibold text-right">RX Err</th>
                        <th className="px-3 py-2 font-semibold text-right">TX Err</th>
                        <th className="px-3 py-2 font-semibold text-right rounded-tr-lg">{isRTL?'الإجمالي':'Total'}</th>
                      </tr></thead>
                      <tbody>{dashData.top_errors.map((e,i)=>(<tr key={i} className="border-t border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                        <td className="px-3 py-2 font-mono font-bold text-slate-700 dark:text-slate-200">{e.if_name}</td>
                        <td className="px-3 py-2 text-slate-500">{e.switch_name}</td>
                        <td className="px-3 py-2 text-right font-mono text-amber-500">{Number(e.in_errors).toLocaleString()}</td>
                        <td className="px-3 py-2 text-right font-mono text-amber-500">{Number(e.out_errors).toLocaleString()}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-rose-500">{Number(e.total_errors).toLocaleString()}</td>
                      </tr>))}</tbody>
                    </table>
                  </div>
                ):(<div className="h-[260px] flex items-center justify-center text-slate-500"><CheckCircle2 className="w-6 h-6 text-emerald-500 mr-2"/>{isRTL?'لا أخطاء — سليم':'No errors — all healthy'}</div>)}
              </div>
              {/* Alert Timeline */}
              <div className={`${GLASS} p-5`}>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-rose-500"/>{isRTL?'الجدول الزمني للتنبيهات':'Alert Timeline (24h)'}</h3>
                {alertTimelineData.length>0?(
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={alertTimelineData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false}/>
                      <XAxis dataKey="hour" tick={{fill:'#94a3b8',fontSize:10}}/>
                      <YAxis tick={{fill:'#94a3b8',fontSize:10}} allowDecimals={false}/>
                      <Tooltip content={<ChartTip/>}/>
                      <Bar dataKey="count" name={isRTL?'تنبيهات':'Alerts'} fill="#ef4444" radius={[4,4,0,0]} barSize={16}/>
                    </BarChart>
                  </ResponsiveContainer>
                ):(<div className="h-[260px] flex items-center justify-center text-slate-500"><CheckCircle2 className="w-6 h-6 text-emerald-500 mr-2"/>{isRTL?'لا تنبيهات في آخر 24 ساعة':'No alerts in last 24h'}</div>)}
              </div>
            </div>

            {/* Row 5: Bandwidth Heatmap + Error Trends */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Bandwidth Heatmap */}
              <div className={`${GLASS} p-5`}>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Zap className="w-4 h-4 text-amber-500"/>{isRTL?'خريطة حرارية للترافيك':'Bandwidth Heatmap'}</h3>
                {portHeatmapData.length>0?(
                  <div className="grid gap-1.5" style={{gridTemplateColumns:'repeat(auto-fill,minmax(50px,1fr))'}}>
                    {portHeatmapData.map((p,i)=>{
                      const t=p.total;const bg=!p.up?'bg-slate-800':t>1e10?'bg-rose-500':t>1e9?'bg-amber-500':t>1e8?'bg-yellow-500':t>1e6?'bg-emerald-500':'bg-emerald-900';
                      return(<div key={i} title={`${p.name} (${p.sw}) — ${fmtTraffic(t)}`}
                        className={`h-10 rounded-lg ${bg} flex items-center justify-center text-[8px] font-mono font-bold text-white/80 cursor-default transition-all hover:scale-110 hover:z-10 hover:shadow-lg`}>
                        {p.name?.replace(/[0-9/]+$/,'').substring(0,2)}
                      </div>);
                    })}
                  </div>
                ):(<div className="h-[200px] flex items-center justify-center text-slate-500 text-sm">{isRTL?'لا توجد بيانات':'No data'}</div>)}
                {portHeatmapData.length>0&&(
                  <div className="flex items-center justify-center gap-2 mt-3 text-[10px] text-slate-500">
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-900"/>{isRTL?'قليل':'Low'}</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-500"/>{'< 100MB'}</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-500"/>{'< 1GB'}</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-500"/>{'< 10GB'}</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-rose-500"/>{isRTL?'مرتفع':'High'}</span>
                  </div>
                )}
              </div>
              {/* Error Trends */}
              <div className={`${GLASS} p-5`}>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-rose-500"/>{isRTL?'اتجاه الأخطاء (24 ساعة)':'Error Trends (24h)'}</h3>
                {errorTrendData.length>2?(
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={errorTrendData} margin={{top:5,right:10,left:10,bottom:5}}>
                      <defs>
                        <linearGradient id="gErrRx" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ef4444" stopOpacity={0.2}/><stop offset="95%" stopColor="#ef4444" stopOpacity={0}/></linearGradient>
                        <linearGradient id="gErrTx" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f59e0b" stopOpacity={0.2}/><stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/></linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155"/>
                      <XAxis dataKey="time" tick={{fill:'#94a3b8',fontSize:10}}/>
                      <YAxis tick={{fill:'#94a3b8',fontSize:10}}/>
                      <Tooltip content={<ChartTip/>}/>
                      <Area type="monotone" dataKey="rx" name={isRTL?'أخطاء استقبال':'RX Errors'} stroke="#ef4444" fill="url(#gErrRx)" strokeWidth={2}/>
                      <Area type="monotone" dataKey="tx" name={isRTL?'أخطاء إرسال':'TX Errors'} stroke="#f59e0b" fill="url(#gErrTx)" strokeWidth={2}/>
                    </AreaChart>
                  </ResponsiveContainer>
                ):(<div className="h-[220px] flex flex-col items-center justify-center text-slate-500"><Clock className="w-8 h-8 mb-2 opacity-30"/><p className="text-sm">{isRTL?'بيانات الأخطاء ستظهر بعد عدة دورات رصد':'Error data will populate after polling cycles'}</p></div>)}
              </div>
            </div>

            {/* Group Overview */}
            {dashData?.group_stats?.length>0&&(
              <div className={`${GLASS} p-5`}>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Server className="w-4 h-4 text-indigo-500"/>{isRTL?'المجموعات':'Switch Groups'}</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{dashData.group_stats.map((g,i)=>(
                  <div key={i} className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-4 border border-slate-100 dark:border-slate-800/50">
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">{g.group_name}</p>
                    <div className="flex gap-4 text-xs font-mono">
                      <span className="text-emerald-500 font-bold">{g.online} {isRTL?'متصل':'online'}</span>
                      <span className="text-slate-400">{g.total-g.online} {isRTL?'آخر':'other'}</span>
                    </div>
                    <div className="mt-2 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{width:`${g.total>0?(g.online/g.total*100):0}%`}}/></div>
                  </div>
                ))}</div>
              </div>
            )}
          </motion.div>
        )}

        {/* ═══════════════════ TAB: INFRASTRUCTURE ═════════════════════ */}
        {activeTab==='infrastructure'&&(
          <motion.div key="infra" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} className="space-y-6 relative z-10">

            {/* KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {[
                {l:t('switches.total')||'Total Devices',v:stats.total||0,icon:Network,color:'text-indigo-500',bg:'bg-indigo-500/10'},
                {l:t('switches.online')||'Online',v:stats.online||0,icon:CheckCircle2,color:'text-emerald-500',bg:'bg-emerald-500/10'},
                {l:t('switches.offline')||'Offline',v:stats.offline||0,icon:XCircle,color:'text-rose-500',bg:'bg-rose-500/10'},
                {l:t('switches.active_ports')||'Active Ports',v:stats.active_ports||0,icon:Zap,color:'text-amber-500',bg:'bg-amber-500/10'},
              ].map((k,i)=>(
                <div key={i} className={`${GLASS} p-5 flex items-center gap-4`}><div className={`p-3 rounded-xl ${k.bg}`}><k.icon className={`w-6 h-6 ${k.color}`}/></div><div><p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-0.5">{k.l}</p><h3 className="text-2xl font-bold font-mono">{k.v}</h3></div></div>
              ))}
            </div>

            {/* Switch Groups */}
            {groups.map((group,gi)=>(
              <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:gi*0.1}} key={group}>
                <div className="flex items-center gap-3 mb-4">
                  <h2 className="text-lg font-semibold tracking-tight text-slate-800 dark:text-slate-200 flex items-center gap-2"><Layers className="w-5 h-5 text-indigo-500"/>{group}</h2>
                  <div className="h-px flex-1 bg-gradient-to-r from-slate-200 dark:from-slate-800 to-transparent"/>
                  <span className="text-xs font-semibold px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-500">{filtered.filter(s=>(s.group_name||'Ungrouped')===group).length} DEVICES</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {filtered.filter(s=>(s.group_name||'Ungrouped')===group).map(sw=>{
                    const on=sw.status==='online';const pct=sw.total_ports>0?(sw.active_ports/sw.total_ports)*100:0;
                    return(<motion.div key={sw.id} layout initial={{opacity:0}} animate={{opacity:1}} className={`${GLASS} flex flex-col overflow-hidden hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-1 transition-all group`}>
                      <div className="p-5 flex-1">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-start gap-3">
                            <div className="relative mt-1"><div className={`absolute -inset-1 rounded-full blur-sm opacity-40 ${on?'bg-emerald-500':'bg-rose-500'}`}/><Server className={`relative w-6 h-6 ${on?'text-emerald-500':'text-rose-500'}`}/></div>
                            <div>
                              <h3 className="font-bold text-base text-slate-800 dark:text-white leading-tight mb-1 group-hover:text-indigo-400 transition-colors">{sw.name}</h3>
                              <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><span className="font-mono bg-slate-100 dark:bg-slate-800/80 px-1.5 py-0.5 rounded">{sw.ip_address}</span>{sw.location&&<><span>&bull;</span><span>{sw.location}</span></>}</div>
                            </div>
                          </div>
                          <span className={`text-[10px] uppercase font-bold px-2 py-1 rounded-md border ${getStatusColor(sw.status)}`}>{t(`switches.status_${sw.status}`)||sw.status}</span>
                        </div>
                        {sw.sys_descr&&(<div className="mb-4 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed bg-slate-50 dark:bg-slate-900/50 p-2 rounded-lg border border-slate-100 dark:border-slate-800"><Info className="w-3.5 h-3.5 inline mr-1 text-slate-400"/>{sw.sys_descr.split(',')[0]}</div>)}
                        <div className="mt-auto">
                          <div className="flex justify-between items-end mb-2"><span className="text-xs font-medium text-slate-500">{t('switches.ports_active')||'Port Usage'}</span><span className="text-sm font-bold font-mono text-slate-700 dark:text-slate-200">{sw.active_ports} <span className="text-slate-400 font-normal">/ {sw.total_ports}</span></span></div>
                          <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden"><motion.div initial={{width:0}} animate={{width:`${pct}%`}} transition={{duration:1}} className={`h-full rounded-full ${pct>80?'bg-rose-500':pct>50?'bg-amber-500':'bg-emerald-500'}`}/></div>
                        </div>
                      </div>
                      <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-800/80 flex justify-between items-center text-xs text-slate-500">
                        <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5"/><span className="font-mono font-medium">{fmtUptime(sw.uptime_seconds)}</span></div>
                        <div className="flex items-center gap-1.5"><Activity className="w-3.5 h-3.5"/><span>{timeAgo(sw.last_polled_at,t)}</span></div>
                      </div>
                      <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-white dark:bg-[#0B1120]">
                        <button onClick={()=>viewPorts(sw)} className="flex-1 flex justify-center items-center gap-2 py-2 text-xs font-bold rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-all border border-transparent dark:hover:border-indigo-500/20"><Terminal className="w-4 h-4"/>{t('switches.view_ports')||'Inspect Ports'}</button>
                        <div className="flex gap-2 ml-3">
                          <button onClick={()=>openEdit(sw)} className="p-2 rounded-xl text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"><Edit2 className="w-4 h-4"/></button>
                          <button onClick={()=>setDeleteSW(sw)} className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"><Trash2 className="w-4 h-4"/></button>
                        </div>
                      </div>
                    </motion.div>);
                  })}
                </div>
              </motion.div>
            ))}
            {filtered.length===0&&(<div className={`${GLASS} p-16 border-dashed flex flex-col items-center justify-center text-center`}><Server className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-4"/><h3 className="text-xl font-bold text-slate-700 dark:text-slate-200 mb-2">{isRTL?'لا توجد سويتشات':'No switches found'}</h3>{!searchTerm&&<button onClick={()=>openEdit()} className="mt-4 flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 rounded-xl font-medium"><Plus className="w-5 h-5"/>{t('switches.add')||'Add Switch'}</button>}</div>)}
          </motion.div>
        )}

        {/* ═══════════════════ TAB: ALERTS ══════════════════════════════ */}
        {activeTab==='alerts'&&(
          <motion.div key="alerts" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} className="space-y-6 relative z-10">

            {/* Alert Timeline */}
            <div className={`${GLASS} p-5`}>
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-rose-500"/>{isRTL?'الجدول الزمني للتنبيهات (24 ساعة)':'Alert Timeline (24h)'}</h3>
              {alertTimelineData.length>0?(
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={alertTimelineData}><CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false}/><XAxis dataKey="hour" tick={{fill:'#94a3b8',fontSize:10}}/><YAxis tick={{fill:'#94a3b8',fontSize:10}} allowDecimals={false}/><Tooltip content={<ChartTip/>}/><Bar dataKey="count" name={isRTL?'تنبيهات':'Alerts'} fill="#ef4444" radius={[4,4,0,0]} barSize={16}/></BarChart>
                </ResponsiveContainer>
              ):(<div className="h-[180px] flex items-center justify-center text-slate-500 text-sm">{isRTL?'لا تنبيهات في آخر 24 ساعة':'No alerts in last 24h'}</div>)}
            </div>

            {/* Alert List */}
            <div className={`${GLASS} overflow-hidden`}>
              <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500"/>{isRTL?'التنبيهات النشطة':'Active Alerts'} <span className="text-xs bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded-full font-bold">{alerts.length}</span></h3>
                {alerts.length>0&&<button onClick={resolveAll} className="text-xs font-semibold px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700">{t('switches.resolve_all')||'Acknowledge All'}</button>}
              </div>
              <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto">
                {alerts.length===0?(<div className="flex flex-col items-center justify-center py-12 text-slate-400"><CheckCircle2 className="w-12 h-12 text-emerald-500 mb-3 opacity-60"/><p className="text-lg font-bold text-slate-700 dark:text-slate-300">{isRTL?'جميع الأنظمة تعمل':'All Systems Nominal'}</p><p className="text-sm mt-1">{isRTL?'لا توجد تنبيهات نشطة':'No active alerts detected.'}</p></div>):
                alerts.map(a=>{const cr=a.alert_type.includes('down')||a.alert_type.includes('offline');return(
                  <motion.div initial={{opacity:0,x:-8}} animate={{opacity:1,x:0}} key={a.id} className={`p-4 rounded-xl border flex items-start gap-3 ${cr?'bg-rose-500/5 border-rose-500/20':'bg-amber-500/5 border-amber-500/20'}`}>
                    <div className={`mt-0.5 p-2 rounded-full ${cr?'bg-rose-500/10 text-rose-500':'bg-amber-500/10 text-amber-500'}`}><AlertTriangle className="w-4 h-4"/></div>
                    <div className="flex-1">
                      <p className="font-bold text-sm text-slate-800 dark:text-slate-200">{a.message}</p>
                      <div className="flex items-center gap-3 text-xs text-slate-500 font-medium mt-1"><span className="flex items-center gap-1"><Server className="w-3.5 h-3.5"/>{a.switch_name}</span><span>&bull;</span><span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5"/>{new Date(a.created_at).toLocaleString()}</span></div>
                    </div>
                    <button onClick={()=>resolveAlert(a.id)} className="shrink-0 text-xs font-bold px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/50 rounded-xl text-slate-600 dark:text-slate-300 hover:text-emerald-500 hover:border-emerald-500/30 shadow-sm">{t('switches.resolve')||'Acknowledge'}</button>
                  </motion.div>
                );})}
              </div>
            </div>

            {/* ── Notification Settings ── */}
            <div className={`${GLASS} p-5`}>
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2"><Bell className="w-4 h-4 text-amber-500"/>{isRTL?'إعدادات الإشعارات':'Notification Settings'}</h3>
                <button onClick={saveNotifySettings} disabled={notifySaving||!notifySettings} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold disabled:opacity-50 shadow-lg shadow-indigo-500/20">
                  {notifySaving?<Loader2 className="w-3.5 h-3.5 animate-spin"/>:<Save className="w-3.5 h-3.5"/>}{isRTL?'حفظ':'Save'}
                </button>
              </div>
              {notifyLoading||!notifySettings?(
                <div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 text-indigo-500 animate-spin"/></div>
              ):(
                <div className="space-y-5">
                  {/* Channels */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className={`p-4 rounded-xl border ${notifySettings.switch_alerts_email?'bg-indigo-500/5 border-indigo-500/20':'bg-slate-50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-indigo-500"/><span className="text-sm font-bold">{isRTL?'إشعارات بالبريد':'Email Alerts'}</span></div>
                        <button onClick={()=>toggleNotify('switch_alerts_email')} className={`w-10 h-5 rounded-full relative transition-colors ${notifySettings.switch_alerts_email?'bg-indigo-500':'bg-slate-300 dark:bg-slate-700'}`}>
                          <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${notifySettings.switch_alerts_email?'right-0.5':'left-0.5'}`}/>
                        </button>
                      </div>
                      <p className="text-xs text-slate-500">{isRTL?'إرسال تنبيهات لبريد IT عند سقوط سويتش أو بورت':'Send email alerts to IT team on switch/port events'}</p>
                    </div>

                    <div className={`p-4 rounded-xl border ${notifySettings.switch_alerts_telegram?'bg-blue-500/5 border-blue-500/20':'bg-slate-50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2"><Send className="w-4 h-4 text-blue-500"/><span className="text-sm font-bold">Telegram</span></div>
                        <button onClick={()=>toggleNotify('switch_alerts_telegram')} className={`w-10 h-5 rounded-full relative transition-colors ${notifySettings.switch_alerts_telegram?'bg-blue-500':'bg-slate-300 dark:bg-slate-700'}`}>
                          <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${notifySettings.switch_alerts_telegram?'right-0.5':'left-0.5'}`}/>
                        </button>
                      </div>
                      <p className="text-xs text-slate-500">{isRTL?'إرسال إشعارات فورية لجروب Telegram':'Send instant alerts to a Telegram group'}</p>
                    </div>
                  </div>

                  {/* Telegram Config (conditional) */}
                  {notifySettings.switch_alerts_telegram&&(
                    <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-bold text-blue-500"><Send className="w-4 h-4"/>{isRTL?'إعدادات Telegram':'Telegram Configuration'}</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-medium text-slate-500 mb-1 block">Bot Token</label>
                          <input type="text" value={notifySettings.switch_telegram_bot_token||''} onChange={e=>setNotifySettings(p=>({...p,switch_telegram_bot_token:e.target.value}))}
                            placeholder="123456:ABC-DEF..." className="w-full px-3 py-2 bg-white dark:bg-[#030712] border border-slate-200 dark:border-slate-800 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/50"/>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-slate-500 mb-1 block">Chat ID</label>
                          <div className="flex gap-2">
                            <input type="text" value={notifySettings.switch_telegram_chat_id||''} onChange={e=>setNotifySettings(p=>({...p,switch_telegram_chat_id:e.target.value}))}
                              placeholder="-1001234567890" className="flex-1 px-3 py-2 bg-white dark:bg-[#030712] border border-slate-200 dark:border-slate-800 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/50"/>
                            <button onClick={testTelegramConn} disabled={testingTelegram||!notifySettings.switch_telegram_bot_token||!notifySettings.switch_telegram_chat_id}
                              className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold disabled:opacity-50 whitespace-nowrap">
                              {testingTelegram?<Loader2 className="w-3.5 h-3.5 animate-spin"/>:(isRTL?'تجربة':'Test')}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Event Toggles */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800">
                    <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-3">{isRTL?'أنواع التنبيهات':'Alert Types'}</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        {key:'switch_notify_offline', icon:'🔴', en:'Switch Offline', ar:'سويتش انقطع'},
                        {key:'switch_notify_online',  icon:'🟢', en:'Switch Online',  ar:'سويتش اتصل'},
                        {key:'switch_notify_port_down',icon:'🟠', en:'Port Down',      ar:'بورت انقطع'},
                        {key:'switch_notify_port_up',  icon:'🔵', en:'Port Up',        ar:'بورت اتصل'},
                      ].map(ev=>(
                        <button key={ev.key} onClick={()=>toggleNotify(ev.key)} className={`p-3 rounded-xl border text-center transition-all ${notifySettings[ev.key]?'bg-white dark:bg-slate-800 border-indigo-500/30 shadow-sm':'bg-slate-100 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-60'}`}>
                          <div className="text-lg mb-1">{ev.icon}</div>
                          <div className="text-xs font-bold">{isRTL?ev.ar:ev.en}</div>
                          <div className={`text-[10px] font-bold mt-1 ${notifySettings[ev.key]?'text-emerald-500':'text-slate-400'}`}>{notifySettings[ev.key]?(isRTL?'مفعّل':'ON'):(isRTL?'معطّل':'OFF')}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Daily Report */}
                  <div className={`p-4 rounded-xl border ${notifySettings.switch_daily_report?'bg-amber-500/5 border-amber-500/20':'bg-slate-50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800'}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-bold"><Clock className="w-4 h-4 text-amber-500"/>{isRTL?'تقرير يومي':'Daily Report'}</div>
                        <p className="text-xs text-slate-500 mt-1">{isRTL?'إرسال ملخص يومي بحالة كل السويتشات والتنبيهات':'Send a daily summary of all switch statuses and alerts'}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        {notifySettings.switch_daily_report&&(
                          <select value={notifySettings.switch_daily_report_hour??8} onChange={e=>setNotifySettings(p=>({...p,switch_daily_report_hour:Number(e.target.value)}))}
                            className="px-2 py-1.5 bg-white dark:bg-[#030712] border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50">
                            {Array.from({length:24},(_,i)=>(<option key={i} value={i}>{String(i).padStart(2,'0')}:00</option>))}
                          </select>
                        )}
                        <button onClick={()=>toggleNotify('switch_daily_report')} className={`w-10 h-5 rounded-full relative transition-colors ${notifySettings.switch_daily_report?'bg-amber-500':'bg-slate-300 dark:bg-slate-700'}`}>
                          <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${notifySettings.switch_daily_report?'right-0.5':'left-0.5'}`}/>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ═══════════════════ TAB: MAC TABLE ══════════════════════════ */}
        {activeTab==='mac'&&(
          <motion.div key="mac" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} className="space-y-6 relative z-10">

            {/* Controls */}
            <div className={`${GLASS} p-5`}>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Database className="w-5 h-5 text-indigo-500 shrink-0"/>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">{isRTL?'جدول عناوين MAC':'MAC Address Table'}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                  <select value={macSwitchId||''} onChange={e=>setMacSwitchId(e.target.value?Number(e.target.value):null)}
                    className="px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#030712] text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 min-w-[180px]">
                    <option value="">{isRTL?'اختر سويتش...':'Select switch...'}</option>
                    {switches.filter(s=>s.status==='online').map(s=>(<option key={s.id} value={s.id}>{s.name} ({s.ip_address})</option>))}
                  </select>
                  <button onClick={()=>macSwitchId&&fetchMacTable(macSwitchId)} disabled={!macSwitchId||macLoading}
                    className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 rounded-xl font-medium text-sm disabled:opacity-50">
                    {macLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<RefreshCw className="w-4 h-4"/>}
                    {macLoading?(isRTL?'جاري الجلب...':'Fetching...'):(isRTL?'جلب':'Fetch')}
                  </button>
                </div>
              </div>
              {macData.length>0&&(
                <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <div className="relative flex-1 min-w-0 w-full sm:w-auto">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                    <input type="text" value={macSearch} onChange={e=>setMacSearch(e.target.value)}
                      placeholder={isRTL?'بحث بالـ MAC / IP / اسم / بورت / VLAN ...':'Search MAC / IP / hostname / port / VLAN ...'}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm"/>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-bold">
                    <span className="px-3 py-1.5 bg-indigo-500/10 text-indigo-500 rounded-lg border border-indigo-500/20">{filteredMac.length} / {macData.length} {isRTL?'عنوان':'entries'}</span>
                    <span className="px-3 py-1.5 bg-emerald-500/10 text-emerald-500 rounded-lg border border-emerald-500/20">{macData.filter(m=>m.status==='learned').length} {isRTL?'متعلم':'learned'}</span>
                    <span className="px-3 py-1.5 bg-slate-500/10 text-slate-500 rounded-lg border border-slate-500/20">{[...new Set(macData.map(m=>m.vlan))].length} VLANs</span>
                  </div>
                </div>
              )}
            </div>

            {/* Results Table */}
            {macLoading?(
              <div className={`${GLASS} p-16 flex flex-col items-center justify-center gap-4`}>
                <Loader2 className="w-10 h-10 text-indigo-500 animate-spin"/>
                <p className="text-sm font-bold text-slate-500">{isRTL?'جاري قراءة MAC Table عبر SNMP...':'Reading MAC table via SNMP...'}</p>
                <p className="text-xs text-slate-400">{isRTL?'قد يستغرق 5-15 ثانية حسب عدد VLANs':'May take 5-15 seconds depending on VLAN count'}</p>
              </div>
            ):macData.length>0?(
              <div className={`${GLASS} overflow-hidden`}>
                <div className="overflow-x-auto max-h-[65vh] overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 z-10">
                      <tr className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-[#0A101D]">
                        <th className="px-4 py-3">{isRTL?'عنوان MAC':'MAC Address'}</th>
                        <th className="px-4 py-3">VLAN</th>
                        <th className="px-4 py-3">{isRTL?'البورت':'Port'}</th>
                        <th className="px-4 py-3">{isRTL?'عنوان IP':'IP Address'}</th>
                        <th className="px-4 py-3">{isRTL?'اسم الجهاز':'Hostname'}</th>
                        <th className="px-4 py-3">{isRTL?'مُسند إلى':'Assigned To'}</th>
                        <th className="px-4 py-3">{isRTL?'الحالة':'Status'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMac.map((m,i)=>(
                        <tr key={`${m.mac}-${m.vlan}-${i}`} className="border-t border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="px-4 py-2.5 font-mono font-bold text-slate-800 dark:text-slate-200 text-xs">{m.mac}</td>
                          <td className="px-4 py-2.5"><span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-500 rounded-md text-xs font-bold">{m.vlan}</span></td>
                          <td className="px-4 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-300 font-medium">{m.ifName}</td>
                          <td className="px-4 py-2.5 font-mono text-xs">{m.ip?<span className="text-emerald-500 font-bold">{m.ip}</span>:<span className="text-slate-400">—</span>}</td>
                          <td className="px-4 py-2.5 text-xs font-medium">{m.hostname?<span className="text-slate-700 dark:text-slate-200">{m.hostname}</span>:<span className="text-slate-400">—</span>}</td>
                          <td className="px-4 py-2.5 text-xs">{m.assignedTo?<span className="text-slate-600 dark:text-slate-300">{m.assignedTo}{m.department&&<span className="text-slate-400 ml-1">({m.department})</span>}</span>:<span className="text-slate-400">—</span>}</td>
                          <td className="px-4 py-2.5"><span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${m.status==='learned'?'bg-emerald-500/10 text-emerald-500':m.status==='self'?'bg-blue-500/10 text-blue-500':'bg-slate-500/10 text-slate-400'}`}>{m.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ):(
              <div className={`${GLASS} p-16 border-dashed flex flex-col items-center justify-center text-center`}>
                <Database className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-4"/>
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">{isRTL?'جدول عناوين MAC':'MAC Address Table'}</h3>
                <p className="text-sm text-slate-500 max-w-md">{isRTL?'اختر سويتش واضغط "جلب" لقراءة جدول MAC من السويتش مباشرة عبر SNMP':'Select a switch and click "Fetch" to read the MAC address table live via SNMP'}</p>
              </div>
            )}
          </motion.div>
        )}

        {/* ═══════════════════ TAB: TOPOLOGY ═══════════════════════════ */}
        {activeTab==='topology'&&(
          <motion.div key="topology" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} className="space-y-6 relative z-10">

            {/* Topology Map */}
            <div className={`${GLASS} p-5`}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2"><GitBranch className="w-4 h-4 text-indigo-500"/>{isRTL?'خريطة الشبكة التفاعلية':'Interactive Network Topology'}</h3>
                <button onClick={fetchTopology} disabled={topoLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 rounded-xl font-medium text-sm disabled:opacity-50">
                  {topoLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<RefreshCw className="w-4 h-4"/>}
                  {topoLoading?(isRTL?'جاري البناء...':'Building...'):(isRTL?'بناء الخريطة':'Build Map')}
                </button>
              </div>
              {topoLoading?(
                <div className="h-[500px] flex flex-col items-center justify-center gap-4">
                  <Loader2 className="w-10 h-10 text-indigo-500 animate-spin"/>
                  <p className="text-sm font-bold text-slate-500">{isRTL?'جاري اكتشاف التوبولوجي عبر LLDP/CDP...':'Discovering topology via LLDP/CDP...'}</p>
                  <p className="text-xs text-slate-400">{isRTL?'قد يستغرق 10-30 ثانية':'May take 10-30 seconds'}</p>
                </div>
              ):topoData?(()=>{
                const W=900,H=500,CX=W/2,CY=H/2;
                const nodes=topoData.nodes||[];
                const links=topoData.links||[];
                if(nodes.length===0)return(<div className="h-[500px] flex items-center justify-center text-slate-500"><Server className="w-8 h-8 mr-3 opacity-40"/>{isRTL?'لا توجد سويتشات':'No switches'}</div>);

                // Position nodes: groups radially
                const groupMap={};
                nodes.forEach(n=>{const g=n.group||'Ungrouped';if(!groupMap[g])groupMap[g]=[];groupMap[g].push(n);});
                const groupNames=Object.keys(groupMap);
                const posMap={};

                if(nodes.length===1){posMap[nodes[0].id]={x:CX,y:CY};}
                else{
                  let idx=0;
                  const R=Math.min(W,H)*0.35;
                  groupNames.forEach((gn,gi)=>{
                    const members=groupMap[gn];
                    const gAngle=(2*Math.PI*gi)/groupNames.length - Math.PI/2;
                    const gCX=CX+R*0.4*Math.cos(gAngle);
                    const gCY=CY+R*0.4*Math.sin(gAngle);
                    members.forEach((n,ni)=>{
                      const angle=(2*Math.PI*idx)/nodes.length - Math.PI/2;
                      const r=members.length>3?R:R*0.8;
                      posMap[n.id]={x:CX+r*Math.cos(angle),y:CY+r*Math.sin(angle)};
                      idx++;
                    });
                  });
                }

                return(
                <div className="overflow-auto">
                  <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto min-h-[500px] max-h-[600px]" style={{background:'radial-gradient(circle at 50% 50%, rgba(99,102,241,0.03) 0%, transparent 60%)'}}>
                    <defs>
                      <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><polygon points="0 0, 8 3, 0 6" fill="#6366f1" opacity="0.5"/></marker>
                    </defs>
                    {/* Links */}
                    {links.map((l,i)=>{const s=posMap[l.source],t=posMap[l.target];if(!s||!t)return null;
                      const mx=(s.x+t.x)/2,my=(s.y+t.y)/2;
                      return(<g key={i}>
                        <line x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke="#6366f1" strokeWidth="2" strokeOpacity="0.3" markerEnd="url(#arrowhead)"/>
                        <rect x={mx-25} y={my-8} width="50" height="16" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="0.5"/>
                        <text x={mx} y={my+4} textAnchor="middle" className="text-[8px] fill-slate-400 font-mono font-bold">{l.sourcePort?.replace(/GigabitEthernet|TenGigabitEthernet/,'Gi')?.replace('Eth','E')?.substring(0,8)}</text>
                      </g>);
                    })}
                    {/* Nodes */}
                    {nodes.map(n=>{const p=posMap[n.id];if(!p)return null;const on=n.status==='online';
                      return(<g key={n.id} className="cursor-pointer">
                        {on&&<circle cx={p.x} cy={p.y} r="28" fill={on?'rgba(99,102,241,0.08)':'rgba(239,68,68,0.08)'} stroke={on?'#6366f1':'#ef4444'} strokeWidth="1" strokeOpacity="0.3"/>}
                        <circle cx={p.x} cy={p.y} r="20" fill={on?'#0f172a':'#1e1029'} stroke={on?'#6366f1':'#ef4444'} strokeWidth={on?'2':'1.5'} strokeOpacity={on?'0.6':'0.4'}/>
                        <text x={p.x} y={p.y-1} textAnchor="middle" dominantBaseline="central" className={`text-[9px] font-bold ${on?'fill-indigo-400':'fill-rose-400'}`}>
                          {n.name.length>6?n.name.substring(0,6):n.name}
                        </text>
                        {/* Status dot */}
                        <circle cx={p.x+14} cy={p.y-14} r="4" fill={on?'#10b981':'#ef4444'} stroke="#0f172a" strokeWidth="1.5"/>
                        {/* Label below */}
                        <text x={p.x} y={p.y+32} textAnchor="middle" className="text-[9px] fill-slate-500 font-mono font-semibold">{n.ip}</text>
                        {n.group&&<text x={p.x} y={p.y+42} textAnchor="middle" className="text-[8px] fill-slate-600 font-medium">{n.group}</text>}
                      </g>);
                    })}
                  </svg>
                </div>);
              })():(
                <div className="h-[500px] flex flex-col items-center justify-center text-center">
                  <GitBranch className="w-14 h-14 text-slate-300 dark:text-slate-600 mb-4"/>
                  <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">{isRTL?'خريطة التوبولوجي':'Network Topology'}</h3>
                  <p className="text-sm text-slate-500 max-w-md mb-5">{isRTL?'اضغط "بناء الخريطة" لاكتشاف الروابط بين السويتشات عبر LLDP/CDP':'Click "Build Map" to discover links between switches via LLDP/CDP'}</p>
                </div>
              )}
              {/* Legend */}
              {topoData&&(
                <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-slate-200 dark:border-slate-800/50 text-xs font-medium text-slate-500">
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-emerald-500"/>{isRTL?'متصل':'Online'}</div>
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-rose-500"/>{isRTL?'منقطع':'Offline'}</div>
                  <div className="flex items-center gap-1.5"><div className="w-8 h-0.5 bg-indigo-500/50"/>{isRTL?'رابط':'Link'}</div>
                  <span className="text-slate-400">{topoData.nodes?.length||0} {isRTL?'سويتش':'switches'} &bull; {topoData.links?.length||0} {isRTL?'رابط':'links'}</span>
                </div>
              )}
            </div>

            {/* Per-switch Neighbor Discovery */}
            <div className={`${GLASS} p-5`}>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Network className="w-5 h-5 text-indigo-500 shrink-0"/>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">{isRTL?'اكتشاف الجيران (LLDP/CDP)':'Neighbor Discovery (LLDP/CDP)'}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                  <select value={neighborsSwitchId||''} onChange={e=>setNeighborsSwitchId(e.target.value?Number(e.target.value):null)}
                    className="px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#030712] text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 min-w-[180px]">
                    <option value="">{isRTL?'اختر سويتش...':'Select switch...'}</option>
                    {switches.filter(s=>s.status==='online').map(s=>(<option key={s.id} value={s.id}>{s.name} ({s.ip_address})</option>))}
                  </select>
                  <button onClick={()=>neighborsSwitchId&&fetchNeighbors(neighborsSwitchId)} disabled={!neighborsSwitchId||neighborsLoading}
                    className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 rounded-xl font-medium text-sm disabled:opacity-50">
                    {neighborsLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<RefreshCw className="w-4 h-4"/>}
                    {neighborsLoading?(isRTL?'جاري الاكتشاف...':'Discovering...'):(isRTL?'اكتشاف':'Discover')}
                  </button>
                </div>
              </div>
              {neighborsData.length>0&&(
                <div className="mt-4 flex items-center gap-3 text-xs font-bold">
                  <span className="px-3 py-1.5 bg-indigo-500/10 text-indigo-500 rounded-lg border border-indigo-500/20">{neighborsData.length} {isRTL?'جار':'neighbors'}</span>
                  <span className="px-3 py-1.5 bg-emerald-500/10 text-emerald-500 rounded-lg border border-emerald-500/20">{neighborsData.filter(n=>n.protocol==='LLDP').length} LLDP</span>
                  <span className="px-3 py-1.5 bg-amber-500/10 text-amber-500 rounded-lg border border-amber-500/20">{neighborsData.filter(n=>n.protocol==='CDP').length} CDP</span>
                </div>
              )}
            </div>
            {neighborsLoading?(
              <div className={`${GLASS} p-12 flex flex-col items-center justify-center gap-3`}>
                <Loader2 className="w-8 h-8 text-indigo-500 animate-spin"/>
                <p className="text-sm font-bold text-slate-500">{isRTL?'جاري اكتشاف الجيران...':'Discovering neighbors...'}</p>
              </div>
            ):neighborsData.length>0?(
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {neighborsData.map((n,i)=>{const isKnown=!!n.remoteSwitchId;return(
                  <motion.div key={i} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:i*0.04}}
                    className={`${GLASS} p-5 hover:shadow-lg hover:-translate-y-0.5 transition-all`}>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex flex-col items-center">
                        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center"><Server className="w-5 h-5 text-indigo-500"/></div>
                        <span className="text-[10px] font-mono font-bold text-slate-500 mt-1 max-w-[80px] truncate text-center">{n.localPort}</span>
                      </div>
                      <div className="flex-1 flex flex-col items-center gap-0.5">
                        <div className="flex items-center gap-1 w-full">
                          <div className="flex-1 h-px bg-gradient-to-r from-indigo-500/50 to-transparent"/>
                          <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${n.protocol==='LLDP'?'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20':'bg-amber-500/10 text-amber-500 border border-amber-500/20'}`}>{n.protocol}</span>
                          <div className="flex-1 h-px bg-gradient-to-l from-emerald-500/50 to-transparent"/>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400"/>
                      </div>
                      <div className="flex flex-col items-center">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isKnown?'bg-emerald-500/10 border border-emerald-500/20':'bg-slate-500/10 border border-slate-500/20'}`}><Server className={`w-5 h-5 ${isKnown?'text-emerald-500':'text-slate-400'}`}/></div>
                        <span className="text-[10px] font-mono font-bold text-slate-500 mt-1 max-w-[80px] truncate text-center">{n.remotePort||'—'}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-800 dark:text-white truncate flex-1">{n.remoteDevice||(isRTL?'غير معروف':'Unknown')}</h4>
                        {isKnown&&<span className="text-[9px] font-bold uppercase px-2 py-0.5 bg-emerald-500/10 text-emerald-500 rounded-md border border-emerald-500/20">{isRTL?'مسجل':'Known'}</span>}
                      </div>
                      {n.remotePlatform&&<p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 bg-slate-50 dark:bg-slate-900/50 px-2 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800/50">{n.remotePlatform}</p>}
                      {n.remoteIp&&<div className="flex items-center gap-1.5 text-xs"><Target className="w-3.5 h-3.5 text-blue-400"/><span className="font-mono font-bold text-blue-400">{n.remoteIp}</span></div>}
                      {n.remoteSwitchName&&<div className="flex items-center gap-1.5 text-xs"><Network className="w-3.5 h-3.5 text-emerald-400"/><span className="font-medium text-emerald-400">{n.remoteSwitchName}</span></div>}
                    </div>
                  </motion.div>);})}
              </div>
            ):null}
          </motion.div>
        )}

        {/* ═══════════════════ TAB: VLANs ═════════════════════════════ */}
        {activeTab==='vlans'&&(
          <motion.div key="vlans" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} className="space-y-6 relative z-10">

            {/* Controls */}
            <div className={`${GLASS} p-5`}>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <Layers className="w-5 h-5 text-violet-500 shrink-0"/>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">{isRTL?'عرض VLANs':'VLAN Overview'}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
                  {/* View toggle */}
                  <div className="flex bg-slate-100 dark:bg-slate-900/50 rounded-xl p-0.5 border border-slate-200 dark:border-slate-800">
                    <button onClick={()=>setVlanViewMode('overview')} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${vlanViewMode==='overview'?'bg-white dark:bg-slate-800 text-violet-600 shadow-sm':'text-slate-500 hover:text-slate-700'}`}>{isRTL?'نظرة عامة':'Overview'}</button>
                    <button onClick={()=>setVlanViewMode('switch')} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${vlanViewMode==='switch'?'bg-white dark:bg-slate-800 text-violet-600 shadow-sm':'text-slate-500 hover:text-slate-700'}`}>{isRTL?'لكل سويتش':'Per Switch'}</button>
                  </div>
                  {vlanViewMode==='overview'&&(
                    <button onClick={fetchVlanOverview} disabled={vlanOverviewLoading}
                      className="flex items-center gap-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-500/20 rounded-xl font-medium text-sm disabled:opacity-50">
                      {vlanOverviewLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<RefreshCw className="w-4 h-4"/>}
                      {vlanOverviewLoading?(isRTL?'جاري المسح...':'Scanning...'):(isRTL?'مسح الكل':'Scan All')}
                    </button>
                  )}
                  {vlanViewMode==='switch'&&(
                    <div className="flex items-center gap-3">
                      <select value={vlanSwitchId||''} onChange={e=>setVlanSwitchId(e.target.value?Number(e.target.value):null)}
                        className="px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#030712] text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50 min-w-[180px]">
                        <option value="">{isRTL?'اختر سويتش...':'Select switch...'}</option>
                        {switches.filter(s=>s.status==='online').map(s=>(<option key={s.id} value={s.id}>{s.name} ({s.ip_address})</option>))}
                      </select>
                      <button onClick={()=>vlanSwitchId&&fetchSwitchVlans(vlanSwitchId)} disabled={!vlanSwitchId||vlanLoading}
                        className="flex items-center gap-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-500/20 rounded-xl font-medium text-sm disabled:opacity-50">
                        {vlanLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<RefreshCw className="w-4 h-4"/>}
                        {isRTL?'جلب':'Fetch'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Overview Mode */}
            {vlanViewMode==='overview'&&(
              <>
                {vlanOverviewLoading?(
                  <div className={`${GLASS} p-16 flex flex-col items-center justify-center gap-4`}>
                    <Loader2 className="w-10 h-10 text-violet-500 animate-spin"/>
                    <p className="text-sm font-bold text-slate-500">{isRTL?'جاري مسح VLANs من كل السويتشات...':'Scanning VLANs from all switches...'}</p>
                  </div>
                ):vlanOverview?(
                  <>
                    {/* Global VLANs */}
                    <div className={`${GLASS} p-5`}>
                      <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-violet-500"/>
                        {isRTL?`${vlanOverview.globalVlans.length} VLAN عبر الشبكة`:`${vlanOverview.globalVlans.length} VLANs Across Network`}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {vlanOverview.globalVlans.map(v=>(
                          <div key={v.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/30 hover:border-violet-500/30 transition-all">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-lg font-bold text-violet-600 dark:text-violet-400">VLAN {v.id}</span>
                              <span className="text-[10px] font-bold bg-violet-500/10 text-violet-500 px-2 py-0.5 rounded-full">{v.switches.length} {isRTL?'سويتش':'switches'}</span>
                            </div>
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-2 truncate">{v.name}</p>
                            <div className="space-y-1">
                              {v.switches.map(s=>(
                                <div key={s.switchId} className="flex items-center justify-between text-xs">
                                  <span className="text-slate-500 truncate">{s.switchName}</span>
                                  <span className="text-slate-400 font-mono">{s.portCount} {isRTL?'بورت':'ports'}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Per-switch VLAN count */}
                    <div className={`${GLASS} p-5`}>
                      <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2">
                        <Server className="w-4 h-4 text-indigo-500"/>{isRTL?'VLANs لكل سويتش':'VLANs per Switch'}
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-[#0A101D]">
                              <th className="px-4 py-3">{isRTL?'السويتش':'Switch'}</th>
                              <th className="px-4 py-3">IP</th>
                              <th className="px-4 py-3">{isRTL?'عدد VLANs':'VLAN Count'}</th>
                              <th className="px-4 py-3">VLANs</th>
                            </tr>
                          </thead>
                          <tbody>
                            {vlanOverview.perSwitch.map(sw=>(
                              <tr key={sw.switchId} className="border-t border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                                <td className="px-4 py-2.5 font-bold text-slate-800 dark:text-slate-200">{sw.switchName}</td>
                                <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{sw.ip}</td>
                                <td className="px-4 py-2.5"><span className="px-2 py-0.5 bg-violet-500/10 text-violet-500 rounded-md text-xs font-bold">{sw.vlans.length}</span></td>
                                <td className="px-4 py-2.5">
                                  <div className="flex flex-wrap gap-1.5">
                                    {sw.vlans.slice(0,12).map(v=>(<span key={v.id} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded text-[10px] font-bold">{v.id}</span>))}
                                    {sw.vlans.length>12&&<span className="text-[10px] text-slate-400">+{sw.vlans.length-12}</span>}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                ):(
                  <div className={`${GLASS} p-16 border-dashed flex flex-col items-center justify-center text-center`}>
                    <Layers className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-4"/>
                    <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">{isRTL?'نظرة عامة على VLANs':'VLAN Overview'}</h3>
                    <p className="text-sm text-slate-500 max-w-md">{isRTL?'اضغط "مسح الكل" لعرض كل VLANs الموجودة على السويتشات':'Click "Scan All" to discover all VLANs across your switches'}</p>
                  </div>
                )}
              </>
            )}

            {/* Per-Switch Mode */}
            {vlanViewMode==='switch'&&(
              <>
                {vlanLoading?(
                  <div className={`${GLASS} p-16 flex flex-col items-center justify-center gap-4`}>
                    <Loader2 className="w-10 h-10 text-violet-500 animate-spin"/>
                    <p className="text-sm font-bold text-slate-500">{isRTL?'جاري قراءة VLANs عبر SNMP...':'Reading VLANs via SNMP...'}</p>
                  </div>
                ):vlanData?(
                  <>
                    {/* VLAN List */}
                    <div className={`${GLASS} p-5`}>
                      <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-violet-500"/>
                        {vlanData.switchName} — {vlanData.vlans.length} VLANs
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {vlanData.vlans.map(v=>(
                          <div key={v.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/30">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-lg font-bold text-violet-600 dark:text-violet-400">VLAN {v.id}</span>
                              <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full">{v.portCount} {isRTL?'بورت':'ports'}</span>
                            </div>
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{v.name}</p>
                            <p className="text-[10px] text-slate-400 mt-1">{v.type}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Port VLAN Assignments */}
                    {Object.keys(vlanData.portVlanMap).length>0&&(
                      <div className={`${GLASS} overflow-hidden`}>
                        <div className="p-5 border-b border-slate-200 dark:border-slate-800">
                          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                            <Network className="w-4 h-4 text-indigo-500"/>{isRTL?'تعيين البورتات':'Port Assignments'}
                            <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded-full">{Object.keys(vlanData.portVlanMap).length} {isRTL?'بورت':'ports'}</span>
                          </h3>
                        </div>
                        <div className="overflow-x-auto max-h-[55vh] overflow-y-auto">
                          <table className="w-full text-sm">
                            <thead className="sticky top-0 z-10">
                              <tr className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-[#0A101D]">
                                <th className="px-4 py-3">{isRTL?'البورت':'Port'}</th>
                                <th className="px-4 py-3">VLAN</th>
                                <th className="px-4 py-3">{isRTL?'النوع':'Mode'}</th>
                                <th className="px-4 py-3">{isRTL?'الحالة':'Status'}</th>
                                <th className="px-4 py-3">{isRTL?'السرعة':'Speed'}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {Object.entries(vlanData.portVlanMap).sort((a,b)=>Number(a[0])-Number(b[0])).map(([ifIdx,p])=>(
                                <tr key={ifIdx} className="border-t border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                                  <td className="px-4 py-2.5 font-mono text-xs font-bold text-slate-800 dark:text-slate-200">{p.ifName}</td>
                                  <td className="px-4 py-2.5"><span className="px-2 py-0.5 bg-violet-500/10 text-violet-500 rounded-md text-xs font-bold">{p.pvid}</span></td>
                                  <td className="px-4 py-2.5"><span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${p.mode==='trunk'?'bg-amber-500/10 text-amber-500':'bg-blue-500/10 text-blue-500'}`}>{p.mode}</span></td>
                                  <td className="px-4 py-2.5"><span className={`w-2 h-2 rounded-full inline-block mr-1.5 ${p.status==='up'?'bg-emerald-500':'bg-slate-400'}`}/><span className="text-xs">{p.status}</span></td>
                                  <td className="px-4 py-2.5 text-xs text-slate-500 font-mono">{p.speedMbps>=1000?`${p.speedMbps/1000}G`:`${p.speedMbps}M`}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </>
                ):(
                  <div className={`${GLASS} p-16 border-dashed flex flex-col items-center justify-center text-center`}>
                    <Layers className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-4"/>
                    <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">{isRTL?'VLANs لسويتش محدد':'Switch VLANs'}</h3>
                    <p className="text-sm text-slate-500 max-w-md">{isRTL?'اختر سويتش واضغط "جلب" لعرض VLANs والبورتات':'Select a switch and click "Fetch" to view VLANs and port assignments'}</p>
                  </div>
                )}
              </>
            )}

          </motion.div>
        )}

        {/* ═══════════════════ TAB: HEALTH & PoE ═════════════════════ */}
        {activeTab==='health'&&(
          <motion.div key="health" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} className="space-y-6 relative z-10">

            {/* Controls */}
            <div className={`${GLASS} p-5`}>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <Cpu className="w-5 h-5 text-cyan-500 shrink-0"/>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">{isRTL?'صحة السويتش والطاقة':'Switch Health & PoE'}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
                  <select value={healthSwitchId||''} onChange={e=>{const v=e.target.value?Number(e.target.value):null;setHealthSwitchId(v);setPoeSwitchId(v);}}
                    className="px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#030712] text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 min-w-[180px]">
                    <option value="">{isRTL?'اختر سويتش...':'Select switch...'}</option>
                    {switches.filter(s=>s.status==='online').map(s=>(<option key={s.id} value={s.id}>{s.name} ({s.ip_address})</option>))}
                  </select>
                  <button onClick={()=>{if(healthSwitchId){fetchSwitchHealth(healthSwitchId);fetchSwitchPoe(healthSwitchId);}}} disabled={!healthSwitchId||healthLoading}
                    className="flex items-center gap-2 px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/20 rounded-xl font-medium text-sm disabled:opacity-50">
                    {healthLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<RefreshCw className="w-4 h-4"/>}
                    {isRTL?'فحص':'Scan'}
                  </button>
                  <button onClick={fetchHealthOverview} disabled={healthOverviewLoading}
                    className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl font-medium text-sm border border-slate-200 dark:border-slate-700 disabled:opacity-50">
                    {healthOverviewLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<Server className="w-4 h-4"/>}
                    {isRTL?'فحص الكل':'Scan All'}
                  </button>
                </div>
              </div>
            </div>

            {/* Health Overview (all switches) */}
            {healthOverview&&healthOverview.length>0&&!healthData&&(
              <div className={`${GLASS} p-5`}>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Server className="w-4 h-4 text-cyan-500"/>{isRTL?'نظرة عامة على صحة السويتشات':'Health Overview'}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {healthOverview.map(h=>{const cpuColor=h.cpu.fiveMin>80?'text-rose-500':h.cpu.fiveMin>50?'text-amber-500':'text-emerald-500';const memPct=h.memory[0]?.pct||0;const memColor=memPct>80?'text-rose-500':memPct>60?'text-amber-500':'text-emerald-500';return(
                    <div key={h.switchId} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/30 hover:border-cyan-500/30 transition-all cursor-pointer" onClick={()=>{setHealthSwitchId(h.switchId);setPoeSwitchId(h.switchId);fetchSwitchHealth(h.switchId);fetchSwitchPoe(h.switchId);}}>
                      <div className="font-bold text-sm text-slate-800 dark:text-slate-200 mb-3">{h.switchName}</div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="text-center"><Cpu className={`w-4 h-4 mx-auto mb-1 ${cpuColor}`}/><div className={`text-lg font-bold ${cpuColor}`}>{h.cpu.fiveMin}%</div><div className="text-[10px] text-slate-400">CPU</div></div>
                        <div className="text-center"><Database className={`w-4 h-4 mx-auto mb-1 ${memColor}`}/><div className={`text-lg font-bold ${memColor}`}>{memPct}%</div><div className="text-[10px] text-slate-400">MEM</div></div>
                        <div className="text-center"><Thermometer className={`w-4 h-4 mx-auto mb-1 ${h.temperature[0]?.state==='normal'?'text-emerald-500':'text-rose-500'}`}/><div className="text-lg font-bold text-slate-700 dark:text-slate-200">{h.temperature[0]?.value||'—'}°</div><div className="text-[10px] text-slate-400">TEMP</div></div>
                      </div>
                      {h.fans.length>0&&<div className="flex gap-1.5 mt-3 flex-wrap">{h.fans.map((f,i)=>(<span key={i} className={`px-2 py-0.5 rounded text-[10px] font-bold ${f.state==='normal'?'bg-emerald-500/10 text-emerald-500':'bg-rose-500/10 text-rose-500'}`}>{f.descr}</span>))}</div>}
                    </div>
                  );})}
                </div>
              </div>
            )}

            {/* Loading */}
            {(healthLoading||poeLoading)&&(
              <div className={`${GLASS} p-16 flex flex-col items-center justify-center gap-4`}>
                <Loader2 className="w-10 h-10 text-cyan-500 animate-spin"/>
                <p className="text-sm font-bold text-slate-500">{isRTL?'جاري فحص السويتش...':'Scanning switch...'}</p>
              </div>
            )}

            {/* Per-switch Health details */}
            {healthData&&!healthLoading&&(
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* CPU & Memory */}
                <div className={`${GLASS} p-5`}>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Cpu className="w-4 h-4 text-cyan-500"/>{healthData.switchName} — CPU & Memory</h3>
                  <div className="space-y-4">
                    {/* CPU gauges */}
                    <div className="grid grid-cols-2 gap-4">
                      {[{label:'1 min',val:healthData.cpu.oneMin},{label:'5 min',val:healthData.cpu.fiveMin}].map(c=>{const color=c.val>80?'bg-rose-500':c.val>50?'bg-amber-500':'bg-emerald-500';return(
                        <div key={c.label} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800">
                          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-slate-500">CPU ({c.label})</span><span className="text-lg font-bold text-slate-800 dark:text-slate-200">{c.val}%</span></div>
                          <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"><div className={`h-full ${color} rounded-full transition-all`} style={{width:`${c.val}%`}}/></div>
                        </div>
                      );})}
                    </div>
                    {/* Memory pools */}
                    {healthData.memory.map((m,i)=>{const color=m.pct>80?'bg-rose-500':m.pct>60?'bg-amber-500':'bg-emerald-500';return(
                      <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-slate-500">{m.name}</span><span className="text-sm font-bold text-slate-800 dark:text-slate-200">{m.pct}% <span className="text-[10px] text-slate-400 font-normal">({(m.used/1048576).toFixed(0)}MB / {(m.total/1048576).toFixed(0)}MB)</span></span></div>
                        <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"><div className={`h-full ${color} rounded-full transition-all`} style={{width:`${m.pct}%`}}/></div>
                      </div>
                    );})}
                  </div>
                </div>

                {/* Temperature / Fans / Power */}
                <div className={`${GLASS} p-5`}>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Thermometer className="w-4 h-4 text-orange-500"/>{isRTL?'البيئة':'Environment'}</h3>
                  <div className="space-y-4">
                    {/* Temp sensors */}
                    {healthData.temperature.length>0?(healthData.temperature.map((t,i)=>{const pct=t.threshold>0?Math.round(t.value/t.threshold*100):0;const color=t.state==='critical'?'bg-rose-500':t.state==='warning'?'bg-amber-500':'bg-emerald-500';return(
                      <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-slate-500">{t.descr}</span><span className="text-lg font-bold text-slate-800 dark:text-slate-200">{t.value}°C <span className="text-[10px] text-slate-400">/ {t.threshold}°C</span></span></div>
                        <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"><div className={`h-full ${color} rounded-full transition-all`} style={{width:`${Math.min(pct,100)}%`}}/></div>
                        <div className="mt-1 text-[10px] font-bold"><span className={`px-2 py-0.5 rounded ${t.state==='normal'?'bg-emerald-500/10 text-emerald-500':'bg-rose-500/10 text-rose-500'}`}>{t.state}</span></div>
                      </div>
                    );})):(<div className="text-sm text-slate-400 text-center py-4">{isRTL?'لا توجد بيانات حرارة':'No temperature data'}</div>)}
                    {/* Fans & PSU */}
                    <div className="grid grid-cols-2 gap-3">
                      {healthData.fans.map((f,i)=>(<div key={`f${i}`} className={`p-3 rounded-xl border text-center ${f.state==='normal'?'bg-emerald-500/5 border-emerald-500/20':'bg-rose-500/5 border-rose-500/20'}`}><Fan className={`w-5 h-5 mx-auto mb-1 ${f.state==='normal'?'text-emerald-500':'text-rose-500'}`}/><div className="text-[10px] font-bold text-slate-600 dark:text-slate-300 truncate">{f.descr}</div><div className={`text-[10px] font-bold ${f.state==='normal'?'text-emerald-500':'text-rose-500'}`}>{f.state}</div></div>))}
                      {healthData.power.map((p,i)=>(<div key={`p${i}`} className={`p-3 rounded-xl border text-center ${p.state==='normal'?'bg-emerald-500/5 border-emerald-500/20':'bg-rose-500/5 border-rose-500/20'}`}><Zap className={`w-5 h-5 mx-auto mb-1 ${p.state==='normal'?'text-emerald-500':'text-rose-500'}`}/><div className="text-[10px] font-bold text-slate-600 dark:text-slate-300 truncate">{p.descr}</div><div className={`text-[10px] font-bold ${p.state==='normal'?'text-emerald-500':'text-rose-500'}`}>{p.state}</div></div>))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PoE Section */}
            {poeData&&!poeLoading&&(
              <div className={`${GLASS} p-5`}>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><BatteryCharging className="w-4 h-4 text-green-500"/>PoE — {poeData.switchName}</h3>
                {!poeData.supported?(
                  <div className="text-center py-8 text-slate-400"><BatteryCharging className="w-10 h-10 mx-auto mb-3 opacity-40"/><p className="text-sm font-bold">{isRTL?'هذا السويتش لا يدعم PoE':'This switch does not support PoE'}</p></div>
                ):(
                  <div className="space-y-4">
                    {/* PSE Modules */}
                    {poeData.modules.length>0&&(
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {poeData.modules.map(m=>{const pct=m.nominalWatts>0?Math.round(m.usedWatts/m.nominalWatts*100):0;const color=pct>80?'bg-rose-500':pct>60?'bg-amber-500':'bg-emerald-500';return(
                          <div key={m.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-slate-500">PSE Module {m.id}</span><span className={`px-2 py-0.5 rounded text-[10px] font-bold ${m.status==='on'?'bg-emerald-500/10 text-emerald-500':'bg-rose-500/10 text-rose-500'}`}>{m.status}</span></div>
                            <div className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-1">{m.usedWatts}W <span className="text-xs text-slate-400 font-normal">/ {m.nominalWatts}W</span></div>
                            <div className="h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"><div className={`h-full ${color} rounded-full transition-all`} style={{width:`${Math.min(pct,100)}%`}}/></div>
                            <div className="text-right text-[10px] text-slate-400 mt-1">{pct}%</div>
                          </div>
                        );})}
                      </div>
                    )}
                    {/* PoE Ports */}
                    {poeData.ports.length>0&&(
                      <div className="overflow-x-auto max-h-[40vh] overflow-y-auto">
                        <table className="w-full text-sm">
                          <thead className="sticky top-0 z-10">
                            <tr className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-[#0A101D]">
                              <th className="px-4 py-3">{isRTL?'البورت':'Port'}</th>
                              <th className="px-4 py-3">{isRTL?'الحالة':'Status'}</th>
                              <th className="px-4 py-3">{isRTL?'الطاقة':'Power'}</th>
                              <th className="px-4 py-3">Max</th>
                              <th className="px-4 py-3">Class</th>
                            </tr>
                          </thead>
                          <tbody>
                            {poeData.ports.filter(p=>p.enabled||p.status==='delivering').map((p,i)=>(
                              <tr key={i} className="border-t border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                                <td className="px-4 py-2 font-mono text-xs font-bold text-slate-800 dark:text-slate-200">{p.ifName}</td>
                                <td className="px-4 py-2"><span className={`px-2 py-0.5 rounded text-[10px] font-bold ${p.status==='delivering'?'bg-emerald-500/10 text-emerald-500':p.status==='searching'?'bg-amber-500/10 text-amber-500':'bg-slate-500/10 text-slate-400'}`}>{p.status}</span></td>
                                <td className="px-4 py-2 text-xs font-bold">{p.powerMw>0?`${(p.powerMw/1000).toFixed(1)}W`:'—'}</td>
                                <td className="px-4 py-2 text-xs text-slate-500">{p.maxPowerMw>0?`${(p.maxPowerMw/1000).toFixed(1)}W`:'—'}</td>
                                <td className="px-4 py-2 text-xs text-slate-400">{p.classNum>0?p.classNum:'—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Empty state */}
            {!healthData&&!poeData&&!healthLoading&&!poeLoading&&!healthOverview&&(
              <div className={`${GLASS} p-16 border-dashed flex flex-col items-center justify-center text-center`}>
                <Cpu className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-4"/>
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">{isRTL?'صحة السويتش والطاقة':'Switch Health & PoE'}</h3>
                <p className="text-sm text-slate-500 max-w-md">{isRTL?'اختر سويتش واضغط "فحص" لعرض CPU والذاكرة والحرارة و PoE، أو اضغط "فحص الكل" لنظرة عامة':'Select a switch and click "Scan" for CPU, memory, temperature & PoE, or "Scan All" for an overview'}</p>
              </div>
            )}

          </motion.div>
        )}

        {/* ═══════════════════ TAB: STP ═════════════════════════════════ */}
        {activeTab==='stp'&&(
          <motion.div key="stp" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} className="space-y-6 relative z-10">

            {/* Controls */}
            <div className={`${GLASS} p-5`}>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <GitMerge className="w-5 h-5 text-violet-500 shrink-0"/>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">{isRTL?'بروتوكول الشجرة الممتدة (STP)':'Spanning Tree Protocol (STP)'}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
                  <select value={stpSwitchId||''} onChange={e=>setStpSwitchId(e.target.value?Number(e.target.value):null)}
                    className="px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#030712] text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50 min-w-[180px]">
                    <option value="">{isRTL?'اختر سويتش...':'Select switch...'}</option>
                    {switches.filter(s=>s.status==='online').map(s=>(<option key={s.id} value={s.id}>{s.name} ({s.ip_address})</option>))}
                  </select>
                  <button onClick={()=>{if(stpSwitchId)fetchSwitchStp(stpSwitchId);}} disabled={!stpSwitchId||stpLoading}
                    className="flex items-center gap-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-500/20 rounded-xl font-medium text-sm disabled:opacity-50">
                    {stpLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<RefreshCw className="w-4 h-4"/>}
                    {isRTL?'جلب':'Fetch'}
                  </button>
                </div>
              </div>
            </div>

            {/* Loading */}
            {stpLoading&&(
              <div className={`${GLASS} p-16 flex flex-col items-center justify-center gap-4`}>
                <Loader2 className="w-10 h-10 text-violet-500 animate-spin"/>
                <p className="text-sm font-bold text-slate-500">{isRTL?'جاري جلب بيانات STP...':'Fetching STP data...'}</p>
              </div>
            )}

            {/* STP Data */}
            {stpData&&!stpLoading&&(
              <>
                {/* Bridge Info Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Root Bridge */}
                  <div className={`${GLASS} p-4`}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className={`p-2 rounded-lg ${stpData.isRoot?'bg-amber-500/10':'bg-violet-500/10'}`}>
                        <GitMerge className={`w-4 h-4 ${stpData.isRoot?'text-amber-500':'text-violet-500'}`}/>
                      </div>
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{isRTL?'جسر الجذر':'Root Bridge'}</span>
                    </div>
                    {stpData.isRoot?(
                      <div className="flex items-center gap-2"><span className="px-2 py-1 rounded-lg bg-amber-500/10 text-amber-500 text-xs font-bold border border-amber-500/20">{isRTL?'هذا السويتش':'This Switch'}</span></div>
                    ):(
                      <p className="text-xs font-mono text-slate-700 dark:text-slate-300 break-all">{stpData.designatedRoot}</p>
                    )}
                    <p className="text-[10px] text-slate-400 mt-2">{isRTL?'الأولوية':'Priority'}: {stpData.rootPriority}</p>
                  </div>

                  {/* Bridge Priority */}
                  <div className={`${GLASS} p-4`}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="p-2 rounded-lg bg-blue-500/10"><Layers className="w-4 h-4 text-blue-500"/></div>
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{isRTL?'أولوية الجسر':'Bridge Priority'}</span>
                    </div>
                    <p className="text-2xl font-black text-slate-800 dark:text-white font-mono">{stpData.priority}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{isRTL?'البروتوكول':'Protocol'}: {stpData.protocol}</p>
                  </div>

                  {/* Root Cost & Port */}
                  <div className={`${GLASS} p-4`}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="p-2 rounded-lg bg-emerald-500/10"><ArrowRight className="w-4 h-4 text-emerald-500"/></div>
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{isRTL?'تكلفة الجذر':'Root Cost'}</span>
                    </div>
                    <p className="text-2xl font-black text-slate-800 dark:text-white font-mono">{stpData.rootCost}</p>
                    {stpData.rootPort>0&&<p className="text-[10px] text-slate-400 mt-1">{isRTL?'بورت الجذر':'Root Port'}: Bridge Port {stpData.rootPort}</p>}
                  </div>

                  {/* Topology Changes */}
                  <div className={`${GLASS} p-4`}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className={`p-2 rounded-lg ${stpData.topChanges>10?'bg-amber-500/10':'bg-slate-500/10'}`}>
                        <AlertTriangle className={`w-4 h-4 ${stpData.topChanges>10?'text-amber-500':'text-slate-400'}`}/>
                      </div>
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{isRTL?'تغييرات التوبولوجي':'Topology Changes'}</span>
                    </div>
                    <p className="text-2xl font-black text-slate-800 dark:text-white font-mono">{stpData.topChanges}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{isRTL?'آخر تغيير منذ':'Last change'}: {stpData.timeSinceChange>86400?`${Math.floor(stpData.timeSinceChange/86400)}d`:stpData.timeSinceChange>3600?`${Math.floor(stpData.timeSinceChange/3600)}h`:`${Math.floor(stpData.timeSinceChange/60)}m`}</p>
                  </div>
                </div>

                {/* Port Role Summary */}
                {stpData.ports.length>0&&(
                  <div className={`${GLASS} p-5`}>
                    <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2"><Layers className="w-4 h-4 text-violet-500"/>{isRTL?'ملخص أدوار البورتات':'Port Role Summary'}</h3>
                    <div className="flex flex-wrap gap-3 mb-4">
                      {[
                        {role:'forwarding',label:isRTL?'تمرير':'Forwarding',color:'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'},
                        {role:'blocking',label:isRTL?'حظر':'Blocking',color:'bg-amber-500/10 text-amber-500 border-amber-500/20'},
                        {role:'listening',label:isRTL?'استماع':'Listening',color:'bg-blue-500/10 text-blue-500 border-blue-500/20'},
                        {role:'learning',label:isRTL?'تعلم':'Learning',color:'bg-cyan-500/10 text-cyan-500 border-cyan-500/20'},
                        {role:'disabled',label:isRTL?'معطل':'Disabled',color:'bg-slate-500/10 text-slate-400 border-slate-500/20'},
                      ].map(r=>{const count=stpData.ports.filter(p=>p.state===r.role).length;return count>0&&(
                        <span key={r.role} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${r.color}`}>{r.label}: {count}</span>
                      );})}
                    </div>

                    {/* Port Table */}
                    <div className="overflow-x-auto max-h-[50vh] overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="sticky top-0 z-10">
                          <tr className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-[#0A101D]">
                            <th className="px-4 py-3">{isRTL?'البورت':'Port'}</th>
                            <th className="px-4 py-3">{isRTL?'الحالة':'State'}</th>
                            <th className="px-4 py-3">{isRTL?'الدور':'Role'}</th>
                            <th className="px-4 py-3">{isRTL?'الأولوية':'Priority'}</th>
                            <th className="px-4 py-3">{isRTL?'التكلفة':'Cost'}</th>
                            <th className="px-4 py-3">{isRTL?'الجسر المعين':'Designated Bridge'}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stpData.ports.filter(p=>p.state!=='disabled').map((p,i)=>{
                            const stateColor=p.state==='forwarding'?'bg-emerald-500/10 text-emerald-500':p.state==='blocking'?'bg-amber-500/10 text-amber-500':p.state==='listening'?'bg-blue-500/10 text-blue-500':p.state==='learning'?'bg-cyan-500/10 text-cyan-500':'bg-slate-500/10 text-slate-400';
                            const roleColor=p.role==='root'?'bg-amber-500/10 text-amber-500 border-amber-500/20':p.role==='designated'?'bg-emerald-500/10 text-emerald-500 border-emerald-500/20':p.role==='alternate'?'bg-rose-500/10 text-rose-400 border-rose-500/20':'bg-slate-500/10 text-slate-400 border-slate-500/20';
                            return(
                            <tr key={i} className="border-t border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                              <td className="px-4 py-2.5 font-mono text-xs font-bold text-slate-800 dark:text-slate-200">{p.ifName||`bp${p.bridgePort}`}</td>
                              <td className="px-4 py-2.5"><span className={`px-2 py-0.5 rounded text-[10px] font-bold ${stateColor}`}>{p.state}</span></td>
                              <td className="px-4 py-2.5"><span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${roleColor}`}>{p.role}</span></td>
                              <td className="px-4 py-2.5 text-xs font-mono text-slate-500">{p.priority}</td>
                              <td className="px-4 py-2.5 text-xs font-mono text-slate-500">{p.pathCost}</td>
                              <td className="px-4 py-2.5 text-xs font-mono text-slate-400">{p.designatedBridge}</td>
                            </tr>);
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Empty state */}
            {!stpData&&!stpLoading&&(
              <div className={`${GLASS} p-16 border-dashed flex flex-col items-center justify-center text-center`}>
                <GitMerge className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-4"/>
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">{isRTL?'بروتوكول الشجرة الممتدة':'Spanning Tree Protocol'}</h3>
                <p className="text-sm text-slate-500 max-w-md">{isRTL?'اختر سويتش واضغط "جلب" لعرض حالة STP والأدوار':'Select a switch and click "Fetch" to view STP status, port roles, and topology changes'}</p>
              </div>
            )}

          </motion.div>
        )}

        {/* ═══════════════════ TAB: PORT UTILIZATION REPORT ═════════════ */}
        {activeTab==='portutil'&&(
          <motion.div key="portutil" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} className="space-y-6 relative z-10">

            {/* Controls */}
            <div className={`${GLASS} p-5`}>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <Activity className="w-5 h-5 text-teal-500 shrink-0"/>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">{isRTL?'تقرير استخدام البورتات':'Port Utilization Report'}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
                  <select value={portUtilFilter} onChange={e=>setPortUtilFilter(e.target.value)}
                    className="px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#030712] text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/50">
                    <option value="all">{isRTL?'الكل':'All'}</option>
                    {[...new Set(switches.map(s=>s.group_name).filter(Boolean))].map(g=>(<option key={g} value={g}>{g}</option>))}
                  </select>
                  <button onClick={fetchPortUtil} disabled={portUtilLoading}
                    className="flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-500 text-white shadow-lg shadow-teal-500/20 rounded-xl font-medium text-sm disabled:opacity-50">
                    {portUtilLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<RefreshCw className="w-4 h-4"/>}
                    {isRTL?'تحديث التقرير':'Generate Report'}
                  </button>
                </div>
              </div>
            </div>

            {/* Loading */}
            {portUtilLoading&&(
              <div className={`${GLASS} p-16 flex flex-col items-center justify-center gap-4`}>
                <Loader2 className="w-10 h-10 text-teal-500 animate-spin"/>
                <p className="text-sm font-bold text-slate-500">{isRTL?'جاري تحليل البورتات...':'Analyzing ports...'}</p>
              </div>
            )}

            {/* Report Data */}
            {portUtilData&&!portUtilLoading&&(
              <>
                {/* Global KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    {l:isRTL?'إجمالي البورتات':'Total Ports',v:portUtilData.summary.total,icon:Layers,color:'text-blue-500',bg:'bg-blue-500/10'},
                    {l:isRTL?'نشطة':'Active',v:portUtilData.summary.up,icon:Zap,color:'text-emerald-500',bg:'bg-emerald-500/10'},
                    {l:isRTL?'غير مستخدمة':'Unused',v:portUtilData.unused.length,icon:XCircle,color:'text-slate-400',bg:'bg-slate-500/10'},
                    {l:isRTL?'نسبة الاستخدام':'Utilization',v:`${portUtilData.summary.utilPct}%`,icon:Activity,color:'text-teal-500',bg:'bg-teal-500/10'},
                  ].map((k,i)=>(
                    <div key={i} className={`${GLASS} p-4 flex items-center gap-3`}>
                      <div className={`p-2.5 rounded-xl ${k.bg}`}><k.icon className={`w-5 h-5 ${k.color}`}/></div>
                      <div><p className="text-[11px] font-medium text-slate-500">{k.l}</p><h3 className="text-xl font-bold font-mono">{k.v}</h3></div>
                    </div>
                  ))}
                </div>

                {/* Per-Switch Utilization */}
                <div className={`${GLASS} p-5`}>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Server className="w-4 h-4 text-teal-500"/>{isRTL?'استخدام البورتات لكل سويتش':'Port Utilization per Switch'}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {portUtilData.perSwitch.filter(s=>portUtilFilter==='all'||s.group===portUtilFilter).map(s=>{const pct=s.total>0?Math.round(s.up/s.total*100):0;const barColor=pct>80?'bg-emerald-500':pct>50?'bg-blue-500':pct>20?'bg-amber-500':'bg-slate-500';return(
                      <div key={s.switchId} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/30">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{s.switchName}</span>
                          <span className="text-xs font-mono text-slate-400">{s.group}</span>
                        </div>
                        <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden mb-2">
                          <div className={`h-full ${barColor} rounded-full transition-all`} style={{width:`${pct}%`}}/>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                          <span>{isRTL?'نشط':'Up'}: <b className="text-slate-700 dark:text-slate-200">{s.up}</b>/{s.total}</span>
                          <span className="font-bold">{pct}%</span>
                        </div>
                        <div className="flex gap-2 mt-2 text-[10px]">
                          {s.unused>0&&<span className="px-1.5 py-0.5 rounded bg-slate-500/10 text-slate-400">{isRTL?`${s.unused} غير مستخدم`:`${s.unused} unused`}</span>}
                          {s.highTraffic>0&&<span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500">{isRTL?`${s.highTraffic} عالي`:`${s.highTraffic} high`}</span>}
                          {s.withErrors>0&&<span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400">{isRTL?`${s.withErrors} أخطاء`:`${s.withErrors} errors`}</span>}
                        </div>
                      </div>
                    );})}
                  </div>
                </div>

                {/* Top Traffic Ports */}
                {portUtilData.topTraffic.length>0&&(
                  <div className={`${GLASS} p-5`}>
                    <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><ArrowUpRight className="w-4 h-4 text-indigo-500"/>{isRTL?'البورتات الأعلى ترافيك':'Top Traffic Ports'}</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead><tr className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-[#0A101D]">
                          <th className="px-4 py-3">{isRTL?'السويتش':'Switch'}</th>
                          <th className="px-4 py-3">{isRTL?'البورت':'Port'}</th>
                          <th className="px-4 py-3">{isRTL?'السرعة':'Speed'}</th>
                          <th className="px-4 py-3">{isRTL?'وارد':'RX'}</th>
                          <th className="px-4 py-3">{isRTL?'صادر':'TX'}</th>
                          <th className="px-4 py-3">{isRTL?'المجموع':'Total'}</th>
                        </tr></thead>
                        <tbody>{portUtilData.topTraffic.filter(p=>portUtilFilter==='all'||p.group_name===portUtilFilter).map((p,i)=>(
                          <tr key={i} className="border-t border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                            <td className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300">{p.switch_name}</td>
                            <td className="px-4 py-2 font-mono text-xs font-bold text-slate-800 dark:text-slate-200">{p.if_name}</td>
                            <td className="px-4 py-2 text-xs text-slate-500">{p.if_speed_mbps>=1000?`${p.if_speed_mbps/1000}G`:`${p.if_speed_mbps}M`}</td>
                            <td className="px-4 py-2 text-xs font-mono text-emerald-500">{fmtTraffic(p.in_octets)}</td>
                            <td className="px-4 py-2 text-xs font-mono text-indigo-400">{fmtTraffic(p.out_octets)}</td>
                            <td className="px-4 py-2 text-xs font-mono font-bold text-slate-700 dark:text-slate-200">{fmtTraffic(p.totalOctets)}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Unused Ports (Capacity Planning) */}
                {portUtilData.unused.length>0&&(
                  <div className={`${GLASS} p-5`}>
                    <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><XCircle className="w-4 h-4 text-slate-400"/>{isRTL?'بورتات غير مستخدمة (Capacity Planning)':'Unused Ports (Capacity Planning)'}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {Object.entries(portUtilData.unused.filter(p=>portUtilFilter==='all'||p.group_name===portUtilFilter).reduce((acc,p)=>{acc[p.switch_name]=(acc[p.switch_name]||0)+1;return acc;},{})).map(([sw,cnt])=>(
                        <div key={sw} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/30">
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">{sw}</span>
                          <span className="px-2 py-0.5 rounded-lg bg-slate-500/10 text-slate-500 text-xs font-bold">{cnt} {isRTL?'بورت':'ports'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Error Ports */}
                {portUtilData.errorPorts.length>0&&(
                  <div className={`${GLASS} p-5`}>
                    <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500"/>{isRTL?'بورتات بها أخطاء':'Ports with Errors'}</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead><tr className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-[#0A101D]">
                          <th className="px-4 py-3">{isRTL?'السويتش':'Switch'}</th>
                          <th className="px-4 py-3">{isRTL?'البورت':'Port'}</th>
                          <th className="px-4 py-3">{isRTL?'أخطاء وارد':'RX Errors'}</th>
                          <th className="px-4 py-3">{isRTL?'أخطاء صادر':'TX Errors'}</th>
                          <th className="px-4 py-3">{isRTL?'المجموع':'Total'}</th>
                        </tr></thead>
                        <tbody>{portUtilData.errorPorts.filter(p=>portUtilFilter==='all'||p.group_name===portUtilFilter).map((p,i)=>(
                          <tr key={i} className="border-t border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                            <td className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300">{p.switch_name}</td>
                            <td className="px-4 py-2 font-mono text-xs font-bold text-slate-800 dark:text-slate-200">{p.if_name}</td>
                            <td className="px-4 py-2 text-xs font-mono text-amber-500">{Number(p.in_errors).toLocaleString()}</td>
                            <td className="px-4 py-2 text-xs font-mono text-amber-500">{Number(p.out_errors).toLocaleString()}</td>
                            <td className="px-4 py-2 text-xs font-mono font-bold text-rose-400">{p.totalErrors.toLocaleString()}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Empty state */}
            {!portUtilData&&!portUtilLoading&&(
              <div className={`${GLASS} p-16 border-dashed flex flex-col items-center justify-center text-center`}>
                <Activity className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-4"/>
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">{isRTL?'تقرير استخدام البورتات':'Port Utilization Report'}</h3>
                <p className="text-sm text-slate-500 max-w-md">{isRTL?'اضغط "تحديث التقرير" لتحليل استخدام جميع البورتات':'Click "Generate Report" to analyze port utilization across all switches'}</p>
              </div>
            )}

          </motion.div>
        )}

        {/* ═══════════════════ TAB: AVAILABILITY ═══════════════════════ */}
        {activeTab==='avail'&&(
          <motion.div key="avail" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} className="space-y-6 relative z-10">

            {/* Controls */}
            <div className={`${GLASS} p-5`}>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-sky-500 shrink-0"/>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">{isRTL?'تقرير التوافر':'Availability Report'}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
                  <select value={availDays} onChange={e=>{const d=Number(e.target.value);setAvailDays(d);}}
                    className="px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#030712] text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/50">
                    <option value={7}>{isRTL?'آخر 7 أيام':'Last 7 Days'}</option>
                    <option value={30}>{isRTL?'آخر 30 يوم':'Last 30 Days'}</option>
                    <option value={90}>{isRTL?'آخر 90 يوم':'Last 90 Days'}</option>
                  </select>
                  <button onClick={()=>fetchAvailability(availDays)} disabled={availLoading}
                    className="flex items-center gap-2 px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-500/20 rounded-xl font-medium text-sm disabled:opacity-50">
                    {availLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<RefreshCw className="w-4 h-4"/>}
                    {isRTL?'تحديث':'Generate'}
                  </button>
                </div>
              </div>
            </div>

            {/* Loading */}
            {availLoading&&(
              <div className={`${GLASS} p-16 flex flex-col items-center justify-center gap-4`}>
                <Loader2 className="w-10 h-10 text-sky-500 animate-spin"/>
                <p className="text-sm font-bold text-slate-500">{isRTL?'جاري حساب التوافر...':'Calculating availability...'}</p>
              </div>
            )}

            {/* Availability Data */}
            {availData&&!availLoading&&(
              <>
                {/* Summary KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div className={`${GLASS} p-4 flex items-center gap-3`}>
                    <div className="p-2.5 rounded-xl bg-emerald-500/10"><CheckCircle2 className="w-5 h-5 text-emerald-500"/></div>
                    <div><p className="text-[11px] font-medium text-slate-500">{isRTL?'متوسط التوافر':'Avg Uptime'}</p><h3 className="text-xl font-bold font-mono">{availData.summary.avgUptime}%</h3></div>
                  </div>
                  <div className={`${GLASS} p-4 flex items-center gap-3`}>
                    <div className="p-2.5 rounded-xl bg-rose-500/10"><XCircle className="w-5 h-5 text-rose-500"/></div>
                    <div><p className="text-[11px] font-medium text-slate-500">{isRTL?'إجمالي الانقطاعات':'Total Outages'}</p><h3 className="text-xl font-bold font-mono">{availData.summary.totalOutages}</h3></div>
                  </div>
                  <div className={`${GLASS} p-4 flex items-center gap-3`}>
                    <div className="p-2.5 rounded-xl bg-blue-500/10"><Server className="w-5 h-5 text-blue-500"/></div>
                    <div><p className="text-[11px] font-medium text-slate-500">{isRTL?'الفترة':'Period'}</p><h3 className="text-xl font-bold font-mono">{availData.days} {isRTL?'يوم':'days'}</h3></div>
                  </div>
                </div>

                {/* Per-Switch Availability */}
                <div className={`${GLASS} p-5`}>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Clock className="w-4 h-4 text-sky-500"/>{isRTL?'توافر كل سويتش':'Per-Switch Availability'}</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-[#0A101D]">
                        <th className="px-4 py-3">{isRTL?'السويتش':'Switch'}</th>
                        <th className="px-4 py-3">{isRTL?'المجموعة':'Group'}</th>
                        <th className="px-4 py-3">{isRTL?'الحالة':'Status'}</th>
                        <th className="px-4 py-3">{isRTL?'التوافر':'Uptime %'}</th>
                        <th className="px-4 py-3">{isRTL?'وقت التوقف':'Downtime'}</th>
                        <th className="px-4 py-3">{isRTL?'الانقطاعات':'Outages'}</th>
                        <th className="px-4 py-3">MTTR</th>
                      </tr></thead>
                      <tbody>{availData.perSwitch.map((s,i)=>{
                        const upColor=s.uptimePct>=99.9?'text-emerald-500':s.uptimePct>=99?'text-amber-500':'text-rose-500';
                        const barColor=s.uptimePct>=99.9?'bg-emerald-500':s.uptimePct>=99?'bg-amber-500':'bg-rose-500';
                        return(
                        <tr key={i} className="border-t border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                          <td className="px-4 py-2.5"><div className="font-bold text-xs text-slate-800 dark:text-slate-200">{s.switchName}</div><div className="text-[10px] text-slate-400 font-mono">{s.ip}</div></td>
                          <td className="px-4 py-2.5 text-xs text-slate-500">{s.group}</td>
                          <td className="px-4 py-2.5"><span className={`px-2 py-0.5 rounded text-[10px] font-bold ${s.status==='online'?'bg-emerald-500/10 text-emerald-500':'bg-rose-500/10 text-rose-400'}`}>{s.status}</span></td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"><div className={`h-full ${barColor} rounded-full`} style={{width:`${s.uptimePct}%`}}/></div>
                              <span className={`text-xs font-bold font-mono ${upColor}`}>{s.uptimePct}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-xs font-mono text-slate-500">{s.downtimeMinutes>60?`${Math.floor(s.downtimeMinutes/60)}h ${s.downtimeMinutes%60}m`:`${s.downtimeMinutes}m`}</td>
                          <td className="px-4 py-2.5 text-xs font-bold text-center">{s.outageCount>0?<span className="text-rose-400">{s.outageCount}</span>:<span className="text-slate-400">0</span>}</td>
                          <td className="px-4 py-2.5 text-xs font-mono text-slate-500">{s.mttrMinutes>0?`${s.mttrMinutes}m`:'—'}</td>
                        </tr>);
                      })}</tbody>
                    </table>
                  </div>
                </div>

                {/* Timeline chart */}
                {availData.timeline.length>0&&(
                  <div className={`${GLASS} p-5`}>
                    <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Activity className="w-4 h-4 text-sky-500"/>{isRTL?'الجدول الزمني للانقطاعات':'Outage Timeline'}</h3>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={availData.timeline.map(t=>({hour:new Date(t.hour).toLocaleDateString([],{month:'short',day:'numeric'}),offline:t.offline_events,online:t.online_events}))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155"/>
                        <XAxis dataKey="hour" tick={{fill:'#94a3b8',fontSize:10}}/>
                        <YAxis tick={{fill:'#94a3b8',fontSize:10}} allowDecimals={false}/>
                        <Tooltip content={<ChartTip/>}/>
                        <Bar dataKey="offline" name={isRTL?'انقطاع':'Offline'} fill="#ef4444" radius={[2,2,0,0]} barSize={12}/>
                        <Bar dataKey="online" name={isRTL?'استعادة':'Online'} fill="#10b981" radius={[2,2,0,0]} barSize={12}/>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </>
            )}

            {/* Empty state */}
            {!availData&&!availLoading&&(
              <div className={`${GLASS} p-16 border-dashed flex flex-col items-center justify-center text-center`}>
                <Clock className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-4"/>
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">{isRTL?'تقرير التوافر':'Availability Report'}</h3>
                <p className="text-sm text-slate-500 max-w-md">{isRTL?'اضغط "تحديث" لحساب نسبة التوافر ووقت التوقف لكل سويتش':'Click "Generate" to calculate uptime percentage, downtime, and MTTR for all switches'}</p>
              </div>
            )}

          </motion.div>
        )}

        {/* ═══════════════════ TAB: PORT SECURITY ═══════════════════════ */}
        {activeTab==='portsec'&&(
          <motion.div key="portsec" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} className="space-y-6 relative z-10">

            {/* Controls */}
            <div className={`${GLASS} p-5`}>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-rose-500 shrink-0"/>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">{isRTL?'مراقبة أمان البورتات':'Port Security Monitoring'}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
                  <select value={portSecSwitchId||''} onChange={e=>setPortSecSwitchId(e.target.value?Number(e.target.value):null)}
                    className="px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#030712] text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/50 min-w-[180px]">
                    <option value="">{isRTL?'اختر سويتش...':'Select switch...'}</option>
                    {switches.filter(s=>s.status==='online').map(s=>(<option key={s.id} value={s.id}>{s.name} ({s.ip_address})</option>))}
                  </select>
                  <button onClick={()=>{if(portSecSwitchId)fetchPortSecurity(portSecSwitchId);}} disabled={!portSecSwitchId||portSecLoading}
                    className="flex items-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-500/20 rounded-xl font-medium text-sm disabled:opacity-50">
                    {portSecLoading?<Loader2 className="w-4 h-4 animate-spin"/>:<RefreshCw className="w-4 h-4"/>}
                    {isRTL?'فحص':'Scan'}
                  </button>
                </div>
              </div>
            </div>

            {/* Loading */}
            {portSecLoading&&(
              <div className={`${GLASS} p-16 flex flex-col items-center justify-center gap-4`}>
                <Loader2 className="w-10 h-10 text-rose-500 animate-spin"/>
                <p className="text-sm font-bold text-slate-500">{isRTL?'جاري فحص أمان البورتات...':'Scanning port security...'}</p>
              </div>
            )}

            {/* Port Security Data */}
            {portSecData&&!portSecLoading&&(
              <>
                {!portSecData.supported?(
                  <div className={`${GLASS} p-8 text-center`}>
                    <Shield className="w-12 h-12 text-slate-400 mx-auto mb-3"/>
                    <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">{isRTL?'غير مدعوم':'Not Supported'}</h3>
                    <p className="text-sm text-slate-500">{isRTL?'هذا السويتش لا يدعم CISCO-PORT-SECURITY-MIB أو لا يوجد port security مفعل':'This switch does not support CISCO-PORT-SECURITY-MIB or no port security is configured'}</p>
                  </div>
                ):(
                  <>
                    {/* KPIs */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      {[
                        {l:isRTL?'بورتات محمية':'Secured Ports',v:portSecData.ports.filter(p=>p.enabled).length,icon:Shield,color:'text-emerald-500',bg:'bg-emerald-500/10'},
                        {l:isRTL?'انتهاكات':'Violations',v:portSecData.ports.reduce((s,p)=>s+p.violationCount,0),icon:AlertTriangle,color:'text-rose-500',bg:'bg-rose-500/10'},
                        {l:isRTL?'بورتات مغلقة':'Shutdown',v:portSecData.ports.filter(p=>p.status==='shutdown').length,icon:XCircle,color:'text-amber-500',bg:'bg-amber-500/10'},
                        {l:isRTL?'أجهزة متصلة':'Connected MACs',v:portSecData.ports.reduce((s,p)=>s+p.currentMacs,0),icon:Database,color:'text-blue-500',bg:'bg-blue-500/10'},
                      ].map((k,i)=>(
                        <div key={i} className={`${GLASS} p-4 flex items-center gap-3`}>
                          <div className={`p-2.5 rounded-xl ${k.bg}`}><k.icon className={`w-5 h-5 ${k.color}`}/></div>
                          <div><p className="text-[11px] font-medium text-slate-500">{k.l}</p><h3 className="text-xl font-bold font-mono">{k.v}</h3></div>
                        </div>
                      ))}
                    </div>

                    {/* Violations Alert */}
                    {portSecData.ports.some(p=>p.violationCount>0)&&(
                      <div className={`${GLASS} p-5 border-rose-500/20`}>
                        <h3 className="text-sm font-bold text-rose-500 mb-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4"/>{isRTL?'بورتات بها انتهاكات':'Ports with Violations'}</h3>
                        <div className="space-y-3">
                          {portSecData.ports.filter(p=>p.violationCount>0).map((p,i)=>(
                            <div key={i} className="flex items-center gap-4 p-3 rounded-xl bg-rose-500/5 border border-rose-500/10">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-mono text-sm font-bold text-slate-800 dark:text-slate-200">{p.ifName}</span>
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${p.status==='shutdown'?'bg-rose-500/10 text-rose-500':p.status==='secureup'?'bg-emerald-500/10 text-emerald-500':'bg-amber-500/10 text-amber-500'}`}>{p.status}</span>
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-500/10 text-slate-400">{p.violationAction}</span>
                                </div>
                                <div className="flex items-center gap-3 text-xs text-slate-500">
                                  <span>{isRTL?'انتهاكات':'Violations'}: <b className="text-rose-400">{p.violationCount}</b></span>
                                  {p.lastViolationMac&&<span>{isRTL?'آخر MAC':'Last MAC'}: <b className="font-mono text-slate-300">{p.lastViolationMac}</b></span>}
                                  {p.lastViolationInfo&&<span className="text-indigo-400">{p.lastViolationInfo.hostname||p.lastViolationInfo.assignedTo||p.lastViolationInfo.ip}</span>}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Port Security Table */}
                    <div className={`${GLASS} p-5`}>
                      <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Shield className="w-4 h-4 text-rose-500"/>{portSecData.switchName} — {isRTL?'تفاصيل أمان البورتات':'Port Security Details'}</h3>
                      <div className="overflow-x-auto max-h-[50vh] overflow-y-auto">
                        <table className="w-full text-sm">
                          <thead className="sticky top-0 z-10">
                            <tr className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-[#0A101D]">
                              <th className="px-4 py-3">{isRTL?'البورت':'Port'}</th>
                              <th className="px-4 py-3">{isRTL?'الحالة':'Status'}</th>
                              <th className="px-4 py-3">{isRTL?'الإجراء':'Action'}</th>
                              <th className="px-4 py-3">MACs</th>
                              <th className="px-4 py-3">Max</th>
                              <th className="px-4 py-3">{isRTL?'الانتهاكات':'Violations'}</th>
                              <th className="px-4 py-3">{isRTL?'آخر MAC':'Last MAC'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {portSecData.ports.filter(p=>p.enabled).map((p,i)=>(
                              <tr key={i} className="border-t border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                                <td className="px-4 py-2.5 font-mono text-xs font-bold text-slate-800 dark:text-slate-200">{p.ifName}</td>
                                <td className="px-4 py-2.5"><span className={`px-2 py-0.5 rounded text-[10px] font-bold ${p.status==='secureup'?'bg-emerald-500/10 text-emerald-500':p.status==='shutdown'?'bg-rose-500/10 text-rose-500':'bg-amber-500/10 text-amber-500'}`}>{p.status}</span></td>
                                <td className="px-4 py-2.5 text-xs text-slate-500">{p.violationAction}</td>
                                <td className="px-4 py-2.5 text-xs font-bold font-mono">{p.currentMacs}</td>
                                <td className="px-4 py-2.5 text-xs text-slate-400 font-mono">{p.maxMacs}</td>
                                <td className="px-4 py-2.5 text-xs font-bold">{p.violationCount>0?<span className="text-rose-400">{p.violationCount}</span>:<span className="text-slate-400">0</span>}</td>
                                <td className="px-4 py-2.5 text-[10px] font-mono text-slate-400">{p.lastViolationMac||'—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </>
            )}

            {/* Empty state */}
            {!portSecData&&!portSecLoading&&(
              <div className={`${GLASS} p-16 border-dashed flex flex-col items-center justify-center text-center`}>
                <Shield className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-4"/>
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-2">{isRTL?'أمان البورتات':'Port Security'}</h3>
                <p className="text-sm text-slate-500 max-w-md">{isRTL?'اختر سويتش واضغط "فحص" لعرض حالة Port Security والانتهاكات':'Select a switch and click "Scan" to view port security status, violations, and MAC restrictions'}</p>
              </div>
            )}

          </motion.div>
        )}

      </AnimatePresence>

      {/* ═══════════════════════════════════════════════════════════════════
          PORT VISUALIZATION MODAL
      ══════════════════════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {selectedSW&&(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 lg:p-8 bg-slate-900/80 backdrop-blur-lg">
            <motion.div initial={{opacity:0,scale:0.95,y:20}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:0.95,y:20}}
              className="w-full max-w-[1400px] h-[90vh] flex flex-col rounded-[2rem] bg-white dark:bg-[#060B14] shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
              {/* Header */}
              <div className="flex items-center justify-between p-6 lg:px-8 lg:py-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0A101D] shrink-0">
                <div className="flex items-center gap-4">
                  <div className="p-3.5 bg-indigo-500/10 rounded-2xl border border-indigo-500/20"><Server className="w-7 h-7 text-indigo-500"/></div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">{selectedSW.name}</h2>
                    <p className="text-sm font-medium text-slate-500 font-mono mt-1 flex items-center gap-2"><Target className="w-4 h-4 text-slate-400"/>{selectedSW.ip_address}{selectedSW.location&&<><span className="mx-1 text-slate-300 dark:text-slate-700">|</span>{selectedSW.location}</>}</p>
                  </div>
                </div>
                <button onClick={()=>{setSelectedSW(null);setHoveredPort(null);}} className="p-3 bg-slate-200/50 hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 dark:bg-slate-800 dark:hover:bg-rose-500/20 rounded-xl"><X className="w-6 h-6"/></button>
              </div>
              {/* Port Grid */}
              <div className="flex flex-1 overflow-hidden">
                <div className="flex-1 overflow-y-auto p-8 bg-slate-100 dark:bg-[#030712]">
                  {loadingPorts?(<div className="flex flex-col items-center justify-center h-full gap-5"><div className="w-14 h-14 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"/><p className="text-slate-500 font-bold uppercase text-sm animate-pulse">{isRTL?'جاري تحميل البورتات...':'Loading ports...'}</p></div>):(
                  <div className="space-y-10 max-w-5xl mx-auto pb-10">
                    {/* Port stats */}
                    {ports.length>0&&(<div className="flex gap-4 flex-wrap">{[
                      {l:isRTL?'روابط نشطة':'Active Links',c:ports.filter(p=>p.if_oper_status==='up'&&p.if_admin_status==='up').length,dot:'bg-emerald-500'},
                      {l:isRTL?'غير متصل':'Down / Idle',c:ports.filter(p=>p.if_oper_status!=='up'&&p.if_admin_status==='up').length,dot:'bg-slate-600'},
                      {l:isRTL?'معطل إدارياً':'Admin Down',c:ports.filter(p=>p.if_admin_status==='down').length,dot:'bg-rose-500'},
                      {l:'LAG',c:ports.filter(p=>p.if_type===161).length,dot:'bg-indigo-500'},
                      ...(ports.some(p=>(Number(p.in_errors)||0)+(Number(p.out_errors)||0)>0)?[{l:isRTL?'بها أخطاء':'With Errors',c:ports.filter(p=>(Number(p.in_errors)||0)+(Number(p.out_errors)||0)>0).length,dot:'bg-amber-500 animate-pulse'}]:[]),
                    ].map((s,i)=>(<div key={i} className="flex-1 flex items-center justify-center gap-3 bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl py-3 px-4 shadow-sm"><span className={`w-3 h-3 rounded-full ${s.dot}`}/><span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest"><strong className="text-slate-900 dark:text-white ml-1">{s.c}</strong> {s.l}</span></div>))}</div>)}

                    {/* Ethernet ports chassis */}
                    {(()=>{const eth=ports.filter(p=>p.if_type===6),lag=ports.filter(p=>p.if_type===161);return(<>
                      {eth.length>0&&(<div className="bg-slate-800 dark:bg-[#0B1221] border border-slate-700 dark:border-slate-800/80 rounded-3xl shadow-2xl p-8 relative">
                        <div className="absolute top-4 left-5 flex gap-2"><div className="w-2.5 h-2.5 rounded-full bg-slate-700/50 shadow-inner"/><div className="w-2.5 h-2.5 rounded-full bg-slate-700/50 shadow-inner"/></div>
                        <div className="absolute top-4 right-5 flex gap-2"><div className="w-2.5 h-2.5 rounded-full bg-slate-700/50 shadow-inner"/><div className="w-2.5 h-2.5 rounded-full bg-slate-700/50 shadow-inner"/></div>
                        <div className="mb-8 flex justify-center"><div className="text-slate-500 font-mono text-sm uppercase tracking-[0.2em] font-black italic flex items-center gap-3"><span className="w-12 h-px bg-slate-600 block"/>{selectedSW.sys_descr?.split(',')[0].split(' ')[0]||'CISCO'} {isRTL?'وحدة إيثرنت':'ETHERNET MODULE'}<span className="w-12 h-px bg-slate-600 block"/></div></div>
                        <div className="grid gap-3" style={{gridTemplateColumns:'repeat(auto-fit,minmax(70px,1fr))'}}>
                          {eth.map(p=>{
                            const lbl=p.if_name?.replace(/GigabitEthernet|FastEthernet|TenGigabitEthernet|Ethernet/,'').replace('Eth','').replace(/^1\//,'')||p.if_index;
                            const up=p.if_oper_status==='up'&&p.if_admin_status==='up';
                            const hv=hoveredPort?.id===p.id;
                            const act=up&&(Number(p.in_octets)>0||Number(p.out_octets)>0);
                            const hasErr=(Number(p.in_errors)||0)+(Number(p.out_errors)||0)>0;
                            return(<div key={p.id}
                              onMouseEnter={e=>{const r=e.currentTarget.getBoundingClientRect();setTooltipPos({x:r.left+r.width/2,y:r.top});setHoveredPort({...p,sys_descr:selectedSW.sys_descr});}}
                              onMouseLeave={()=>setHoveredPort(null)}
                              onClick={()=>{setDetailPort({...p,switchName:selectedSW.name,switchIp:selectedSW.ip_address,switchId:selectedSW.id,uptimeSeconds:selectedSW.uptime_seconds});setConnectedDevices(null);fetchConnectedDevices(selectedSW.id,p.if_index);}}
                              className={`group relative flex flex-col items-center justify-center cursor-pointer transition-all duration-200 p-2 rounded-2xl ${hv?'bg-white/5 scale-105 shadow-2xl z-20':'hover:bg-white/5'}`}>
                              {hasErr&&(<div className="absolute -top-1 -right-1 z-30 flex h-4 w-4"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-50"/><span className="relative inline-flex items-center justify-center rounded-full h-4 w-4 bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]"><AlertTriangle className="w-2.5 h-2.5 text-white"/></span></div>)}
                              <span className={`text-[10px] font-mono font-extrabold mb-2 tracking-wider ${hasErr?'text-amber-400':up?'text-emerald-400':'text-slate-500'}`}>{lbl}</span>
                              <div className={`relative w-12 h-[3.25rem] rounded-md border-y-[3px] border-x-[2px] overflow-hidden shadow-[inset_0_5px_15px_rgba(0,0,0,0.5)] flex flex-col items-center pt-2 ${up?'bg-gradient-to-b from-slate-900 to-[#02050A] border-t-slate-600 border-b-slate-700 border-x-slate-700/50':(p.if_admin_status==='down'?'bg-[#0F172A] border-t-slate-800 border-b-slate-900 border-x-slate-900/50 opacity-40':'bg-gradient-to-b from-slate-800 to-slate-900 border-t-slate-600 border-b-slate-700 border-x-slate-700/50')} ${hasErr?'ring-[3px] ring-amber-500/50 border-amber-500/40':hv?'ring-[3px] ring-indigo-500/40 border-indigo-500/50':''} transition-all`}>
                                <div className={`absolute top-0 w-6 h-2 rounded-b-md ${up?'bg-black/60':'bg-black/80'}`}/>
                                <div className="flex gap-[1.5px] mt-1 z-10">{[...Array(8)].map((_,i)=>(<div key={i} className={`w-[1px] h-3.5 rounded-full ${up?'bg-gradient-to-b from-amber-200 to-amber-500':'bg-slate-700/80'}`}/>))}</div>
                                <div className="absolute bottom-1.5 w-full flex justify-between px-1.5 z-10"><div className={`w-2 h-1.5 rounded-[1px] ${up?'bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse':'bg-slate-800'}`}/><div className={`w-2 h-1.5 rounded-[1px] ${act?'bg-amber-400 shadow-[0_0_8px_#fbbf24] animate-[pulse_0.2s_ease-in-out_infinite]':'bg-slate-800'}`}/></div>
                                <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none"/>
                              </div>
                            </div>);
                          })}
                        </div>
                      </div>)}
                      {lag.length>0&&(<div className="bg-slate-800 dark:bg-[#0B1221] border border-slate-700 dark:border-slate-800/80 rounded-3xl shadow-2xl p-8 mt-8">
                        <div className="mb-6 flex justify-center"><div className="text-indigo-400/70 font-mono text-sm uppercase tracking-[0.2em] font-black italic flex items-center gap-3"><span className="w-12 h-px bg-indigo-500/30 block"/>{isRTL?'قنوات التجميع (LAG)':'PORT CHANNELS (LAG)'}<span className="w-12 h-px bg-indigo-500/30 block"/></div></div>
                        <div className="grid gap-4" style={{gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))'}}>
                          {lag.map(p=>{const e=(Number(p.in_errors)||0)+(Number(p.out_errors)||0)>0;return(
                            <div key={p.id}
                              onMouseEnter={ev=>{const r=ev.currentTarget.getBoundingClientRect();setTooltipPos({x:r.left+r.width/2,y:r.top});setHoveredPort(p);}}
                              onMouseLeave={()=>setHoveredPort(null)}
                              onClick={()=>{setDetailPort({...p,switchName:selectedSW.name,switchIp:selectedSW.ip_address,switchId:selectedSW.id,uptimeSeconds:selectedSW.uptime_seconds});setConnectedDevices(null);fetchConnectedDevices(selectedSW.id,p.if_index);}}
                              className={`relative h-14 px-4 rounded-xl flex items-center justify-center cursor-crosshair transition-all border-[2.5px] ${e?'bg-amber-500/10 border-amber-500/40 text-amber-300':p.if_oper_status==='up'?'bg-indigo-500/10 border-indigo-500/40 text-indigo-300':'bg-slate-800/50 border-slate-700 text-slate-500'} ${hoveredPort?.id===p.id?'scale-105 shadow-xl ring-4 ring-indigo-500/30':''}`}>
                              {e&&<div className="absolute -top-1.5 -right-1.5 z-30"><span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-500"><AlertTriangle className="w-2.5 h-2.5 text-white"/></span></div>}
                              <span className="text-sm font-mono font-black tracking-wider">{p.if_name?.replace('Port-channel','Po').replace('port-channel','Po')||`Po${p.if_index}`}</span>
                            </div>);})}
                        </div>
                      </div>)}
                    </>);})()}
                  </div>)}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ═══ FLOATING PORT TOOLTIP ════════════════════════════════════════ */}
      <AnimatePresence>
        {hoveredPort&&selectedSW&&(()=>{
          const hp=hoveredPort,up=hp.if_oper_status==='up'&&hp.if_admin_status==='up',he=(Number(hp.in_errors)||0)+(Number(hp.out_errors)||0)>0,te=(Number(hp.in_errors)||0)+(Number(hp.out_errors)||0);
          const bc=he?'border-amber-500/60 shadow-[0_4px_40px_rgba(245,158,11,0.25)]':up?'border-emerald-500/40 shadow-[0_4px_40px_rgba(16,185,129,0.15)]':'border-rose-500/40 shadow-[0_4px_40px_rgba(239,68,68,0.15)]';
          const w=280,lc=Math.max(8,Math.min(tooltipPos.x-w/2,window.innerWidth-w-8)),tc=Math.max(8,tooltipPos.y-12);
          return(<motion.div key="tt" initial={{opacity:0,y:6,scale:0.95}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:6,scale:0.95}} transition={{duration:0.15}}
            style={{position:'fixed',left:lc,bottom:window.innerHeight-tc,width:w,zIndex:200}}
            className={`bg-[#0c111d]/95 backdrop-blur-xl rounded-xl border ${bc} pointer-events-none`}>
            <div className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-[#0c111d]/95 border-r border-b border-inherit"/>
            <div className="p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-white font-black text-sm truncate">{hp.if_name}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {hp.if_speed_mbps>0&&<span className="text-[9px] font-mono font-bold text-slate-400 bg-white/5 px-1.5 py-0.5 rounded">{hp.if_speed_mbps>=1000?`${hp.if_speed_mbps/1000}G`:`${hp.if_speed_mbps}M`}</span>}
                  <span className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded ${hp.if_admin_status==='down'?'bg-slate-700 text-slate-400':up?'bg-emerald-500/20 text-emerald-400':'bg-rose-500/20 text-rose-400'}`}>{hp.if_admin_status==='down'?(isRTL?'معطل':'OFF'):up?(isRTL?'متصل':'UP'):(isRTL?'منقطع':'DOWN')}</span>
                </div>
              </div>
              {hp.if_alias&&<div className="flex items-center gap-1.5 text-[11px] text-slate-300 bg-white/5 rounded-md px-2 py-1.5 border border-white/5"><Radio className="w-3 h-3 text-indigo-400 shrink-0"/><span className="truncate">{hp.if_alias}</span></div>}
              <div className="flex gap-2">
                <div className="flex-1 flex items-center gap-1.5 text-[11px] font-mono bg-white/5 rounded-md px-2 py-1.5"><ArrowDownRight className="w-3 h-3 text-emerald-400"/><span className="text-slate-400">{isRTL?'وارد':'RX'}</span><span className="text-white font-bold ml-auto">{fmtTraffic(hp.in_octets)}</span></div>
                <div className="flex-1 flex items-center gap-1.5 text-[11px] font-mono bg-white/5 rounded-md px-2 py-1.5"><ArrowUpRight className="w-3 h-3 text-indigo-400"/><span className="text-slate-400">{isRTL?'صادر':'TX'}</span><span className="text-white font-bold ml-auto">{fmtTraffic(hp.out_octets)}</span></div>
              </div>
              {he&&<div className="flex items-center gap-2 text-[11px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-md px-2 py-1.5"><AlertTriangle className="w-3.5 h-3.5 shrink-0"/><span className="flex-1">{isRTL?`${te.toLocaleString()} خطأ`:`${te.toLocaleString()} errors`}</span><span className="font-mono text-amber-300 text-[10px]">↓{Number(hp.in_errors).toLocaleString()} ↑{Number(hp.out_errors).toLocaleString()}</span></div>}
            </div>
          </motion.div>);
        })()}
      </AnimatePresence>

      {/* ═══ PORT DETAIL MODAL ════════════════════════════════════════════ */}
      <AnimatePresence>
        {detailPort&&(()=>{
          const dp=detailPort,up=dp.if_oper_status==='up'&&dp.if_admin_status==='up',iE=Number(dp.in_errors)||0,oE=Number(dp.out_errors)||0,tE=iE+oE,he=tE>0;
          const iB=Number(dp.in_octets)||0,oB=Number(dp.out_octets)||0,tB=iB+oB,aP=tB>0?Math.floor(tB/1500):0,eP=aP>0?((tE/aP)*100):0;
          let sev,sc,sb,sbr;
          if(!he){sev=isRTL?'سليم':'Healthy';sc='text-emerald-400';sb='bg-emerald-500/10';sbr='border-emerald-500/20';}
          else if(eP<0.01){sev=isRTL?'طبيعي':'Normal';sc='text-emerald-400';sb='bg-emerald-500/10';sbr='border-emerald-500/20';}
          else if(eP<0.1){sev=isRTL?'تحذير':'Warning';sc='text-amber-400';sb='bg-amber-500/10';sbr='border-amber-500/20';}
          else if(eP<1){sev=isRTL?'مرتفع':'High';sc='text-orange-400';sb='bg-orange-500/10';sbr='border-orange-500/20';}
          else{sev=isRTL?'حرج!':'Critical!';sc='text-rose-400';sb='bg-rose-500/10';sbr='border-rose-500/20';}
          const diag=[];
          if(he){if(iE>0&&oE===0){diag.push(isRTL?'أخطاء استقبال فقط — تحقق من الكابل':'RX-only errors — check cable or remote NIC');diag.push(isRTL?'جرب كابل آخر':'Try replacing the cable');}
          else if(oE>0&&iE===0){diag.push(isRTL?'أخطاء إرسال فقط — جرب بورت آخر':'TX-only errors — try a different port');}
          else{diag.push(isRTL?'أخطاء اتجاهين — duplex mismatch محتمل':'Bidirectional errors — likely duplex mismatch');diag.push(isRTL?'تحقق من إعدادات السرعة':'Verify speed/duplex on both ends');}
          if(eP>=0.1)diag.push(isRTL?'تحقق من تشويش كهربي (EMI)':'Check for EMI near cable');}
          const ud=dp.uptimeSeconds?Math.floor(dp.uptimeSeconds/86400):0;
          return(
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md" onClick={()=>{setDetailPort(null);setConnectedDevices(null);}}>
            <motion.div initial={{opacity:0,scale:0.92,y:20}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:0.92,y:20}} onClick={e=>e.stopPropagation()} className="w-full max-w-lg bg-[#0B1120] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
              <div className={`p-5 border-b ${he?'border-amber-500/20 bg-amber-500/5':'border-slate-800 bg-slate-900/50'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${he?'bg-amber-500/15 text-amber-400':up?'bg-emerald-500/15 text-emerald-400':'bg-rose-500/15 text-rose-400'}`}>{he?<AlertTriangle className="w-6 h-6"/>:up?<Activity className="w-6 h-6"/>:<Power className="w-6 h-6"/>}</div>
                    <div><h3 className="text-lg font-black text-white font-mono">{dp.if_name}</h3><p className="text-xs text-slate-500 font-medium">{dp.switchName} &bull; {dp.switchIp}</p></div>
                  </div>
                  <button onClick={()=>{setDetailPort(null);setConnectedDevices(null);}} className="p-2 text-slate-500 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg"><X className="w-5 h-5"/></button>
                </div>
              </div>
              <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-3">{[
                  {l:isRTL?'الحالة':'Status',v:dp.if_admin_status==='down'?(isRTL?'معطل':'Admin Down'):up?(isRTL?'متصل':'Up'):(isRTL?'منقطع':'Down'),c:dp.if_admin_status==='down'?'text-slate-400':up?'text-emerald-400':'text-rose-400'},
                  {l:isRTL?'السرعة':'Speed',v:dp.if_speed_mbps>=1000?`${dp.if_speed_mbps/1000} Gbps`:`${dp.if_speed_mbps} Mbps`,c:'text-indigo-400'},
                  {l:isRTL?'النوع':'Type',v:dp.if_type===161?'LAG':'Ethernet',c:'text-slate-300'},
                  {l:'ifIndex',v:`#${dp.if_index}`,c:'text-slate-400'},
                ].map((x,i)=>(<div key={i} className="bg-slate-900/80 rounded-lg px-3 py-2.5 border border-slate-800/80"><div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">{x.l}</div><div className={`text-sm font-bold font-mono ${x.c}`}>{x.v}</div></div>))}</div>
                {dp.if_alias&&<div className="flex items-center gap-2 bg-indigo-500/5 border border-indigo-500/15 rounded-lg px-3 py-2.5"><Radio className="w-4 h-4 text-indigo-400 shrink-0"/><div><div className="text-[10px] text-indigo-400/60 font-bold uppercase">{isRTL?'متصل بـ':'Connected To'}</div><div className="text-sm text-indigo-300 font-medium">{dp.if_alias}</div></div></div>}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-900/80 rounded-lg px-3 py-2.5 border border-slate-800/80"><div className="flex items-center gap-1.5 mb-1"><ArrowDownRight className="w-3.5 h-3.5 text-emerald-400"/><span className="text-[10px] text-slate-500 font-bold uppercase">{isRTL?'وارد':'RX'}</span></div><div className="text-base font-black font-mono text-emerald-400">{fmtTraffic(dp.in_octets)}</div></div>
                  <div className="bg-slate-900/80 rounded-lg px-3 py-2.5 border border-slate-800/80"><div className="flex items-center gap-1.5 mb-1"><ArrowUpRight className="w-3.5 h-3.5 text-indigo-400"/><span className="text-[10px] text-slate-500 font-bold uppercase">{isRTL?'صادر':'TX'}</span></div><div className="text-base font-black font-mono text-indigo-400">{fmtTraffic(dp.out_octets)}</div></div>
                </div>
                <div className={`rounded-xl border ${he?sbr:'border-slate-800'} overflow-hidden`}>
                  <div className={`px-4 py-3 flex items-center justify-between ${sb}`}><div className="flex items-center gap-2">{he?<AlertTriangle className={`w-4 h-4 ${sc}`}/>:<CheckCircle2 className="w-4 h-4 text-emerald-400"/>}<span className={`text-sm font-bold ${sc}`}>{isRTL?'تحليل الأخطاء':'Error Analysis'}</span></div><span className={`text-xs font-black px-2 py-0.5 rounded ${sb} ${sc} border ${sbr}`}>{sev}</span></div>
                  <div className="p-4 bg-slate-900/50 space-y-3">
                    <div className="grid grid-cols-3 gap-2 text-center">{[
                      {l:isRTL?'وارد':'RX',v:iE},{l:isRTL?'صادر':'TX',v:oE},{l:isRTL?'إجمالي':'Total',v:tE}
                    ].map((x,i)=>(<div key={i} className="bg-slate-800/50 rounded-lg py-2.5 px-2"><div className="text-[10px] text-slate-500 font-bold uppercase mb-1">{x.l}</div><div className={`text-lg font-black font-mono ${x.v>0?'text-amber-400':'text-slate-600'}`}>{x.v.toLocaleString()}</div></div>))}</div>
                    {he&&<div className="bg-slate-800/30 rounded-lg px-3 py-2.5 border border-slate-800/50 space-y-2 text-xs">
                      <div className="flex justify-between text-slate-400"><span>{isRTL?'تقدير الحزم':'Est. packets'}</span><span className="font-mono font-bold text-slate-300">{aP.toLocaleString()}</span></div>
                      <div className="flex justify-between text-slate-400"><span>{isRTL?'نسبة الخطأ':'Error ratio'}</span><span className={`font-mono font-bold ${sc}`}>{eP<0.001?'< 0.001%':eP.toFixed(3)+'%'}</span></div>
                      {ud>0&&<div className="flex justify-between text-slate-400"><span>{isRTL?'يومياً':'Avg/day'}</span><span className="font-mono font-bold text-slate-300">{Math.round(tE/ud).toLocaleString()}</span></div>}
                    </div>}
                    {diag.length>0&&<div className="space-y-1.5"><div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{isRTL?'التشخيص':'Diagnosis'}</div>{diag.map((d,i)=>(<div key={i} className="flex items-start gap-2 text-xs text-slate-300 bg-slate-800/30 rounded-md px-2.5 py-2 border border-slate-800/50"><span className={`mt-0.5 w-1.5 h-1.5 rounded-full shrink-0 ${i===0?'bg-amber-400':'bg-slate-500'}`}/>{d}</div>))}</div>}
                    {!he&&<div className="text-center py-3"><CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-60"/><p className="text-sm text-emerald-400/80 font-medium">{isRTL?'لا أخطاء — سليم':'No errors — healthy'}</p></div>}
                  </div>
                </div>

                {/* ── Connected Devices ── */}
                <div className="rounded-xl border border-slate-800 overflow-hidden">
                  <div className="px-4 py-3 flex items-center justify-between bg-indigo-500/5">
                    <div className="flex items-center gap-2"><Users className="w-4 h-4 text-indigo-400"/><span className="text-sm font-bold text-indigo-400">{isRTL?'الأجهزة المتصلة':'Connected Devices'}</span></div>
                    {connectedDevices&&<span className="text-xs font-black px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">{connectedDevices.totalMacs} MAC{connectedDevices.totalMacs!==1?'s':''}</span>}
                  </div>
                  <div className="p-4 bg-slate-900/50 space-y-3">
                    {connectedLoading&&(
                      <div className="flex items-center justify-center gap-3 py-6">
                        <Loader2 className="w-5 h-5 text-indigo-400 animate-spin"/>
                        <span className="text-xs font-bold text-slate-500">{isRTL?'جاري البحث عن الأجهزة...':'Discovering devices...'}</span>
                      </div>
                    )}

                    {/* LLDP/CDP Neighbors */}
                    {connectedDevices?.neighbors?.length>0&&(
                      <div className="space-y-2">
                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{isRTL?'أجهزة شبكة (LLDP/CDP)':'Network Devices (LLDP/CDP)'}</div>
                        {connectedDevices.neighbors.map((n,i)=>(
                          <div key={i} className="flex items-center gap-3 bg-violet-500/5 border border-violet-500/15 rounded-lg px-3 py-2.5">
                            <Server className="w-4 h-4 text-violet-400 shrink-0"/>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-bold text-white truncate">{n.remoteDevice}</span>
                                {n.knownSwitch&&<span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">{isRTL?'معروف':'Known'}</span>}
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-700 text-slate-300">{n.protocol}</span>
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                                {n.remotePort&&<span>{isRTL?'بورت':'Port'}: <b className="text-slate-300">{n.remotePort}</b></span>}
                                {n.remoteIp&&<span>IP: <b className="font-mono text-slate-300">{n.remoteIp}</b></span>}
                              </div>
                              {n.remotePlatform&&<div className="text-[10px] text-slate-500 mt-0.5 truncate">{n.remotePlatform}</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* MAC → Device list */}
                    {connectedDevices?.devices?.length>0&&(
                      <div className="space-y-2">
                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{isRTL?'أجهزة طرفية':'End Devices'} ({connectedDevices.devices.length})</div>
                        <div className="max-h-[200px] overflow-y-auto space-y-1.5">
                          {connectedDevices.devices.map((d,i)=>(
                            <div key={i} className="flex items-start gap-3 bg-slate-800/40 border border-slate-800/60 rounded-lg px-3 py-2">
                              <div className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${d.ip?'bg-emerald-400':'bg-slate-600'}`}/>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono text-[11px] font-bold text-slate-300">{d.mac}</span>
                                  {d.vlan>0&&<span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-500/10 text-blue-400">VLAN {d.vlan}</span>}
                                </div>
                                {(d.ip||d.hostname)&&(
                                  <div className="flex items-center gap-2 text-[11px] mt-0.5">
                                    {d.ip&&<span className="font-mono text-emerald-400">{d.ip}</span>}
                                    {d.hostname&&<span className="text-cyan-400 truncate">{d.hostname}</span>}
                                  </div>
                                )}
                                {(d.assignedTo||d.employeeName||d.department)&&(
                                  <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                                    {(d.employeeName||d.assignedTo)&&<span><Users className="w-3 h-3 inline mr-0.5 text-slate-500"/>{d.employeeName||d.assignedTo}</span>}
                                    {d.department&&<span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">{d.department}</span>}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* No devices */}
                    {connectedDevices&&!connectedLoading&&connectedDevices.devices.length===0&&connectedDevices.neighbors.length===0&&(
                      <div className="text-center py-4">
                        <Users className="w-6 h-6 text-slate-600 mx-auto mb-2"/>
                        <p className="text-xs text-slate-500">{isRTL?'لم يتم اكتشاف أجهزة متصلة':'No connected devices discovered'}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>);
        })()}
      </AnimatePresence>

      {/* ═══ EDIT MODAL ═══════════════════════════════════════════════════ */}
      <AnimatePresence>
        {editSW!==null&&(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div initial={{opacity:0,scale:0.95}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:0.95}} className="w-full max-w-lg bg-white dark:bg-[#0B1120] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2"><Edit2 className="w-5 h-5 text-indigo-500"/>{editSW?.id?t('switches.edit')||'Edit Switch':t('switches.add')||'Add Switch'}</h2>
                <button onClick={()=>setEditSW(null)} className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-xl"><X className="w-5 h-5"/></button>
              </div>
              <div className="p-6 space-y-5">{[
                {k:'name',l:t('switches.field_name')||'Name',ph:'Core-SW-01',g:'col-span-2'},
                {k:'ip_address',l:t('switches.field_ip')||'IP',ph:'10.0.0.1'},
                {k:'location',l:t('switches.field_location')||'Location',ph:'DC Rack 4'},
                {k:'group_name',l:t('switches.field_group')||'Group',ph:'Core',g:'col-span-2'},
                {k:'snmp_community',l:'SNMP Community',ph:'public'},
                {k:'snmp_port',l:'SNMP Port',ph:'161'},
              ].map(f=>(<div key={f.k} className={f.g||''}>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">{f.l}</label>
                <input value={form[f.k]||''} onChange={e=>setForm(x=>({...x,[f.k]:e.target.value}))} placeholder={f.ph}
                  className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#030712] text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 font-medium"/>
              </div>))}
              {testResult&&<div className={`p-4 rounded-xl text-sm font-medium border flex items-center gap-3 ${testResult.success?'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400':'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'}`}>{testResult.success?<CheckCircle2 className="w-5 h-5 shrink-0"/>:<XCircle className="w-5 h-5 shrink-0"/>}<div className="flex-1 overflow-hidden text-ellipsis">{testResult.success?`Connected: ${testResult.sysName}`:testResult.error}</div></div>}
              </div>
              <div className="flex flex-col-reverse sm:flex-row justify-between items-center gap-4 p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0A101D]">
                {editSW?.id?<button onClick={testConn} className="w-full sm:w-auto text-sm font-bold px-5 py-2.5 bg-sky-500/10 text-sky-600 dark:text-sky-400 rounded-xl border border-sky-500/20 hover:bg-sky-500/20 flex items-center justify-center gap-2"><Radio className="w-4 h-4"/>{t('switches.test_conn')||'Test'}</button>:<div/>}
                <div className="flex w-full sm:w-auto gap-3">
                  <button onClick={()=>setEditSW(null)} className="flex-1 sm:flex-none px-6 py-2.5 text-sm font-bold rounded-xl bg-slate-200/50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{isRTL?'إلغاء':'Cancel'}</button>
                  <button onClick={saveSwitch} disabled={saving} className="flex-1 sm:flex-none px-6 py-2.5 text-sm font-bold rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-500/20 disabled:opacity-50">{saving?(isRTL?'جاري الحفظ...':'Saving...'):(t('switches.save')||'Save')}</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ═══ DELETE CONFIRM ════════════════════════════════════════════════ */}
      <AnimatePresence>
        {deleteSW&&(
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div initial={{opacity:0,scale:0.95}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:0.95}}
              className="w-full max-w-sm p-6 text-center bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl">
              <div className="w-20 h-20 bg-rose-500/10 rounded-full flex items-center justify-center mx-auto mb-5 border-4 border-rose-500/10"><AlertTriangle className="w-10 h-10 text-rose-500"/></div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">{t('switches.delete_confirm')||'Remove Switch?'}</h3>
              <p className="text-sm font-medium text-slate-500 mb-6 bg-slate-50 dark:bg-slate-900/50 py-2 rounded-xl border border-slate-100 dark:border-slate-800">{deleteSW.name}<br/><span className="font-mono text-xs">{deleteSW.ip_address}</span></p>
              <div className="flex gap-3 justify-center">
                <button onClick={()=>setDeleteSW(null)} className="flex-1 px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-sm font-bold">{isRTL?'إلغاء':'Cancel'}</button>
                <button onClick={confirmDelete} className="flex-1 px-4 py-3 rounded-xl bg-rose-600 text-white text-sm font-bold hover:bg-rose-500 shadow-lg shadow-rose-500/20">{isRTL?'حذف':'Delete'}</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
