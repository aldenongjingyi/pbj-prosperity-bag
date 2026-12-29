const bootstrap = JSON.parse(document.querySelector('#fortune-bootstrap').textContent);
const entry = document.querySelector('#entry');
const open = document.querySelector('#open');
const motion = document.querySelector('#motion');
const choices = [...document.querySelectorAll('[data-kind]')];
const reveal = document.querySelector('#draw');
const masked = document.querySelector('#masked');
const feedback = document.querySelector('#feedback');
const next = document.querySelector('#next');
const status = document.querySelector('#status');
const welcome = document.querySelector('#step-open');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let phase = 'open';
let digits = '';
let kind;
let attempt;
let pending;
let timer;
let openTimer;
const bags = [...welcome.querySelectorAll('.bag')];

for (const celebration of document.querySelectorAll('.celebration')) {
  const isBagBurst = celebration.parentElement.id === 'step-choice';
  for (let index = 0; index < 18; index++) {
    const piece = document.createElement('span');
    const angle = index * Math.PI / 9;
    const distance = 55 + (index % 3) * 16;
    piece.className = isBagBurst
      ? ['coin', 'envelope', 'spark'][index % 3]
      : 'spark';
    piece.style.setProperty('--x', (Math.cos(angle) * distance / 100).toFixed(3));
    piece.style.setProperty('--y', (Math.sin(angle) * distance / 100).toFixed(3));
    piece.style.setProperty('--spin', index % 2 === 0 ? '210deg' : '-210deg');
    piece.style.setProperty('--delay', `${(index % 5) * 25}ms`);
    celebration.append(piece);
  }
}

function resetTimer() {
  clearTimeout(timer);
  if (phase !== 'open') {
    timer = setTimeout(reset, phase === 'voucher' ? 20000 : 60000);
  }
}

function activate(step, focus) {
  phase = step;
  const previous = document.querySelector('.step.active');
  previous.classList.remove('active', 'opening');
  previous.hidden = true;
  const current = document.querySelector('#step-' + step);
  current.hidden = false;
  current.classList.add('active');
  status.textContent = '';
  focus?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
  resetTimer();
}

function updateDigits(value) {
  digits = value;
  masked.textContent = '●'.repeat(digits.length);
  feedback.textContent = '';
  resetTimer();
}

function reset() {
  clearTimeout(openTimer);
  bags.forEach(bag => bag.classList.remove('chosen'));
  openTimer = undefined;
  pending?.abort();
  pending = null;
  reveal.disabled = false;
  updateDigits('');
  document.querySelector('#amount').textContent = '';
  kind = null;
  attempt = null;
  activate('open');
}

function start(bag = bags[1]) {
  if (phase !== 'open' || openTimer !== undefined) return;
  if (reducedMotion.matches) {
    activate('choice', choices[0]);
    return;
  }
  bag.classList.add('chosen');
  welcome.classList.add('opening');
  openTimer = setTimeout(() => {
    openTimer = undefined;
    activate('choice', choices[0]);
  }, 420);
}

open.addEventListener('click', () => start());
for (const bag of bags) {
  bag.addEventListener('click', () => start(bag));
}
next.addEventListener('click', reset);
document.querySelector('#cancel').addEventListener('click', reset);
window.addEventListener('pagehide', reset);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (phase !== 'open' || openTimer !== undefined)) reset();
});

if (window.DeviceMotionEvent && matchMedia('(pointer: coarse)').matches && window.isSecureContext) {
  motion.hidden = false;
  motion.addEventListener('click', async () => {
    try {
      if (typeof DeviceMotionEvent.requestPermission === 'function' &&
          await DeviceMotionEvent.requestPermission() !== 'granted') {
        status.textContent = 'Motion permission is off. Tap the bag to play.';
        return;
      }
      window.addEventListener('devicemotion', event => {
        const acceleration = event.acceleration;
        if (acceleration && Math.hypot(acceleration.x, acceleration.y, acceleration.z) > 17) start();
      });
      motion.hidden = true;
      status.textContent = 'Shake your device or tap the bag.';
    } catch {
      status.textContent = 'Motion is unavailable. Tap the bag to play.';
    }
  });
}

for (const choice of choices) {
  choice.addEventListener('click', () => {
    kind = choice.dataset.kind;
    // Use random bytes so retries also work in a local HTTP kiosk WebView.
    attempt = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte =>
      byte.toString(16).padStart(2, '0')).join('');
    activate('phone');
  });
}

function appendDigit(digit) {
  if (pending || (!digits && digit === '0')) return;
  if (digits.length < 10) updateDigits(digits + digit);
}

function erase() {
  if (!pending) updateDigits(digits.slice(0, -1));
}

for (const button of entry.querySelectorAll('[data-digit]')) {
  button.addEventListener('click', () => appendDigit(button.dataset.digit));
}
document.querySelector('#erase').addEventListener('click', erase);
document.querySelector('#clear').addEventListener('click', () => {
  if (!pending) updateDigits('');
});
document.addEventListener('keydown', event => {
  if (phase !== 'phone' || event.altKey || event.ctrlKey || event.metaKey) return;
  if (/^[0-9]$/.test(event.key)) appendDigit(event.key);
  else if (event.key === 'Backspace') erase();
  else if (event.key === 'Escape') reset();
  else if (event.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') entry.requestSubmit();
  else return;
  event.preventDefault();
});

entry.addEventListener('submit', async event => {
  event.preventDefault();
  if (pending || phase !== 'phone') return;
  if (!/^1[0-9]{8,9}$/.test(digits)) {
    feedback.textContent = 'Enter 9 or 10 digits starting with 1 after +60.';
    return;
  }
  if (bootstrap.shareDemo) {
    if (digits !== '100000000') {
      updateDigits('');
      feedback.textContent = 'Use the demo number shown above.';
      return;
    }
    updateDigits('');
    document.querySelector('#amount').textContent = kind === 'coins' ? 'RM 10' : 'RM 20';
    activate('voucher', next);
    return;
  }
  const controller = new AbortController();
  pending = controller;
  reveal.disabled = true;
  feedback.textContent = 'Checking your entry…';
  resetTimer();
  try {
    const csrf = document.cookie.split('; ').find(cookie => cookie.startsWith('csrftoken='))
      ?.slice('csrftoken='.length);
    const response = await fetch(bootstrap.draw, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf || '' },
      signal: controller.signal,
      body: JSON.stringify({
        campaign: bootstrap.campaign, kiosk: bootstrap.kiosk, mall: bootstrap.mall,
        kind, attempt, phone: '+60' + digits,
      }),
    });
    const result = await response.json();
    if (pending !== controller) return;
    updateDigits('');
    if (response.status === 410) {
      activate('choice', choices[0]);
      status.textContent = result.error;
    } else if (!response.ok) {
      feedback.textContent = result.error;
    } else {
      document.querySelector('#amount').textContent = 'RM ' + result.amount;
      activate('voucher', next);
    }
  } catch {
    if (pending === controller) feedback.textContent = 'Connection interrupted. Please try again.';
  } finally {
    if (pending === controller) {
      pending = null;
      reveal.disabled = false;
    }
  }
});
