/* BAREBONES PROJECTS® · native-caret companion. No input contents leave this document. */
(() => {
 'use strict';
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
 if(!ctx)return;
 for(const field of document.querySelectorAll('[data-night-field]')){
  const input=field.querySelector('input');if(!input)continue;
  const light=document.createElement('span');light.className='night-light';light.setAttribute('aria-hidden','true');field.append(light);
  let composing=false;
  function update(){
   const style=getComputedStyle(input);const index=input.selectionStart;
   // Native caret is authoritative; do not guess at bidi, selections or IME positions.
   if(composing||document.activeElement!==input||index===null||input.selectionEnd!==index||style.direction!=='ltr'||/[^\x20-\x7e]/.test(input.value)){light.dataset.visible='false';return}
   ctx.font=style.font || [style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(' ');
   const bounds=input.getBoundingClientRect(),host=field.getBoundingClientRect();
   const spacing=parseFloat(style.letterSpacing)||0;
   const x=bounds.left-host.left+parseFloat(style.paddingLeft)+ctx.measureText(input.value.slice(0,index)).width+spacing*index-input.scrollLeft;
   const y=bounds.top-host.top+bounds.height/2;
   light.style.left=Math.max(bounds.left-host.left,Math.min(x,bounds.right-host.left-2))+'px';
   light.style.top=y+'px';light.dataset.visible='true';
  }
  for(const event of ['input','focus','blur','click','keyup','select','scroll'])input.addEventListener(event,update);
  input.addEventListener('compositionstart',()=>{composing=true;update()});
  input.addEventListener('compositionend',()=>{composing=false;update()});
  document.addEventListener('selectionchange',update);
  window.addEventListener('resize',update);
 }
})();
