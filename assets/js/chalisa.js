(function () {
  var body = document.body;
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ---- script switcher ---- */
  var segBtns = document.querySelectorAll('[data-script]');
  function setScript(s) {
    body.classList.remove('s-hi', 's-te', 's-en');
    body.classList.add('s-' + s);
    segBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.script === s ? 'true' : 'false'); });
    store('hc-script', s);
  }
  segBtns.forEach(function (b) { b.addEventListener('click', function () { setScript(b.dataset.script); }); });
  var saved = store('hc-script');
  if (saved === 'hi' || saved === 'te' || saved === 'en') setScript(saved);

  /* ---- meanings ---- */
  var mt = document.getElementById('showMeaning');
  function setMeaning(on) { body.classList.toggle('no-meaning', !on); mt.checked = on; store('hc-meaning', on ? '1' : '0'); }
  mt.addEventListener('change', function () { setMeaning(mt.checked); });
  if (store('hc-meaning') === '0') setMeaning(false);

  /* ---- audio player (only when the page has one) ---- */
  var audio = document.getElementById('audio');
  if (!audio) return;
  var playBtn = document.getElementById('playBtn');
  var icon = document.getElementById('playIcon');
  var seek = document.getElementById('seek');
  var timeText = document.getElementById('timeText');
  var trackText = document.getElementById('trackText');
  var fileInput = document.getElementById('fileInput');
  var player = document.getElementById('player');
  var hasAudio = true, timings = null, active = -1;
  var verses = Array.prototype.slice.call(document.querySelectorAll('.verse'));
  var PLAY = 'M7 4.5v15l13-7.5z', PAUSE = 'M6 4.5h4v15H6zM14 4.5h4v15h-4z';

  function fmt(t) { if (!isFinite(t)) return '0:00'; var m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + (s < 10 ? '0' : '') + s; }
  function setNoAudio() {
    hasAudio = false;
    trackText.innerHTML = 'Add a recording <small>Choose an audio file, or place hanuman-chalisa.mp3 in assets/audio</small>';
  }
  audio.addEventListener('error', setNoAudio);
  audio.addEventListener('loadedmetadata', function () { hasAudio = true; timeText.textContent = fmt(0) + ' / ' + fmt(audio.duration); });
  audio.addEventListener('play', function () { icon.setAttribute('d', PAUSE); playBtn.setAttribute('aria-label', 'Pause'); player.classList.remove('hidden'); });
  audio.addEventListener('pause', function () { icon.setAttribute('d', PLAY); playBtn.setAttribute('aria-label', 'Play Hanuman Chalisa'); });
  audio.addEventListener('timeupdate', function () {
    if (audio.duration) seek.value = Math.round(audio.currentTime / audio.duration * 1000);
    timeText.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
    if (timings) follow(audio.currentTime);
  });
  seek.addEventListener('input', function () { if (audio.duration) audio.currentTime = seek.value / 1000 * audio.duration; });
  playBtn.addEventListener('click', function () {
    if (!hasAudio) { fileInput.click(); return; }
    if (audio.paused) audio.play().catch(setNoAudio); else audio.pause();
  });
  fileInput.addEventListener('change', function () {
    var f = fileInput.files && fileInput.files[0];
    if (!f) return;
    audio.src = URL.createObjectURL(f);
    hasAudio = true;
    trackText.innerHTML = f.name.replace(/</g, '') + ' <small id="timeText"></small>';
    timeText = document.getElementById('timeText');
    timings = null; clearActive();
    audio.play();
  });

  /* Optional line-by-line sync: assets/audio/timings.json = [start seconds of each of the 43 verses] */
  fetch('assets/audio/timings.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (t) {
    if (Array.isArray(t) && t.length === verses.length) {
      timings = t;
      verses.forEach(function (v, i) {
        v.classList.add('timed');
        v.addEventListener('click', function () { if (hasAudio) { audio.currentTime = timings[i]; audio.play(); } });
      });
    }
  }).catch(function () {});
  function clearActive() { if (active > -1) verses[active].classList.remove('active'); active = -1; }
  function follow(t) {
    var i = -1;
    for (var k = 0; k < timings.length; k++) if (t >= timings[k]) i = k;
    if (i === active) return;
    clearActive();
    if (i > -1) {
      active = i; verses[i].classList.add('active');
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      verses[i].scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  /* Keep the player out of the way of the puja tray */
  var hero = document.querySelector('.puja');
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      var heroVisible = en[0].intersectionRatio > 0.35;
      player.classList.toggle('hidden', heroVisible && audio.paused);
    }, { threshold: [0, 0.35, 1] }).observe(hero);
  }

  /* Puja scene can ask to start the Chalisa */
  window.addEventListener('hc:chant', function () { if (hasAudio && audio.paused) audio.play().catch(function () {}); });
})();
