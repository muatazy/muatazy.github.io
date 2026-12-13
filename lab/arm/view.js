'use strict';
const translations = {
  en: {
    badge:'SIMULATION  /  2R',heading:'Two-link arm',
    hint:'Drag the crosshair or move the sliders. Switch the elbow angle sign to see both solutions. The dashed line shows the other pose.',
    axes:['Target X','Target Y'], reach:'Full reach',outside:'Too far',reset:'Reset',
    positive:'Positive elbow angle',negative:'Negative elbow angle',
    ok:'Reachable · two solutions',edge:'Singular · both solutions coincide',
    inside:'Inside the 100 mm dead zone',far:'Beyond the 540 mm reach'
  },
  zh: {
    badge:'仿真  /  2R',heading:'二连杆机械臂',
    hint:'拖动十字标记或调整滑块。切换肘关节角的正负号查看两种解，虚线表示另一姿态。',
    axes:['目标 X','目标 Y'],reach:'完全伸展',outside:'超出范围',reset:'重置',
    positive:'正肘关节角',negative:'负肘关节角',ok:'可达 · 两种解',edge:'奇异位形 · 两解重合',
    inside:'位于半径 100 毫米的不可达区域内',far:'超出 540 毫米的最大臂展'
  },
  ar: {
    badge:'محاكاة  /  مفصلان',heading:'ذراع بمفصلين',
    hint:'اسحب علامة الهدف أو حرّك المؤشرين. بدّل إشارة زاوية المرفق لرؤية الحلّين. الخط المتقطّع يمثّل الوضع الآخر.',
    axes:['الهدف أفقيًا','الهدف رأسيًا'],reach:'أقصى امتداد',outside:'خارج المدى',reset:'ضبط أولي',
    positive:'زاوية مرفق موجبة',negative:'زاوية مرفق سالبة',ok:'يمكن الوصول بحلّين',edge:'وضع حرج يتطابق فيه الحلّان',
    inside:'داخل المنطقة غير المتاحة، نصف قطرها ١٠٠ مم',far:'أبعد من المدى الأقصى البالغ ٥٤٠ مم'
  }
};
const selected = new URLSearchParams(location.search).get('lang');
const locale = ['ar','zh'].includes(selected) ? selected : 'en';
const words=translations[locale];
document.title = words.heading + ' · Muataz Yahya';
document.documentElement.lang=locale;
document.documentElement.dir=locale==='ar'?'rtl':'ltr';
const el = id=>document.getElementById(id);
const svg = el('plane');
const degrees = angle=>angle*180/Math.PI;
const label = angle=>degrees(angle).toFixed(1)+'°';
let sign=1;
for (const id of ['heading','hint','badge','reach','outside','reset']) el(id).textContent=words[id];
for (const id of ['positive','negative']) el(id).setAttribute('aria-label',el(id).textContent+' · '+words[id]);
el('controls').innerHTML=words.axes.map((name,i)=>
  '<label for="t'+i+'">'+name+'<output for="t'+i+'" id="v'+i+'"></output></label>'+
  '<input id="t'+i+'" type="range" min="-600" max="600" step="1">').join('');

function update(x,y) {
  // Controls show millimetres, the model uses SI, and the display flips world Y.
  [x,y].forEach((v,i)=>{
    el('t'+i).value=v;
    el('v'+i).textContent=v+' mm';
    el('t'+i).setAttribute('aria-valuetext',v+' mm');
  });
  el('positive').setAttribute('aria-pressed',String(sign===1));
  el('negative').setAttribute('aria-pressed',String(sign===-1));
  const pose=arm.solve(.32,.22,x/1000,y/1000,sign);
  el('cursor').setAttribute('transform','translate('+x*.36+' '+(-y*.36)+')');
  el('machine').style.display=pose.reachable?'':'none';
  el('other').style.display=pose.reachable && !pose.singular?'':'none';
  const state=pose.reachable ? (pose.singular?'edge':'ok') : (pose.reason==='inside'?'inside':'far');
  el('state').textContent=words[state];
  el('state').classList.toggle('warn',state!=='ok');
  svg.setAttribute('aria-label',words.heading+' · ('+x+', '+y+') mm · '+words[state]);
  el('q1').textContent=pose.reachable?label(pose.q1):'—';
  el('q2').textContent=pose.reachable?label(pose.q2):'—';
  if (!pose.reachable) return;
  const mirror=arm.solve(.32,.22,x/1000,y/1000,-sign);
  el('other').setAttribute('d','M0 0L'+mirror.elbow.x*360+' '+(-mirror.elbow.y*360)+'L'+x*.36+' '+(-y*.36));
  el('baseArm').setAttribute('transform','rotate('+(-degrees(pose.q1))+')');
  el('forearm').setAttribute('transform','translate('+pose.elbow.x*360+' '+(-pose.elbow.y*360)+') rotate('+(-degrees(pose.q1+pose.q2))+')');
}

function refresh(){ update(el('t0').valueAsNumber,el('t1').valueAsNumber); }
el('controls').oninput=refresh;
el('positive').onclick=()=>{sign=1; refresh();};
el('negative').onclick=()=>{sign=-1; refresh();};
el('reach').onclick=()=>update(540,0);
el('outside').onclick=()=>update(565,160);
el('reset').onclick=()=>{sign=1; update(360,220);};
function drag(e) {
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const clamp=v=>Math.max(-600,Math.min(600,Math.round(v/.36)));
  update(clamp(point.x),clamp(-point.y));
}
svg.onpointerdown=e=>{if(e.isPrimary){svg.setPointerCapture(e.pointerId);drag(e);}};
svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))drag(e);};
el('reset').click();
if (parent !== window && 'ResizeObserver' in window) {
  new ResizeObserver(()=>parent.postMessage({labHeight:Math.ceil(document.body.getBoundingClientRect().height)},'*'))
    .observe(document.body);
}
