import React from 'react';

const paths = {
  overview: <><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="14" y="3" width="7" height="8" rx="1.5"/><rect x="3" y="14" width="8" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  flask: <><path d="M9 3h6M10 3v7l-6 9a1.3 1.3 0 0 0 1 2h14a1.3 1.3 0 0 0 1-2l-6-9V3M7 15h10"/></>,
  optimize: <><path d="M4 6h10m4 0h2M4 12h3m4 0h9M4 18h10m4 0h2"/><circle cx="16" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="16" cy="18" r="2"/></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/></>,
  box: <><path d="m12 3 9 5v9l-9 5-9-5V8l9-5Zm-9 5 9 5 9-5m-9 5v9M8 5.3l9 5"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  coins: <><ellipse cx="10" cy="6" rx="7" ry="3"/><path d="M3 6v5c0 1.7 3 3 7 3m-7-3v5c0 1.7 3 3 7 3m7-10v3"/><ellipse cx="17" cy="15" rx="4" ry="2.5"/><path d="M13 15v4c0 3.3 8 3.3 8 0v-4"/></>,
  gauge: <><path d="M4 18a9 9 0 1 1 16 0H4Zm8-5 4-5"/><circle cx="12" cy="13" r="1"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
  trend: <><path d="m3 17 6-6 4 4 8-9m-6 0h6v6"/></>,
  factory: <><path d="M3 21V10l6 3V8l6 4V4h4l2 17H3Zm4-4h2m3 0h2m3 0h2"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  database: <><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 4 16 4 16 0V5M4 12v7c0 4 16 4 16 0v-7"/></>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  play: <path d="m8 5 11 7-11 7V5Z"/>,
  save: <><path d="M4 4h14l3 3v13H4V4Zm4 0v6h9V4M8 20v-7h9v7"/></>,
  activity: <path d="M2 12h5l3-8 4 16 3-8h5"/>,
  sliders: <><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v1"/></>
};
export function Icon({name, size=20, className=''}) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
export function BrandMark() {
  return <svg width="39" height="43" viewBox="0 0 40 44" fill="none" aria-hidden="true">
    <path d="M20 2 37 11.5v20L20 42 3 32V12L20 2Z" stroke="#46d4c0" strokeWidth="2.5"/>
    <path d="m3 12 17 10 17-10M20 22v20" stroke="#46d4c0" strokeWidth="2.5"/>
    <path d="m11 16.8 9-5.3 9 5.3m-18 10 9 5.2 9-5.2" stroke="#46d4c0" strokeWidth="2" opacity=".75"/>
  </svg>;
}
