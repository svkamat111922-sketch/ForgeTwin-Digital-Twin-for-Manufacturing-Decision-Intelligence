import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BrandMark, Icon} from './icons';
import {ThroughputChart, KpiCard, LineHealth, ProcessFlow, FrontierChart, fmt, money, delta} from './charts';
import './style.css';

const nav = [
  ['overview','Decision overview','overview'],
  ['lab','Scenario lab','flask'],
  ['optimize','Optimization','optimize'],
  ['model','Model registry','layers']
];
async function api(path, body) {
  const response = await fetch('/api/'+path, body === undefined ? {} : {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
  });
  if (!response.ok) throw new Error(`Request failed (${response.status}). Check the inputs and service status.`);
  return response.json();
}
function App() {
  const [page,setPage]=useState('overview'), [data,setData]=useState(null), [error,setError]=useState('');
  const [draft,setDraft]=useState({name:'Assembly improvement',speeds:[0,20,0,0],extra_assembly:false});
  const [result,setResult]=useState(null), [busy,setBusy]=useState(false), [notice,setNotice]=useState('');
  const [budget,setBudget]=useState(15000), [opt,setOpt]=useState(null);
  async function load() {
    try { setError(''); setData(await api('bootstrap')); } catch(e) {setError(e.message+' Start the FastAPI service and retry.');}
  }
  useEffect(()=>{load()},[]);
  function navigate(p) {setPage(p);setNotice('');setError('');window.scrollTo(0,0);}
  function edit(d) {setDraft(d);setResult(null);navigate('lab');}
  async function run() {
    setBusy(true);setError('');setNotice('');
    try {setResult(await api('simulate',draft));setNotice('Simulation completed · 8 replications');} catch(e){setError(e.message)} finally{setBusy(false)}
  }
  async function save() {
    setBusy(true);setError('');
    try {const saved=await api('scenarios',draft);setResult(saved.metrics);
      setData(d=>({...d,scenarios:[saved,...d.scenarios]}));setNotice('Scenario saved to the workspace.');
    } catch(e){setError(e.message)} finally{setBusy(false)}
  }
  async function optimize() {
    setBusy(true);setError('');setNotice('');
    try {setOpt(await api('optimize',{budget:Number(budget)}));} catch(e){setError(e.message)} finally{setBusy(false)}
  }
  const title=nav.find(n=>n[0]===page)[1];
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><BrandMark/><div><strong>ForgeTwin</strong><span>OPERATIONS INTELLIGENCE</span></div></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{nav.map(([id,label,icon])=><button key={id} className={'nav-item '+(page===id?'selected':'')} onClick={()=>navigate(id)}><Icon name={icon} size={20}/><span>{label}</span>{page===id&&<i/>}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="connection"><div className="connection-icon"><Icon name="database" size={18}/></div><div><b>Data workspace</b><span>{data?.storage||'Connecting'}</span></div><i className={data?'online-dot':'offline-dot'}/></div>
        <div className="profile"><div className="avatar">OA</div><div><b>Operations analyst</b><span>Decision workspace</span></div></div>
      </div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="breadcrumbs"><Icon name="factory" size={18}/><span>Operations</span><Icon name="chevron" size={14}/><b>{title}</b></div>
        <div className="service"><i className={data?'online-dot':'offline-dot'}/>{data?'Simulation service online':'Connecting'}</div>
      </header>
      <div className="content">
        {error&&<div className="alert error">{error} {!data&&<button onClick={load}>Retry</button>}</div>}
        {notice&&<div className="alert success"><Icon name="check" size={17}/>{notice}</div>}
        {!data&&!error&&<div className="loading">Loading decision workspace…</div>}
        {data&&<>
          {page==='overview'&&<Overview data={data} onNew={()=>edit({name:'New scenario',speeds:[0,0,0,0],extra_assembly:false})} onLab={()=>edit({name:'Assembly improvement',speeds:[0,20,0,0],extra_assembly:false})}/>}
          {page==='lab'&&<Lab data={data} draft={draft} setDraft={d=>{setDraft(d);setResult(null);setNotice('')}} result={result} busy={busy} run={run} save={save} edit={edit}/>}
          {page==='optimize'&&<Optimizer data={data} budget={budget} setBudget={setBudget} opt={opt} busy={busy} run={optimize} apply={o=>edit({name:'Optimized allocation',speeds:o.speeds,extra_assembly:o.extra_assembly})}/>}
          {page==='model'&&<Registry data={data}/>}
        </>}
      </div>
    </main>
  </div>;
}
function Hero({eyebrow,title,description,action}) {
  return <div className="hero"><div><div className="eyebrow"><i/>{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}
function Metrics({a,b}) {
  const items=[
    ['Shift throughput',fmt(b.units),'units','box',delta(b.units,a.units),b.units>=a.units,'vs. baseline','mint'],
    ['Avg. queue wait',fmt(b.wait),'sec','clock',delta(b.wait,a.wait),b.wait<=a.wait,'vs. baseline','blue'],
    ['Shift cost',money(b.cost),'','coins',delta(b.cost,a.cost),b.cost<=a.cost,'vs. baseline','sand'],
    ['Cost per unit',money(b.cost_per_unit),'','gauge',delta(b.cost_per_unit,a.cost_per_unit),b.cost_per_unit<=a.cost_per_unit,'vs. baseline','lilac']
  ];
  return <div className="kpi-grid">{items.map(([label,value,unit,icon,change,good,detail,tone])=><KpiCard key={label} {...{label,value,unit,icon,change,good,detail,tone}}/>)}</div>;
}
function Overview({data,onNew,onLab}) {
  return <>
    <Hero eyebrow="MANUFACTURING · LINE 01" title="Decision overview" description="Evaluate production interventions before committing resources." action={<button className="primary" onClick={onNew}><Icon name="plus" size={18}/>New scenario</button>}/>
    <div className="section-line"><div><h2>Scenario spotlight</h2><span className="pill"><i/>Assembly +20%</span></div><span className="section-meta"><Icon name="clock" size={15}/> 8-hour shift · 8 replications</span></div>
    <Metrics a={data.baseline} b={data.featured}/>
    <div className="dashboard-grid"><ThroughputChart baseline={data.baseline} scenario={data.featured}/><LineHealth metrics={data.baseline}/></div>
    <ProcessFlow stations={data.stations} baseline={data.baseline}/>
    <div className="insight"><span className="insight-icon"><Icon name="trend" size={20}/></span><div><b>Decision insight</b><p>Increasing assembly speed by 20% changes shift throughput by {delta(data.featured.units,data.baseline.units).toFixed(1)}% and shift cost by {money(data.featured.cost-data.baseline.cost)}.</p></div><button className="text-button" onClick={onLab}>Explore scenario <Icon name="arrow" size={16}/></button></div>
  </>;
}
function Lab({data,draft,setDraft,result,busy,run,save,edit}) {
  function speed(i,v) {const speeds=[...draft.speeds];speeds[i]=Number(v);setDraft({...draft,speeds});}
  return <>
    <Hero eyebrow="DECISION WORKSPACE" title="Scenario lab" description="Configure an intervention and compare its simulated impact against the baseline."/>
    <div className="lab-grid">
      <section className="panel editor"><div className="panel-head"><div><h2>Scenario configuration</h2><p>Adjust station processing speeds</p></div><Icon name="sliders"/></div>
        <label className="field">Scenario name<input maxLength="80" value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
        {data.stations.map((s,i)=><div className="slider-row" key={s.id}><div><label htmlFor={'speed'+i}>{s.name}</label><b>+{draft.speeds[i]}%</b></div><input id={'speed'+i} type="range" min="0" max="30" step="1" value={draft.speeds[i]} onChange={e=>speed(i,e.target.value)}/><small>{s.cycle}s nominal cycle</small></div>)}
        <label className="check-field"><input type="checkbox" checked={draft.extra_assembly} onChange={e=>setDraft({...draft,extra_assembly:e.target.checked})}/><span>Add assembly machine <small>₹18,000 per shift</small></span></label>
        <div className="actions"><button className="primary" onClick={run} disabled={busy||!draft.name.trim()}><Icon name="play" size={17}/>{busy?'Processing…':'Run simulation'}</button><button className="secondary" onClick={save} disabled={busy||!result||!draft.name.trim()}><Icon name="save" size={17}/>Save</button></div>
      </section>
      <div className="lab-results"><section className="panel"><div className="panel-head"><div><h2>Simulation results</h2><p>Compared with the reference line</p></div></div>
        {result?<div className="result-list">{[['Throughput',fmt(result.units)+' units',delta(result.units,data.baseline.units)],['Queue wait',fmt(result.wait)+' sec',delta(result.wait,data.baseline.wait)],['Shift cost',money(result.cost),delta(result.cost,data.baseline.cost)],['Cost per unit',money(result.cost_per_unit),delta(result.cost_per_unit,data.baseline.cost_per_unit)]].map(([l,v,d])=><div key={l}><span>{l}</span><b>{v}</b><em>{d>0?'+':''}{d.toFixed(1)}%</em></div>)}</div>:<div className="empty"><Icon name="flask" size={28}/><b>Ready to simulate</b><span>Run the configuration to see measured outcomes.</span></div>}
      </section>
      <section className="panel"><div className="panel-head"><div><h2>Saved scenarios</h2><p>Most recent workspace decisions</p></div><span className="tag">{data.scenarios.length} saved</span></div>
        {data.scenarios.length?data.scenarios.map(s=><button className="saved-row" key={s.id} onClick={()=>{edit({name:s.name,speeds:s.speeds,extra_assembly:s.extra_assembly});}}><span><b>{s.name}</b><small>{fmt(s.metrics.units)} units · {money(s.metrics.cost)}</small></span><Icon name="chevron" size={16}/></button>):<p className="muted">No saved scenarios yet. Run and save a configuration to build your decision history.</p>}
      </section></div>
    </div>
  </>;
}
function Optimizer({data,budget,setBudget,opt,busy,run,apply}) {
  return <>
    <Hero eyebrow="RESOURCE PLANNING" title="Optimization" description="Find the highest-throughput allocation within an incremental shift budget."/>
    <section className="panel budget-panel"><div><h2>Allocation constraints</h2><p className="muted">Budget is additional to the baseline operating cost of {money(data.baseline.cost)}.</p></div>
      <div className="budget-controls"><label className="field">Incremental budget (INR)<input type="number" min="0" max="1000000" step="1000" value={budget} onChange={e=>setBudget(e.target.value)}/></label><button className="primary" disabled={busy||budget===''||Number(budget)<0||Number(budget)>1000000} onClick={run}><Icon name="optimize" size={18}/>{busy?'Evaluating…':'Find allocation'}</button></div>
    </section>
    {opt?<div className="opt-results"><section className="panel"><div className="panel-head"><div><h2>Recommended allocation</h2><p>Best simulated throughput within {money(opt.budget)}</p></div><span className="pill"><i/>{opt.solver_status}</span></div>
      <div className="recommend-grid"><div><small>SHIFT THROUGHPUT</small><b>{fmt(opt.recommendation.metrics.units)} units</b></div><div><small>ADDITIONAL COST</small><b>{money(opt.incremental_cost)}</b></div><div><small>ASSEMBLY SPEED</small><b>+{opt.recommendation.speeds[1]}%</b></div><div><small>FINISHING SPEED</small><b>+{opt.recommendation.speeds[2]}%</b></div><div><small>EXTRA MACHINE</small><b>{opt.recommendation.extra_assembly?'Included':'No'}</b></div></div>
      <button className="primary" onClick={()=>apply(opt.recommendation)}>Open in scenario lab <Icon name="arrow" size={17}/></button>
    </section>
    <section className="panel"><div className="panel-head"><div><h2>Cost–throughput frontier</h2><p>Non-dominated allocations from {opt.evaluated} simulated configurations</p></div></div>
      <FrontierChart options={opt.frontier} baselineCost={data.baseline.cost} recommendation={opt.recommendation}/>
      <p className="muted">Highlighted point is the recommended allocation. Surrogate cross-validation MAE is {fmt(opt.surrogate_mae)} units. Selection uses simulation results.</p>
    </section></div>:<section className="panel empty"><Icon name="optimize" size={28}/><b>Ready to evaluate allocations</b><span>Set a budget and run the optimizer to inspect trade-offs.</span></section>}
  </>;
}
function Registry({data}) {
  return <><Hero eyebrow="MODEL GOVERNANCE" title="Model registry" description="Inspect the assumptions and data connections behind the production twin."/>
    <ProcessFlow stations={data.stations} baseline={data.baseline}/>
    <section className="panel registry"><div className="panel-head"><div><h2>Model assumptions</h2><p>Assembly line · version 1.0</p></div><span className="pill"><i/>Active</span></div>
      <dl><div><dt>Simulation method</dt><dd>SimPy discrete-event simulation</dd></div><div><dt>Process topology</dt><dd>Four sequential stations, finite shift</dd></div><div><dt>Arrival interval</dt><dd>46 seconds ±10%, uniform</dd></div><div><dt>Service variability</dt><dd>Nominal cycle ±15%, uniform</dd></div><div><dt>Reporting horizon</dt><dd>8 hours · 8 seeded replications</dd></div><div><dt>Cost basis</dt><dd>INR per shift · quadratic speed investment</dd></div><div><dt>Persistence</dt><dd>{data.storage}</dd></div><div><dt>Data provenance</dt><dd>Synthetic demonstration assumptions</dd></div></dl>
    </section>
    <section className="panel registry"><h2>Oracle integration</h2><p className="muted">The scenario repository supports Oracle Database through python-oracledb. Provision the supplied schema and configure the environment variables described in the project README. Local mode uses SQLite.</p></section>
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
