const closesAt = Date.parse('2027-01-02T00:00:00+08:00');
const play = document.querySelector('#play');
const result = document.querySelector('#result');
const expired = document.querySelector('#expired');
const ball = document.querySelector('#ball');
const instruction = document.querySelector('#instruction');
const claim = document.querySelector('#claim');
const phone = document.querySelector('#phone');
const message = document.querySelector('#message');
const restart = document.querySelector('#restart');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let revealTimer;

function checkExpiry() {
  if (Date.now() < closesAt) return false;
  clearTimeout(revealTimer);
  claim.reset();
  phone.value = '';
  play.hidden = result.hidden = true;
  expired.hidden = false;
  return true;
}

function reset(focusBall = false) {
  if (checkExpiry()) return;
  clearTimeout(revealTimer);
  claim.reset();
  phone.value = '';
  message.textContent = '';
  claim.append(message);
  claim.hidden = false;
  ball.disabled = false;
  ball.setAttribute('aria-label', 'Tap to open the ball');
  play.classList.remove('opened', 'revealing');
  instruction.textContent = 'Tap the ball to open it';
  result.hidden = true;
  play.hidden = false;
  if (focusBall) ball.focus();
}

const burst = document.querySelector('.burst');
for (let index = 0; index < 16; index += 1) {
  const particle = document.createElement('span');
  const angle = index * Math.PI / 8;
  const distance = index % 2 ? 38 : 28;
  particle.style.setProperty('--x', `${Math.cos(angle) * distance}vmin`);
  particle.style.setProperty('--y', `${Math.sin(angle) * distance}vmin`);
  burst.append(particle);
}

ball.addEventListener('click', () => {
  if (checkExpiry()) return;
  if (!play.classList.contains('opened')) {
    play.classList.add('opened');
    ball.setAttribute('aria-label', 'Tap again to reveal the voucher');
    instruction.textContent = 'Tap again to reveal your voucher';
    return;
  }
  ball.disabled = true;
  play.classList.add('revealing');
  revealTimer = setTimeout(() => {
    if (checkExpiry()) return;
    play.hidden = true;
    result.hidden = false;
    document.querySelector('#voucher-title').focus();
  }, reducedMotion.matches ? 0 : 320);
});

const keypad = document.querySelector('.keypad');
for (const digit of '1234567890') {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = digit;
  button.addEventListener('click', () => {
    if (!checkExpiry() && phone.value.length < phone.maxLength) phone.value += digit;
  });
  keypad.append(button);
}
phone.addEventListener('input', () => { phone.value = phone.value.replace(/[^0-9]/g, ''); });
document.querySelector('[data-erase]').addEventListener('click', () => {
  if (!checkExpiry()) phone.value = phone.value.slice(0, -1);
});
claim.addEventListener('submit', event => {
  event.preventDefault();
  if (checkExpiry()) return;
  const matches = phone.value === '100000000';
  phone.value = '';
  message.textContent = matches ? 'Sample voucher claimed.' : 'Use the demo number shown above.';
  if (matches) {
    claim.after(message);
    claim.hidden = true;
    restart.focus();
  }
});
restart.addEventListener('click', () => reset(true));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) checkExpiry();
});
reset();
if (!expired.hidden) {
  document.title = 'Lucky Draw Demo Ended';
} else {
  setTimeout(checkExpiry, closesAt - Date.now());
}
