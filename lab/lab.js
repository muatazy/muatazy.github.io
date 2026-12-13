'use strict';
const translations = {
  en: {
    tabs: ['Drive', 'PID'], badge: 'SIMULATION', play: 'Replay', reset: 'Reset',
    drive: ['Wheel speeds', 'Match the two speeds for a straight path. Opposite speeds of equal magnitude spin in place.',
      ['Left wheel', 'Right wheel', 'Track width', 'Duration'], ['End x', 'End y', 'Turn rate'], 'Path in metres. The arrow shows the final heading.'],
    pid: ['Position control', '1 kg mass · 1 m target · ±6 N limit. Raise derivative gain to damp the response.',
      ['Proportional', 'Integral', 'Derivative'], ['Overshoot', 'Final error', 'Absolute error integral'], 'Position over time. The dashed line is the target.']
  },
  zh: {
    tabs: ['差速驱动', 'PID'], badge: '仿真', play: '回放', reset: '重置',
    drive: ['车轮速度', '两轮同速同向时直行，等速反向时原地旋转。',
      ['左轮', '右轮', '轮距', '时长'], ['终点 x', '终点 y', '角速度'], '以米为单位的轨迹，箭头表示最终朝向。'],
    pid: ['位置控制', '质量 1 kg · 目标 1 m · 限幅 ±6 N。增大微分增益可增强阻尼。',
      ['比例', '积分', '微分'], ['超调量', '最终误差', '绝对误差积分'], '位置随时间变化，虚线表示目标。']
  },
  ar: {
    tabs: ['الحركة', 'التحكم'], badge: 'محاكاة', play: 'إعادة العرض', reset: 'ضبط أولي',
    drive: ['سرعات العجلات', 'وحّد السرعتين لمسار مستقيم، أو اعكس إحداهما مع تساوي المقدار للدوران في المكان.',
      ['العجلة اليسرى', 'العجلة اليمنى', 'المسافة بين العجلتين', 'المدة'], ['النهاية س', 'النهاية ص', 'معدل الدوران'], 'المسار بالمتر والسهم لاتجاه الروبوت النهائي.'],
    pid: ['التحكم بالموضع', 'الكتلة كيلوغرام واحد، والهدف متر واحد، وحدّ القوة ٦ نيوتن في الاتجاهين. زِد المعامل التفاضلي للتخميد.',
      ['التناسبي', 'التكاملي', 'التفاضلي'], ['التجاوز', 'الخطأ النهائي', 'تكامل الخطأ المطلق'], 'الموضع مع الزمن والخط المتقطع هو الهدف.']
  }
};
const params = new URLSearchParams(location.search);
const lang = ['ar', 'zh'].includes(params.get('lang')) ? params.get('lang') : 'en';
const labels = translations[lang];
document.documentElement.lang = lang;
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
const select = selector => document.querySelector(selector);
const svg = select('svg');
const config = {
  drive: [[-1,1,.05,.3,'m/s'],[-1,1,.05,.6,'m/s'],[.2,1,.05,.4,'m'],[1,10,.5,4,'s']],
  pid: [[0,40,.5,12,'Kp'],[0,15,.25,1,'Ki'],[0,12,.25,5,'Kd']]
};
// Keep separate slider values in memory. Full view can restore only finite,
// in-range values on a valid slider step from the shared URL.
const saved = {};
const initial = params.get('mode') === 'pid' ? 'pid' : 'drive';
const requested = params.get('values')?.split(',').map(Number);
if (requested?.length === config[initial].length &&
    requested.every((v, i) => {
      const [min, max, step] = config[initial][i];
      const ticks = (v - min) / step;
      return Number.isFinite(v) && v >= min && v <= max && Math.abs(ticks - Math.round(ticks)) < 1e-8;
    })) saved[initial] = requested;
let mode, animation;
const fixed = (val, digits = 2) => Math.abs(val) < .5 * 10 ** -digits ? (0).toFixed(digits) : val.toFixed(digits);

function show(next) {
  mode = next;
  const [heading, hint, names, , description] = labels[mode];
  for (const [i,key] of ['drive','pid'].entries()) {
    const button = select('#'+key);
    button.textContent = labels.tabs[i];
    button.setAttribute('aria-pressed', String(mode === key));
  }
  document.title = heading + ' · Muataz Yahya';
  select('h1').textContent = heading;
  select('#hint').textContent = hint;
  svg.setAttribute('aria-label', description);
  select('#controls').innerHTML = config[mode].map(([lo, hi, step, value], i) =>
    '<label for="i'+i+'">'+names[i]+'<output id="o'+i+'" for="i'+i+'"></output></label>'+
    '<input type="range" id="i'+i+'" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+value+'">'
  ).join('');
  saved[mode]?.forEach((v, i) => { select('#i'+i).value = v; });
  update();
}

function update(replay = false) {
  cancelAnimationFrame(animation);
  const values = config[mode].map((entry, i) => {
    const val = select('#i'+i).valueAsNumber;
    const caption = mode === 'pid' ? entry[4]+' = '+fixed(val) : fixed(val)+' '+entry[4];
    select('#o'+i).textContent = caption;
    select('#i'+i).setAttribute('aria-valuetext', caption);
    return val;
  });
  saved[mode] = values;
  if (window.parent !== window && !replay) {
    window.parent.postMessage({motionMode:mode, values}, location.protocol === 'file:' ? '*' : location.origin);
  }
  const data = window.models[mode](...values);
  const drive = mode === 'drive';
  const end = data.points.at(-1);
  const results = drive ? [[end.x,'m'], [end.y,'m'], [data.omega,'rad/s']]
    : [[data.overshoot,'%'], [data.error,'m'], [data.iae,'m·s']];
  select('#stats').innerHTML = results.map(([v,unit],i) =>
    '<div>'+labels[mode][3][i]+'<b>'+fixed(v, drive || i === 0 ? 2 : 3)+' '+unit+'</b></div>').join('');

  // Keep equal scales in world coordinates so circular paths remain circular.
  const xs = data.points.map(p => drive ? p.x : p.t);
  const ys = data.points.map(p => drive ? p.y : p.x);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const y0 = Math.min(...ys), y1 = Math.max(...ys, drive ? 0 : 1.1);
  const scale = Math.min(380 / Math.max(.01,x1-x0), 182 / Math.max(.25,y1-y0));
  const X = x => 266 + (x - (x0+x1)/2) * (drive ? scale : 47.5);
  const Y = y => 126 - (y - (y0+y1)/2) * (drive ? scale : 182/(y1-y0));
  let grid = '';
  function label(x,y,txt) {
    return '<text x="'+x+'" y="'+y+'" fill="#b2c8d5" font-size="15" text-anchor="middle" font-family="monospace">'+txt+'</text>';
  }
  for (let i=0; i<=4; i++) {
    const x = 76 + i*95, y = 35+i*45.5;
    const tickX = (x0+x1)/2 + (x-266)/(drive ? scale : 47.5);
    const tickY = (y0+y1)/2 + (126-y)/(drive ? scale : 182/(y1-y0));
    grid += '<path d="M'+x+' 24V229 M65 '+y+'H467" stroke="#283e4c"/>';
    grid += label(x,250,fixed(tickX,drive ? 2 : 0)) + label(33,y+5,fixed(tickY,2));
  }
  grid += label(462,270,drive ? 'x / m' : 't / s') + label(39,17,drive ? 'y / m' : 'x / m');
  if (!drive) grid += '<path d="M65 '+Y(1)+'H467" stroke="#ffce85" stroke-width="2" stroke-dasharray="5 5"/>';
  const path = xs.map((x,i) => fixed(X(x))+','+fixed(Y(ys[i])));
  svg.innerHTML = grid + '<circle cx="'+X(0)+'" cy="'+Y(0)+'" r="5" fill="#ffce85"/>'+
    '<polyline stroke="#7af5d4" stroke-width="3" fill="none"/><g fill="#7af5d4">'+
    (drive ? '<path stroke="#07141b" d="M15 0L-9 -9L-5 0L-9 9Z"/>' : '<circle r="5"/>')+'</g>';
  const trace = svg.querySelector('polyline');
  const marker = svg.querySelector('g');
  let drawn = -1;
  function draw(i) {
    if (i === drawn) return;
    drawn = i;
    trace.setAttribute('points',path.slice(0,i+1).join(' '));
    const turn = drive ? -data.points[i].yaw * 180/Math.PI : 0;
    marker.setAttribute('transform','translate('+X(xs[i])+' '+Y(ys[i])+') rotate('+turn+')');
  }
  if (!replay) return draw(path.length-1);
  const start = performance.now();
  function frame(now) {
    const progress = Math.min(1,Math.max(0,(now-start)/(1000*end.t)));
    draw(Math.floor(progress*(path.length-1)));
    if (progress < 1) animation = requestAnimationFrame(frame);
  }
  animation = requestAnimationFrame(frame);
}

for (const id of ['play','reset','badge']) select('#'+id).textContent = labels[id];
select('#drive').onclick = () => show('drive');
select('#pid').onclick = () => show('pid');
select('#play').onclick = () => update(true);
select('#reset').onclick = () => { delete saved[mode]; show(mode); };
select('#controls').oninput = () => update();
show(initial);

// Fit the embedded workbench without a second vertical scrollbar.
if (window.parent !== window && 'ResizeObserver' in window) {
  const observer = new ResizeObserver(() => {
    window.parent.postMessage({labHeight: Math.ceil(document.body.getBoundingClientRect().height)}, '*');
  });
  observer.observe(document.body);
}
