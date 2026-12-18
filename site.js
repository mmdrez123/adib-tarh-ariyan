(()=>{
 const root=document.documentElement, toggle=document.getElementById('appearance');
 const system=matchMedia('(prefers-color-scheme: dark)');
 let choice;
 try{choice=localStorage.getItem('adib-theme')}catch{}
 function apply(){
   const dark=choice?choice==='dark':system.matches;
   root.dataset.theme=dark?'dark':'light';
   toggle.setAttribute('aria-pressed',String(dark));
   toggle.title=dark?'تغییر به حالت روشن':'تغییر به حالت تاریک';
   document.querySelector('meta[name=theme-color]')?.setAttribute('content',dark?'#101113':'#ffffff');
 }
 toggle.onclick=()=>{
   choice=root.dataset.theme==='dark'?'light':'dark';
   apply();
   try{localStorage.setItem('adib-theme',choice)}catch{}
 };
 system.addEventListener('change',apply);
 apply();
})();
(()=>{
 const $=id=>document.getElementById(id);
 function menu(open){$('links').classList.toggle('open',open);$('menu').setAttribute('aria-expanded',open)}
 $('menu').onclick=()=>menu(!$('links').classList.contains('open'));
 document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)});
 const photos=[
 ['gearbox','نمای برش‌خوردهٔ گیربکس','با برداشتن بخشی از پوسته می‌توان مسیر انتقال حرکت بین محورهای گیربکس را دید. این نما جای چرخ‌دنده‌ها، شفت‌ها و تکیه‌گاه‌ها را نسبت به هم نشان می‌دهد.'],
 ['assembly','نمای انفجاری مجموعه','وقتی اجزا در امتداد محور از هم فاصله می‌گیرند، ترتیب نصب و جهت قرارگیری هر قطعه روشن می‌شود. از این نما در راهنمای مونتاژ و تعمیرات استفاده می‌شود.'],
 ['impeller','پروانهٔ صنعتی','انحنا و فاصلهٔ پره‌ها در طول مسیر عبور سیال تغییر می‌کند. در مهندسی معکوس پروانه، ثبت شکل سه‌بعدی این سطوح برای بازسازی هندسهٔ قطعه اهمیت دارد.'],
 ['hook','مجموعهٔ قلاب جرثقیل','مدل سه‌بعدی، محل قرارگیری قلاب، پوسته و قرقره‌ها را در کنار هم نشان می‌دهد. پیش از تهیهٔ نقشهٔ هر جزء می‌توان ارتباط آن را با سایر اجزا بررسی کرد.']
 ];
 let index=0;
 const buttons=photos.map(([id,text],i)=>{
  const button=document.createElement('button');button.innerHTML='<img src="assets/'+id+'.jpg" alt="'+text+'">';
  button.onclick=()=>show(i);$('thumbs').append(button);return button
 });
 function show(n){
  index=(n+photos.length)%photos.length;const [id,title,desc]=photos[index];
  for(const img of [$('photo'),$('big')]){img.src='assets/'+id+'.jpg';img.alt=title}
  $('seq').textContent=['۰۱','۰۲','۰۳','۰۴'][index]+' / ۰۴';
  $('label').textContent=$('title').textContent=title;$('desc').textContent=desc;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
 }
 show(0);
 $('next').onclick=$('forward').onclick=()=>show(index+1);
 $('prev').onclick=$('back').onclick=()=>show(index-1);
 $('enlarge').onclick=()=>$('large').showModal();$('close').onclick=()=>$('large').close();
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape')menu(false);
  if(!$('large').open&&!e.target.closest('.showcase'))return;
  if(e.key==='ArrowLeft')show(index+1);
  if(e.key==='ArrowRight')show(index-1)
 });
 for(let el of [$('enlarge'),$('big')]){
  let start;
  el.ontouchstart=e=>start=e.touches[0].clientX;
  el.ontouchend=e=>{const dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>50){e.preventDefault();show(index+Math.sign(dx))}}
 }
})();
(()=>{
 const view=document.querySelector('#viewport'),canvas=document.querySelector('#gear'),studio=document.querySelector('.studio');
 const modes=[...document.querySelectorAll('[data-scene]')];
 function fallback(){
  view.classList.remove('ready');studio.classList.add('flat');
  document.querySelector('.guide').textContent='برای دیدن اجزای چرخ‌دنده، یکی از سه نما را انتخاب کنید.';
  for(const button of modes)button.onclick=()=>{
   document.getElementById('poster').src='assets/'+button.dataset.scene+'.webp';
   modes.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  };
  modes[0].click();
 }
 canvas.addEventListener('webglcontextlost',fallback);
 if(!window.WebGLRenderingContext||!canvas.getContext('webgl2',{alpha:true,antialias:true})){fallback();return}
 const src=document.createElement('script');src.src='assets/model.js';src.onerror=fallback;
 src.onload=()=>{if(!view.classList.contains('ready'))fallback()};
 document.head.appendChild(src);
})();
for(const side of document.querySelectorAll('[data-card]')){
  side.onclick=()=>{
    const preview=document.getElementById('cardPreview');
    const picture=preview.querySelector('img');
    picture.src=side.firstElementChild.src;
    picture.alt=side.firstElementChild.alt;
    preview.showModal();
  }
}
