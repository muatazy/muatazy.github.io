'use strict';
// Match the origin and the exact child window, including local file previews.
window.addEventListener('message', event => {
  if (event.origin !== (location.protocol === 'file:' ? 'null' : location.origin)) return;
  const demo = Array.from(document.querySelectorAll('.experiment iframe'))
    .find(node=>node.contentWindow===event.source);
  if (!demo) return;
  // Update the full-view link without accepting a URL from a child.
  const {motionMode, values, labHeight: height} = event.data ?? {};
  if (demo.parentElement.id === 'panel-motion' && ['drive','pid'].includes(motionMode) &&
      Array.isArray(values) && values.length === (motionMode === 'drive' ? 4 : 3) &&
      values.every(Number.isFinite)) {
    const query = new URLSearchParams({lang:new URL(demo.src).searchParams.get('lang'),
      mode:motionMode, values:values.join(',')});
    demo.parentElement.querySelector('.evidence a').setAttribute('href','lab/index.html?' + query);
  }
  if (Number.isInteger(height) && height >= 200 && height <= 1800) {
    demo.style.height = (height + 4) + 'px';
  }
});

function selectExperiment(key) {
  if (!['arm','vision','motion'].includes(key)) return;
  for (const button of document.querySelectorAll('button[data-select]')) {
    const active = button.dataset.select === key;
    button.setAttribute('aria-pressed',String(active));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
  }
}
document.addEventListener('click',event=>{
  const choice=event.target.closest('[data-select]');
  if (choice) selectExperiment(choice.dataset.select);
});
