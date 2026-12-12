'use strict';
window.addEventListener('message', event => {
  const demo = document.querySelector('iframe');
  if (!demo || event.source !== demo.contentWindow || event.origin !== (location.protocol === 'file:' ? 'null' : location.origin)) return;
  const height = event.data?.labHeight;
  if (Number.isInteger(height) && height >= 200 && height <= 1400) {
    demo.style.height = (height + 4) + 'px';
  }
});
