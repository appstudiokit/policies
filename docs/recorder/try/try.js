/** The preview: two clips for the record screen, and a picture of each of the other screens. */
const asked = new URLSearchParams(location.search);
const theme = asked.get('theme') || '';
const clip = document.getElementById('clip');
const still = document.getElementById('still');
const record = document.getElementById('record');
let recording = false;

/** Says that there is nothing to show, instead of a blank screen. */
function none() {
  document.getElementById('stage').hidden = true;
  document.getElementById('none').hidden = false;
}

/** Shows one screen: the record screen moves, the others are pictures. */
function show(view) {
  const home = view === 'home';
  clip.hidden = !home;
  record.hidden = !home;
  still.hidden = home;
  if (home) {
    clip.src = `${theme}/${recording ? 'recording' : 'idle'}.mp4`;
    clip.play().catch(() => {});
  } else {
    clip.pause();
    still.src = `${theme}/${view}.webp`;
  }
  for (const tab of document.querySelectorAll('nav button')) {
    tab.classList.toggle('on', tab.dataset.view === view);
  }
}

document.getElementById('name').textContent = asked.get('name') || '';
// A clip can fail on a poor connection, so the page offers to load it all again.
document.getElementById('retry').addEventListener('click', () => location.reload());
if (!/^[a-z0-9_]{1,32}$/.test(theme)) {
  none();
} else {
  clip.addEventListener('error', none);
  record.addEventListener('click', () => { recording = !recording; show('home'); });
  for (const tab of document.querySelectorAll('nav button')) {
    tab.addEventListener('click', () => show(tab.dataset.view));
  }
  show('home');
}
