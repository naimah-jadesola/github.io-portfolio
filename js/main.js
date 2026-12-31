// Picture galleries: a project with two or more pictures gets arrows and a list of mini photos.
const galleries = new Map(); // project -> function that shows picture number i

document.querySelectorAll('.pics').forEach((box) => {
  const pics = [...box.querySelectorAll('.pic')];
  if (pics.length < 2) return;
  let now = 0;
  const stage = document.createElement('div');
  stage.className = 'stage';
  stage.append(...pics);

  const list = document.createElement('ul');
  list.className = 'minis';
  const buttons = pics.map((pic, i) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const mini = new Image();
    button.type = 'button';
    mini.src = pic.href;
    mini.alt = '';
    button.append(mini, pic.dataset.caption);
    button.addEventListener('click', () => select(i));
    item.append(button);
    list.append(item);
    return button;
  });

  function select(i) {
    now = (i + pics.length) % pics.length;
    pics.forEach((pic, n) => { pic.hidden = n !== now; });
    buttons.forEach((button, n) => button.toggleAttribute('aria-current', n === now));
  }

  [['prev', '\u2190', -1, 'Previous picture'], ['next', '\u2192', 1, 'Next picture']].forEach(([side, sign, step, label]) => {
    const arrow = document.createElement('button');
    arrow.type = 'button';
    arrow.className = 'arrow ' + side;
    arrow.textContent = sign;
    arrow.setAttribute('aria-label', label);
    arrow.addEventListener('click', () => select(now + step));
    stage.append(arrow);
  });

  box.append(stage, list);
  galleries.set(box.closest('article'), select);
  select(0);
});

// Pop-out pictures: click one and it grows out of its spot on the page.
const viewer = document.querySelector('#viewer');
const big = viewer.querySelector('img');
const caption = viewer.querySelector('p');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
let group = [];
let index = 0;
let closing = false;

// Where the big picture has to start so it sits on top of the small one.
function fromThumb() {
  const a = group[index].getBoundingClientRect();
  const b = big.getBoundingClientRect();
  const x = a.left + a.width / 2 - (b.left + b.width / 2);
  const y = a.top + a.height / 2 - (b.top + b.height / 2);
  return `translate(${x}px, ${y}px) scale(${a.width / b.width})`;
}

async function show(i) {
  index = (i + group.length) % group.length;
  const pic = group[index];
  galleries.get(pic.closest('article'))?.(index); // keep the page on the same picture
  const small = pic.querySelector('img');
  big.width = small.getAttribute('width');
  big.height = small.getAttribute('height');
  big.src = pic.href;
  big.alt = small.alt;
  caption.textContent = pic.dataset.caption;
  await big.decode().catch(() => {});
}

async function openPicture(pic) {
  group = [...pic.closest('article').querySelectorAll('.pic')];
  viewer.querySelectorAll('[data-go]').forEach((b) => { b.hidden = group.length < 2; });
  await show(group.indexOf(pic));
  if (viewer.open) return;
  viewer.showModal();
  document.documentElement.style.overflow = 'hidden';
  if (!calm.matches) {
    big.animate([{ transform: fromThumb() }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, 1.35, .4, 1)' });
  }
}

async function closePicture() {
  if (closing || !viewer.open) return;
  closing = true;
  if (!calm.matches) {
    await big.animate([{ transform: 'none' }, { transform: fromThumb(), opacity: 0.4 }], { duration: 200, easing: 'ease-in' }).finished.catch(() => {});
  }
  viewer.close();
  closing = false;
}

document.querySelectorAll('.pic').forEach((pic) => {
  pic.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return; // let people open it in a new tab
    event.preventDefault();
    openPicture(pic);
  });
});

viewer.addEventListener('click', (event) => {
  const go = event.target.closest('[data-go]');
  if (go) show(index + Number(go.dataset.go));
  else if (!event.target.closest('.bar') || event.target.closest('[data-close]')) closePicture();
});
viewer.addEventListener('cancel', (event) => { event.preventDefault(); closePicture(); }); // Esc key
viewer.addEventListener('close', () => { document.documentElement.style.overflow = ''; });
viewer.addEventListener('keydown', (event) => {
  if (group.length < 2) return;
  if (event.key === 'ArrowRight') show(index + 1);
  if (event.key === 'ArrowLeft') show(index - 1);
});

// Underlines the header link for the section on screen.
const links = [...document.querySelectorAll('.bar-top nav a[href^="#"]')];
function markCurrent() {
  let current = null;
  links.forEach((link) => {
    if (document.querySelector(link.hash).getBoundingClientRect().top < window.innerHeight * 0.4) current = link;
  });
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = links.at(-1);
  links.forEach((link) => link.classList.toggle('current', link === current));
}
window.addEventListener('scroll', markCurrent, { passive: true });
markCurrent();

// Keeps the copyright year up to date.
document.querySelector('#year').textContent = new Date().getFullYear();
