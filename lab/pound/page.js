const one = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const header = one('header');
const menuButton = one('#toggle');
const pictures = all('.art img');
const home = one('#home');
const slides = [
  {
    caption: 'DESSERT LAB',
    zh: ['極致，','是算出來的。','原味磅蛋糕，從發酵奶油與杏仁粉開始。'],
    en: ['Precision,','in every slice.','Original pound cake with cultured butter and almond.']
  },
  {
    caption: 'CULTURED BUTTER',
    zh: ['第一口，','是奶油香。','選用發酵奶油，讓微酸襯出乳香。'],
    en: ['Butter,','up front.','Cultured butter brings a delicate tang to a rich crumb.']
  },
  {
    caption: 'HONEY',
    zh: ['最後，','一點蜂蜜。','讓甜味留在尾韻，給奶油香多一點空間。'],
    en: ['A hint','of honey.','A sweet finish that leaves room for the butter.']
  }
];
const fields = ['#lead','#line','#summary'].map(one);
let slide = 0;
let lang = 'zh';
function paintSlide(n) {
  slide = (n + slides.length) % slides.length;
  const item = slides[slide];
  fields.forEach((node,i) => { node.textContent = item[lang][i]; });
  one('#edition').textContent = item.caption;
  pictures.forEach((img,i) => {
    img.classList.toggle('current',i === slide);
    img.setAttribute('aria-hidden', i !== slide);
  });
  one('#counter').textContent = '0' + (slide + 1);
  one('.progress i').style.transform = 'translateX(' + slide * 100 + '%)';
}
function advance(direction) {
  paintSlide(slide + direction);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    one('.copy').animate([{opacity:0, transform:'translateY(12px)'},{opacity:1, transform:'none'}], {duration:420,easing:'ease-out'});
  }
}
paintSlide(0);
one('.next').onclick = () => advance(1);
one('.prev').onclick = () => advance(-1);
let start;
home.addEventListener('pointerdown', e => {
  if (e.isPrimary && !e.target.closest('button,a')) start = [e.clientX,e.clientY];
});
home.addEventListener('pointercancel', () => { start = null; });
home.addEventListener('pointerup', e => {
  if (!start || !e.isPrimary) return;
  const dx = e.clientX - start[0];
  if (Math.abs(dx) > Math.max(48, 1.5 * Math.abs(e.clientY - start[1]))) advance(dx < 0 ? 1 : -1);
  start = null;
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
  if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || one('dialog[open]') ||
      header.classList.contains('open') || home.getBoundingClientRect().bottom < innerHeight / 2) return;
  if (e.key === 'ArrowLeft') advance(-1);
  if (e.key === 'ArrowRight') advance(1);
});

function setMenu(open) {
  header.classList.toggle('open',open);
  menuButton.setAttribute('aria-expanded',open);
  one('#toggle use').setAttribute('href',open ? '#close' : '#menu');
}
menuButton.onclick = () => {
  setMenu(!header.classList.contains('open'));
  if (header.classList.contains('open')) one('nav a').focus({preventScroll:true});
};
document.addEventListener('click', e => {
  if (!e.target.closest('#toggle')) setMenu(false);
});
header.addEventListener('focusout',e => {
  if (e.relatedTarget && !header.contains(e.relatedTarget)) setMenu(false);
});
const links = all('nav a');
const spy = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    links.forEach(a => {
      if (a.hash === '#' + entry.target.id) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
},{rootMargin:'-45% 0px -45% 0px'});
all('section').forEach(section => spy.observe(section));

all('.choices').forEach(group => {
  const buttons = [...group.children];
  const texts = [...group.nextElementSibling.children];
  buttons.forEach((button,i) => {
    button.onclick = () => {
      buttons.forEach((b,j) => {
        b.setAttribute('aria-pressed',i === j);
        texts[j].hidden = i !== j;
      });
    };
  });
});
all('details').forEach(d => d.addEventListener('toggle', () => {
  if (d.open) all('details').forEach(other => { if (other !== d) other.open = false; });
}));

all('[data-open]').forEach(b => b.onclick = () => {
  if (b.closest('nav')) {
    setMenu(false);
    menuButton.focus({preventScroll:true});
  }
  one('#' + b.dataset.open).showModal();
});
all('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => {
    const r = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom)) dialog.close();
  });
});
const detail = one('#detail');
const slice = detail.querySelector('img');
const zoom = one('.zoom');
function setZoom(large) {
  detail.classList.toggle('large',large);
  zoom.setAttribute('aria-pressed',large);
  zoom.querySelector('use').setAttribute('href',large ? '#minus' : '#plus');
}
function aim(e) {
  const r = detail.getBoundingClientRect();
  slice.style.transformOrigin = (e.clientX-r.left) + 'px ' + (e.clientY-r.top) + 'px';
}
slice.onclick = e => {
  if (!detail.classList.contains('large')) aim(e);
  setZoom(!detail.classList.contains('large'));
};
zoom.onclick = () => {
  slice.style.transformOrigin = 'center';
  setZoom(!detail.classList.contains('large'));
};
slice.onpointermove = e => {
  if (detail.classList.contains('large')) aim(e);
};
detail.onclose = () => setZoom(false);

const translations = [];
for (const [key,attr] of [['en','textContent'],['label','aria-label'],['alt','alt']]) {
  all('[data-' + key + ']').forEach(el => {
    const zh = key === 'en' ? el.textContent : el.getAttribute(attr);
    translations.push(() => {
      const value = lang === 'zh' ? zh : el.dataset[key];
      if (key === 'en') el.textContent = value;
      else el.setAttribute(attr,value);
    });
  });
}
one('#language').onclick = () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant-TW' : 'en';
  document.title = lang === 'zh' ? 'Project.CD 甜點研究室｜原味磅蛋糕' : 'Project.CD Dessert Lab | Original Pound Cake';
  home.setAttribute('aria-roledescription',lang === 'zh' ? '輪播' : 'carousel');
  translations.forEach(apply => apply());
  paintSlide(slide);
};
