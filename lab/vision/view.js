'use strict';
const copy = {
  en: {
    heading:'Is the bore open?', badge:'SYNTHETIC', overlayText:'Show sampling regions',
    openPart:'Through-hole', solidPart:'Solid blank', miss:'Replay a mistake', reset:'Reset',
    sliders:['Light level','Horizontal offset','Glare'], methods:['Intensity','Center / rim','Logistic model'],
    match:'Model correct', error:'Model error', center:'Center',rim:'Rim',
    explain:'The model compares the center with the surrounding metal. Try dimming a solid blank.',
    failed:'The fixed sampling areas can miss an offset bore. Glare can also make a hole appear solid.',
    simple:'The fixed brightness rule missed this part. The surrounding metal gives the model a reference.',
    toggle:'Compare two test sets', columns:['Method','Standard','Stress'],
    note:'Correct classifications out of 400 per set. Stress scenes vary lighting, offset and glare more widely. No camera or physical parts were used.'
  },
  zh: {
    heading:'中心孔是否打通？', badge:'模拟图像', overlayText:'显示采样区域',
    openPart:'有通孔',solidPart:'实心件',miss:'重现误判',reset:'重置',
    sliders:['光照强度','水平偏移','眩光'],methods:['亮度阈值','中心与边缘比值','逻辑回归'],
    match:'模型判断正确',error:'模型误判',center:'中心',rim:'边缘',
    explain:'模型把中心亮度与周围金属作比较。试试降低实心件的光照强度。',
    failed:'固定采样区可能偏离孔的位置。眩光也可能使通孔看起来像实心件。',
    simple:'固定亮度阈值判断错误。周围金属为模型提供了亮度参考。',
    toggle:'对比两组测试',columns:['方法','常规','压力测试'],
    note:'每组 400 张图像，表中列出正确分类的数量。压力测试包含更大的光照、偏移和眩光变化。未使用真实相机或零件。'
  },
  ar: {
    heading:'هل القطعة مثقوبة؟',badge:'محاكاة',overlayText:'إظهار منطقتي القياس',
    openPart:'مثقوبة',solidPart:'مصمتة',miss:'جرّب حالة خطأ',reset:'ضبط أولي',
    sliders:['الإضاءة','الانزياح الأفقي','الوهج'],methods:['سطوع المركز','نسبة المركز للحافة','الانحدار اللوجستي'],
    match:'تصنيف النموذج صحيح',error:'النموذج أخطأ',center:'المركز',rim:'الحافة',
    explain:'يقارن النموذج سطوع المركز بالمعدن حوله. اختر قطعة مصمتة وجرّب تخفيف الإضاءة.',
    failed:'قد تبتعد الفتحة عن منطقة القياس الثابتة، وقد يجعلها الوهج تبدو كأنها معدن مصمت.',
    simple:'أخطأت قاعدة السطوع الثابتة. استفاد النموذج من سطوع المعدن المحيط كمرجع.',
    toggle:'قارن مجموعتي الاختبار',columns:['الطريقة','عادي','صعب'],
    note:'الأرقام تمثّل التصنيفات الصحيحة من أصل ٤٠٠ صورة لكل مجموعة. تتغيّر الإضاءة والوهج والانزياح أكثر في المجموعة الصعبة. لم تُستخدم كاميرا أو قطع حقيقية.'
  }
};
const code = new URLSearchParams(location.search).get('lang');
const locale = ['zh','ar'].includes(code) ? code : 'en';
const lang = copy[locale];
document.title = lang.heading + ' · Muataz Yahya';
document.documentElement.lang = locale;
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
const el = id => document.getElementById(id);
for (const id of ['heading','badge','overlayText','openPart','solidPart','reset','miss','toggle','note']) {
  el(id).textContent = lang[id];
}
const methods = ['fixed','ratio','learned'];
const sliders = [[.15,2,.01],[-20,20,.1],[0,1,.01]];
const {model, results, examples} = inspectionData;
const defaultFrame = {seed:2026, solid:false, args:[1,0,0]};
let frame;
const context = el('frame').getContext('2d');
el('sliders').innerHTML = sliders.map(([lo, hi, step],i) =>
  '<label for="p'+i+'">'+lang.sliders[i]+'<output for="p'+i+'" id="n'+i+'"></output></label>'+
  '<input type="range" id="p'+i+'" min="'+lo+'" max="'+hi+'" step="'+step+'">').join('');
el('head').innerHTML = '<tr>'+lang.columns.map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr>';
el('rows').innerHTML = methods.map((k,i) => '<tr><th scope="row">'+lang.methods[i]+'</th>'+
  [results.test[k],results.stress[k]].map(m => '<td><bdi>'+(m.tp+m.tn)+' / 400</bdi></td>').join('')+'</tr>').join('');

function render() {
  const {seed,solid,args} = frame;
  const pixels = inspection.scene(seed,solid,...args);
  const pred = inspection.predict(pixels,model);
  const img = context.createImageData(96,96);
  for (let i=0;i<pixels.length;i++) {
    const gray = pixels[i];
    img.data.set([gray,gray,gray,255],4*i);
  }
  context.putImageData(img,0,0);
  el('sample').textContent = '#'+seed;
  el('frame').setAttribute('aria-label', (solid ? lang.solidPart : lang.openPart)+' · '+lang.badge);
  el('openPart').setAttribute('aria-pressed',String(!solid));
  el('solidPart').setAttribute('aria-pressed',String(solid));
  args.forEach((v,i)=>{
    el('p'+i).value = v;
    const label = i === 1 ? v.toFixed(1)+' px' : (v*100).toFixed(0)+'%';
    el('n'+i).textContent=label;
    el('p'+i).setAttribute('aria-valuetext',label);
  });
  const wrong = pred.learned !== solid;
  el('answer').classList.toggle('wrong',wrong);
  el('answer').textContent = wrong ? lang.error : lang.match;
  el('scores').innerHTML = methods.map((k,i) => {
    const label = pred[k] ? lang.solidPart : lang.openPart;
    const match = pred[k] === solid;
    return '<div class="row"><span>'+lang.methods[i]+'</span><b class="'+(match?'':'wrong')+'">'+
      (match?'✓ ':'× ')+label+'</b></div>';
  }).join('');
  el('inputs').innerHTML = ['center','rim'].map(k =>
    '<div>'+lang[k]+'<b><bdi>'+pred[k].toFixed(1)+'</bdi></b></div>').join('');
  el('explain').textContent = wrong ? lang.failed : pred.fixed !== solid ? lang.simple : lang.explain;
}

// Replay uses the exact recorded floating-point inputs, even though controls show rounded values.
function load(source) {
  frame = {...source, args:[...source.args]};
  render();
}
el('openPart').onclick = () => { frame.solid=false; render(); };
el('solidPart').onclick = () => { frame.solid=true; render(); };
el('miss').onclick = () => load(examples[0]);
el('reset').onclick = () => {
  el('overlay').checked = true;
  el('regions').style.display = '';
  load(defaultFrame);
};
el('overlay').onchange = e => { el('regions').style.display = e.target.checked ? '' : 'none'; };
sliders.forEach((_,i)=>{el('p'+i).oninput = e => {frame.args[i]=e.target.valueAsNumber; render();};});
const replay = new URLSearchParams(location.search).get('example') === 'miss';
load(replay && examples.length ? examples[0] : defaultFrame);
if (parent !== window && 'ResizeObserver' in window) {
  new ResizeObserver(()=>parent.postMessage({labHeight:Math.ceil(document.body.getBoundingClientRect().height)},'*'))
    .observe(document.body);
}
