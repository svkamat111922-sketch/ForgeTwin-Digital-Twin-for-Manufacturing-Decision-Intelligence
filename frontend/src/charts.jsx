import React, {useState} from 'react';
import {Icon} from './icons';

export const fmt = n => Number(n).toLocaleString('en-IN', {maximumFractionDigits: 1});
export const money = n => '₹' + Number(n).toLocaleString('en-IN', {maximumFractionDigits: 2});
export const delta = (a,b) => b ? (a-b)/b*100 : 0;
export const signed = n => (n > 0 ? '+' : '') + n.toFixed(1) + '%';

function smooth(points) {
  return points.map(([x,y],i) => i ? `C ${(points[i-1][0]+x)/2} ${points[i-1][1]}, ${(points[i-1][0]+x)/2} ${y}, ${x} ${y}` : `M ${x} ${y}`).join(' ');
}
export function ThroughputChart({baseline, scenario}) {
  const [mode,setMode] = useState('cumulative');
  const [hover,setHover] = useState(null);
  const series = values => mode === 'hourly' ? values : [0,...values.map((_,i) => values.slice(0,i+1).reduce((a,b)=>a+b,0))];
  const a=series(baseline.hourly), b=series(scenario.hourly);
  const ceiling = Math.ceil(Math.max(...a,...b)/(mode==='hourly'?20:150))*(mode==='hourly'?20:150) || 1;
  const left=49, right=630, top=15, bottom=213;
  const x=i=>left+i*(right-left)/(a.length-1), y=v=>bottom-v/ceiling*(bottom-top);
  const pa=a.map((v,i)=>[x(i),y(v)]), pb=b.map((v,i)=>[x(i),y(v)]);
  const labels=mode==='cumulative'?a.map((_,i)=>i):a.map((_,i)=>i+1);
  return <section className="panel chart-panel">
    <div className="panel-head"><div><h2>Throughput trajectory</h2><p>Completed units across the shift</p></div>
      <div className="segmented"><button className={mode==='cumulative'?'active':''} onClick={()=>{setMode('cumulative');setHover(null)}}>Cumulative</button><button className={mode==='hourly'?'active':''} onClick={()=>{setMode('hourly');setHover(null)}}>Hourly</button></div></div>
    <div className="legend"><span><i className="dot baseline"/>Baseline</span><span><i className="dot teal"/>Assembly +20%</span></div>
    <div className="chart-wrap">
      <svg viewBox="0 0 650 247" role="img" aria-label={mode+' throughput comparison chart'} onMouseLeave={()=>setHover(null)} onMouseMove={e=>{
        const r=e.currentTarget.getBoundingClientRect(), px=(e.clientX-r.left)/r.width*650;
        setHover(Math.max(0,Math.min(a.length-1,Math.round((px-left)/(right-left)*(a.length-1)))));
      }}>
        <defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#19a893" stopOpacity=".19"/><stop offset="100%" stopColor="#19a893" stopOpacity=".015"/></linearGradient></defs>
        {[0,1,2,3,4].map(i=><g key={i}><line x1={left} x2={right} y1={y(ceiling*i/4)} y2={y(ceiling*i/4)} stroke="#e5eaee" strokeDasharray={i?'3 4':''}/><text x={left-10} y={y(ceiling*i/4)+4} textAnchor="end" className="axis">{fmt(ceiling*i/4)}</text></g>)}
        <path d={smooth(pb)+` L ${right} ${bottom} L ${left} ${bottom} Z`} fill="url(#area)"/>
        <path d={smooth(pa)} stroke="#8b9dad" strokeWidth="2.4" strokeDasharray="6 5" fill="none"/>
        <path d={smooth(pb)} stroke="#008c79" strokeWidth="3" fill="none"/>
        {labels.map((v,i)=><text key={v} x={x(i)} y="239" textAnchor="middle" className="axis">{v===0?'Start':`H${v}`}</text>)}
        {hover!==null&&<g><line x1={x(hover)} x2={x(hover)} y1={top} y2={bottom} stroke="#8395a2" strokeDasharray="3 3"/><circle cx={x(hover)} cy={y(a[hover])} r="4" fill="#8b9dad"/><circle cx={x(hover)} cy={y(b[hover])} r="5" fill="#008c79" stroke="white" strokeWidth="2"/></g>}
      </svg>
      {hover!==null&&<div className="chart-tip">{labels[hover]===0?'Start':`Hour ${labels[hover]}`} · {fmt(b[hover])} units / {fmt(a[hover])} baseline</div>}
    </div>
  </section>;
}

export function KpiCard({label,value,unit,icon,change,good,detail,tone}) {
  return <div className="kpi-card"><div className="kpi-top"><span>{label}</span><span className={'icon-box '+tone}><Icon name={icon} size={19}/></span></div>
    <div className="kpi-value">{value}<small>{unit}</small></div>
    <div className="kpi-foot">{change!==undefined&&<span className={'change '+(good?'positive':'neutral')}>{signed(change)}</span>}<span>{detail}</span></div>
  </div>;
}

export function LineHealth({metrics}) {
  const bottleneck = [...metrics.stations].sort((a,b)=>b.utilization-a.utilization)[0].id;
  return <section className="panel health-panel"><div className="panel-head"><div><h2>Line health</h2><p>Baseline resource utilization</p></div><span className="subtle-icon"><Icon name="activity" size={18}/></span></div>
    <div className="health-list">{metrics.stations.map((s,i)=><div className="health-row" key={s.id}>
      <div className="health-label"><span><b className="step-num">0{i+1}</b>{s.name}</span><strong>{fmt(s.utilization)}%</strong></div>
      <div className="track"><div className={s.id===bottleneck?'amber':''} style={{width:`${Math.min(s.utilization,100)}%`}}/></div>
    </div>)}</div>
    <div className="health-note"><span className="amber-dot"/><span><b>{metrics.stations.find(s=>s.id===bottleneck).name}</b> is the most utilized station</span></div>
  </section>;
}

export function ProcessFlow({stations,baseline}) {
  return <section className="panel flow-panel"><div className="panel-head"><div><h2>Production line model</h2><p>Sequential process · Line 01</p></div><span className="tag"><Icon name="layers" size={14}/> 4 stations</span></div>
    <div className="flow">{stations.map((s,i)=><React.Fragment key={s.id}><div className="flow-node"><span className="node-icon"><Icon name={['layers','factory','sliders','check'][i]} size={19}/></span><div><small>STATION 0{i+1}</small><b>{s.name}</b><span>{s.cycle}s nominal cycle</span></div></div>{i<stations.length-1&&<span className="flow-arrow"><Icon name="arrow" size={19}/></span>}</React.Fragment>)}</div>
  </section>;
}

export function FrontierChart({options, baselineCost, recommendation}) {
  const pts=options.map(o=>({cost:o.metrics.cost-baselineCost, units:o.metrics.units}));
  const maxCost=Math.max(1000,...pts.map(p=>p.cost));
  const minUnits=Math.floor((Math.min(...pts.map(p=>p.units))-10)/25)*25;
  const maxUnits=Math.ceil((Math.max(...pts.map(p=>p.units))+10)/25)*25;
  const x=v=>62+v/maxCost*545, y=v=>205-(v-minUnits)/(maxUnits-minUnits)*175;
  const recCost=recommendation.metrics.cost-baselineCost;
  return <div className="frontier-chart"><svg viewBox="0 0 635 250" role="img" aria-label="Pareto frontier of incremental cost and shift throughput">
    {[0,1,2,3,4].map(i=>{const v=minUnits+(maxUnits-minUnits)*i/4;return <g key={i}><line x1="62" x2="607" y1={y(v)} y2={y(v)} stroke="#e1e8ec" strokeDasharray="3 4"/><text x="52" y={y(v)+4} textAnchor="end" className="axis">{fmt(v)}</text></g>})}
    {[0,1,2,3,4].map(i=><text key={i} x={x(maxCost*i/4)} y="225" textAnchor="middle" className="axis">₹{fmt(maxCost*i/4000)}k</text>)}
    <polyline points={pts.map(p=>x(p.cost)+','+y(p.units)).join(' ')} fill="none" stroke="#008c79" strokeWidth="2.5"/>
    {pts.map((p,i)=><circle key={i} cx={x(p.cost)} cy={y(p.units)} r={p.cost===recCost?6:4} fill={p.cost===recCost?'#007e70':'#fff'} stroke="#008c79" strokeWidth="2"><title>{money(p.cost)} additional · {fmt(p.units)} units</title></circle>)}
    <text x="335" y="246" textAnchor="middle" className="axis">Incremental cost per shift</text>
    <text x="62" y="15" className="axis">Shift units</text>
  </svg></div>;
}
