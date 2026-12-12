'use strict';
// A frame may only change its own height, even when the preview runs from disk.
window.addEventListener('message', event => {
  if (event.origin !== (location.protocol === 'file:' ? 'null' : location.origin)) return;
  const demo = Array.from(document.querySelectorAll('.experiment iframe'))
    .find(node=>node.contentWindow===event.source);
  const height = event.data?.labHeight;
  if (demo && Number.isInteger(height) && height >= 200 && height <= 1800) {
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
