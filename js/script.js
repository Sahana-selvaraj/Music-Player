(() => {
  const $ = (selector) => document.querySelector(selector);
  const audio = $('#audio');
  const fileInput = $('#fileInput');
  const tracks = [
    { id: 'demo-1', title: 'First Light', artist: 'VibeFlow Studio', album: 'A Little More Light', duration: 0, cover: 1, mood: 'Good energy', added: 'Just now', notes: [261.63, 329.63, 392, 493.88, 392, 329.63, 293.66, 349.23] },
    { id: 'demo-2', title: 'Soft Landing', artist: 'VibeFlow Studio', album: 'Small Hours', duration: 0, cover: 2, mood: 'Soft focus', added: 'Just now', notes: [220, 261.63, 329.63, 392, 329.63, 293.66, 261.63, 196] },
    { id: 'demo-3', title: 'Open Roads', artist: 'VibeFlow Studio', album: 'Somewhere New', duration: 0, cover: 3, mood: 'Late night drives', added: 'Just now', notes: [196, 246.94, 293.66, 369.99, 329.63, 293.66, 246.94, 220] },
    { id: 'demo-4', title: 'Golden Hour', artist: 'VibeFlow Studio', album: 'A Little More Light', duration: 0, cover: 4, mood: 'Golden hour', added: 'Just now', notes: [246.94, 293.66, 369.99, 440, 369.99, 329.63, 293.66, 246.94] },
    { id: 'demo-5', title: 'Room to Breathe', artist: 'VibeFlow Studio', album: 'Small Hours', duration: 0, cover: 5, mood: 'Soft focus', added: 'Just now', notes: [174.61, 220, 261.63, 329.63, 293.66, 261.63, 220, 196] },
    { id: 'demo-6', title: 'Little by Little', artist: 'VibeFlow Studio', album: 'Somewhere New', duration: 0, cover: 6, mood: 'Good energy', added: 'Just now', notes: [293.66, 349.23, 440, 523.25, 440, 392, 349.23, 293.66] }
  ];
  const extraSongs = [
    { mood: 'Good energy', album: 'Bright Side', titles: ['Daybreak Runner', 'Color in Motion', 'Upward Again', 'Pocketful of Blue', 'The Open Window', 'Easy Momentum', 'Small Victories', 'Sun on the Steps', 'Better Than Before', 'Wide Awake'] },
    { mood: 'Soft focus', album: 'Quiet Corners', titles: ['Cloud Language', 'Paper Lanterns', 'Slow Bloom', 'A Softer Shape', 'Stillwater Sketch', 'Between the Lines', 'Velvet Morning', 'Little Room', 'Gentle Current', 'Almost a Whisper'] },
    { mood: 'Late night drives', album: 'Night Signals', titles: ['Blue Exit Signs', 'After the Rain', 'Midnight Postcard', 'Empty Avenue', 'Headlights in June', 'Last Train Home', 'City in Reverse', 'Long Way Around', 'Window Seat', 'Neon Weather'] },
    { mood: 'Golden hour', album: 'Warm Light', titles: ['Honey on the Roof', 'Apricot Sky', 'Slow Sunday', 'Warmth Between Us', 'The Long Goodbye', 'Soft Gold', 'Porchlight', 'Daylight Drifting', 'Almost September', 'Evening Keepsake'] }
  ];
  const artistNames = ['June North', 'Mira Vale', 'Quiet Current', 'Blue Orchard', 'North Window', 'Vera Bloom', 'Afterglow Club', 'Paper Harbor', 'Milo Meadow', 'Soft Static'];
  const moodScales = {
    'Good energy': [60, 62, 64, 67, 69, 72, 74, 76],
    'Soft focus': [53, 55, 57, 60, 62, 64, 67, 69],
    'Late night drives': [48, 50, 53, 55, 57, 60, 62, 64],
    'Golden hour': [55, 57, 60, 62, 64, 67, 69, 72]
  };
  const midiHz = (note) => 440 * (2 ** ((note - 69) / 12));
  const melodyShape = [0, 2, 4, 3, 6, 4, 2, 1];
  for (const category of extraSongs) {
    category.titles.forEach((title, index) => {
      const scale = moodScales[category.mood];
      const shift = (index * 3 + Math.floor(index / 3)) % scale.length;
      const notes = melodyShape.map((step, noteIndex) => {
        const scaleIndex = (step + shift + (noteIndex === 4 && index % 2 ? 1 : 0)) % scale.length;
        const octave = index % 4 === 3 && noteIndex === 4 ? 12 : 0;
        return midiHz(scale[scaleIndex] + octave);
      });
      tracks.push({
        id: `extra-${category.mood.toLowerCase().replaceAll(' ', '-')}-${index + 1}`,
        title,
        artist: artistNames[(index + extraSongs.indexOf(category) * 2) % artistNames.length],
        album: category.album,
        duration: 0,
        cover: (tracks.length % 6) + 1,
        mood: category.mood,
        added: 'Just now',
        notes
      });
    });
  }
  let currentIndex = -1;
  let favorites = new Set(JSON.parse(localStorage.getItem('vibeflow-favorites') || '[]'));
  let autoplay = localStorage.getItem('vibeflow-autoplay') !== 'false';
  let shuffled = false;
  let repeat = 0;
  let shuffleBag = [];
  let toastTimer;
  let playlists = JSON.parse(localStorage.getItem('vibeflow-playlists') || '[]');
  let selectedPlaylist = null;
  let activeCategory = null;
  let pendingTrackId = null;
  let signedIn = localStorage.getItem('vibeflow-signed-in') !== 'false';

  const persistPlaylists = () => localStorage.setItem('vibeflow-playlists', JSON.stringify(playlists));
  function renderPlaylists() {
    $('#customPlaylists').innerHTML = playlists.map((playlist) => `<button class="custom-playlist-row${selectedPlaylist === playlist.id ? ' active' : ''}" data-playlist="${safeText(playlist.id)}"><span class="playlist-dot ${['dot-violet','dot-lime','dot-orange'][playlists.indexOf(playlist) % 3]}"></span><span>${safeText(playlist.name)}</span><small>${playlist.trackIds.length}</small></button>`).join('');
  }
  function renderLibrary() {
    const moods = ['Late night drives', 'Soft focus', 'Good energy', 'Golden hour'];
    const cards = moods.map((mood, index) => `<button class="library-card library-card-${index + 1}" data-library-mood="${safeText(mood)}"><span class="library-card-art">${['◒','◌','✳','☼'][index]}</span><strong>${safeText(mood)}</strong><span>${tracks.filter((track) => track.mood === mood).length} songs</span></button>`);
    const custom = playlists.map((playlist, index) => `<button class="library-card library-card-${index % 4 + 1}" data-library-playlist="${safeText(playlist.id)}"><span class="library-card-art">♫</span><strong>${safeText(playlist.name)}</strong><span>${playlist.trackIds.length} songs</span></button>`);
    $('#libraryGrid').innerHTML = [...cards, ...custom].join('');
  }
  function renderDiscover() {
    const moods = ['Late night drives', 'Soft focus', 'Good energy', 'Golden hour'];
    const cards = moods.map((mood, index) => `<button class="library-card library-card-${index + 1}" data-discover-mood="${safeText(mood)}"><span class="library-card-art">${['◒','◌','✳','☼'][index]}</span><strong>${safeText(mood)}</strong><span>${tracks.filter((track) => track.mood === mood).length} songs</span></button>`);
    const custom = playlists.map((playlist, index) => `<button class="library-card library-card-${index % 4 + 1}" data-discover-playlist="${safeText(playlist.id)}"><span class="library-card-art">♫</span><strong>${safeText(playlist.name)}</strong><span>${playlist.trackIds.length} songs</span></button>`);
    $('#discoverGrid').innerHTML = [...cards, ...custom].join('');
  }
  function updateCategorySelection() {
    document.querySelectorAll('[data-category]').forEach((button) => {
      const selected = !selectedPlaylist && button.dataset.category === activeCategory;
      button.classList.toggle('category-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    document.querySelectorAll('[data-mood]').forEach((button) => {
      const selected = !selectedPlaylist && button.dataset.mood === activeCategory;
      button.classList.toggle('category-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }
  function openPlaylistDialog(trackId = null) {
    pendingTrackId = trackId;
    $('#playlistDialogTitle').textContent = trackId ? 'Add to a playlist' : 'Create a playlist';
    $('#playlistDialogCopy').textContent = trackId ? 'Choose a collection or make a new one for this track.' : 'Give your collection a name and start building your own soundtrack.';
    $('#playlistSelectLabel').hidden = !trackId || playlists.length === 0;
    $('#playlistSelect').hidden = !trackId || playlists.length === 0;
    $('#playlistSelect').innerHTML = playlists.map((playlist) => `<option value="${safeText(playlist.id)}">${safeText(playlist.name)}</option>`).join('');
    $('#playlistSubmit').textContent = trackId && playlists.length ? 'Add track' : 'Create playlist';
    $('#playlistName').value = '';
    $('#playlistDialog').showModal();
    $('#playlistName').focus();
  }

  const fmt = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  };
  const safeText = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const notify = (message) => {
    const toast = $('#toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  };
  const persistFavorites = () => localStorage.setItem('vibeflow-favorites', JSON.stringify([...favorites]));

  // A quiet, original synthesized loop gives the fresh install something playable. Add local files at any time.
  function demoWav(notes, seed) {
    const rate = 12000, seconds = 12, count = rate * seconds, bytes = new ArrayBuffer(44 + count * 2), view = new DataView(bytes);
    const write = (offset, value) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
    write(0, 'RIFF'); view.setUint32(4, 36 + count * 2, true); write(8, 'WAVE'); write(12, 'fmt '); view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, count * 2, true);
    const beat = 0.75;
    for (let i = 0; i < count; i++) {
      const t = i / rate, step = Math.floor(t / beat) % notes.length, local = t % beat, freq = notes[step];
      const attack = Math.min(1, local / 0.04), release = Math.min(1, (beat - local) / 0.2), envelope = attack * release * (0.14 + 0.025 * Math.sin(t * 2.1 + seed));
      const fundamental = Math.sin(2 * Math.PI * freq * t + seed) * 0.72 + Math.sin(2 * Math.PI * freq * 2 * t + seed * 0.5) * 0.18 + Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.1;
      const value = Math.max(-1, Math.min(1, fundamental * envelope)); view.setInt16(44 + i * 2, value * 32767, true);
    }
    let binary = ''; const raw = new Uint8Array(bytes); for (let i = 0; i < raw.length; i++) binary += String.fromCharCode(raw[i]);
    return `data:audio/wav;base64,${btoa(binary)}`;
  }
  function getTrack(id) { return tracks.find((track) => track.id === id); }
  function artClass(track) { return `cover-${track.cover || 1}`; }
  function renderTracks(query = '') {
    const list = $('#trackList');
    const normalized = query.trim().toLowerCase();
    const playlist = selectedPlaylist && playlists.find((item) => item.id === selectedPlaylist);
    const visible = tracks.filter((track) => (!playlist || playlist.trackIds.includes(track.id)) && (!activeCategory || (activeCategory === 'Favorites' ? favorites.has(track.id) : track.mood === activeCategory)) && `${track.title} ${track.artist} ${track.album}`.toLowerCase().includes(normalized));
    list.innerHTML = visible.map((track, rowIndex) => {
      const active = tracks.indexOf(track) === currentIndex;
      return `<button class="track-row${active ? ' is-current' : ''}" data-track="${safeText(track.id)}" aria-label="Play ${safeText(track.title)} by ${safeText(track.artist)}"><span class="track-index">${rowIndex + 1}</span><span class="track-title-cell"><span class="track-cover ${artClass(track)}">${['✳','◌','◒','☼','✿','✦'][track.cover - 1] || '♫'}</span><span class="track-title"><strong>${safeText(track.title)}</strong><span>${safeText(track.artist)}</span></span></span><span class="track-album">${safeText(track.album)}</span><span class="track-date">${safeText(track.added)}</span><span class="track-duration">${track.duration ? fmt(track.duration) : '--:--'}</span><span><span class="track-like${favorites.has(track.id) ? ' liked' : ''}" data-like="${safeText(track.id)}" role="button" aria-label="${favorites.has(track.id) ? 'Unlike' : 'Like'} ${safeText(track.title)}">${favorites.has(track.id) ? '♥' : '♡'}</span><span class="track-add" data-add-track="${safeText(track.id)}" role="button" aria-label="Add ${safeText(track.title)} to playlist" title="Add to playlist">＋</span></span></button>`;
    }).join('');
    $('#emptyState').hidden = visible.length > 0 || normalized.length > 0;
    if (playlist && !visible.length && !normalized) {
      $('#emptyState').hidden = false;
      $('#emptyState').querySelector('h3').textContent = 'This playlist is ready for a soundtrack';
      $('#emptyState').querySelector('p').textContent = 'Use the + beside any song to add it here.';
      $('#emptyState').querySelector('#emptyUpload').hidden = true;
    } else {
      $('#emptyState').querySelector('h3').textContent = activeCategory === 'Favorites' ? 'No liked songs yet' : 'Your library is waiting';
      $('#emptyState').querySelector('p').textContent = activeCategory === 'Favorites' ? 'Like a song and it will show up here.' : 'Add a few audio files to start building your own soundtrack.';
      $('#emptyState').querySelector('#emptyUpload').hidden = false;
    }
    if (!visible.length && normalized) list.innerHTML = `<div class="empty-state"><div class="empty-icon">⌕</div><h3>No matches yet</h3><p>Try another title, artist, or album.</p></div>`;
  }
  function updateQueue() {
    const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % tracks.length, next = tracks[nextIndex];
    if (!next) return;
    $('#queuePeek').innerHTML = `<div class="mini-art ${artClass(next)}">✳</div><div><strong>${safeText(next.title)}</strong><span>${safeText(next.artist)}</span></div><span class="queue-time">${next.duration ? fmt(next.duration) : '--:--'}</span>`;
  }
  function updateLikeUI() {
    const track = tracks[currentIndex], liked = track && favorites.has(track.id);
    for (const selector of ['#nowLike', '#playerLike']) { const button = $(selector); button.classList.toggle('liked', !!liked); button.textContent = liked ? '♥' : '♡'; }
    $('#trackMenuTitle').textContent = track ? track.title : 'Choose a song';
    $('#trackMenuArtist').textContent = track ? track.artist : 'Artist appears here';
  }
  function updatePlaybackUI() {
    const playing = !audio.paused;
    $('#playButton').textContent = playing ? 'Ⅱ' : '▶'; $('#playButton').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    $('#heroPlay').innerHTML = `<span>${playing ? 'Ⅱ' : '▶'}</span> ${playing ? 'Pause mix' : 'Play mix'}`;
    renderTracks($('#searchInput').value); updateLikeUI();
  }
  function selectTrack(index, shouldPlay = true) {
    if (!tracks.length) return;
    currentIndex = (index + tracks.length) % tracks.length;
    document.body.classList.add('player-visible');
    $('.now-playing-panel').hidden = false;
    $('#playerBar').hidden = false;
    const track = tracks[currentIndex];
    if (track.demo) audio.src = URL.createObjectURL(track.file);
    else audio.src = demoWav(track.notes, currentIndex + 1);
    $('#nowTitle').textContent = track.title; $('#nowArtist').textContent = track.artist;
    $('#playerTitle').textContent = track.title; $('#playerArtist').textContent = track.artist;
    for (const el of [$('#nowArtwork'), $('#playerArtwork')]) { el.className = `${el === $('#nowArtwork') ? 'now-art' : 'player-art'} ${artClass(track)}`; }
    $('#nowArtwork').innerHTML = track.demo ? '' : `<div class="cover-shape"></div><span class="cover-word">VIBE<br /><i>FLOW</i></span><span class="cover-caption">— A SIDE / 0${currentIndex + 1} —</span>`;
    $('#playerArtwork').innerHTML = `<span class="player-art-symbol">${['✳','◌','◒','☼','✿','✦'][track.cover - 1] || '♫'}</span>`;
    audio.load(); $('#progressBar').value = 0; setRangeFill($('#progressBar'), 0); $('#currentTime').textContent = '0:00';
    renderTracks($('#searchInput').value); updateQueue(); updateLikeUI();
    if (shouldPlay) audio.play().catch(() => notify('Unable to play this audio file. Try another file.'));
  }
  function playNext() {
    if (!tracks.length) return;
    let next = (currentIndex + 1) % tracks.length;
    if (shuffled && tracks.length > 1) {
      if (!shuffleBag.length) shuffleBag = tracks.map((_, i) => i).filter((i) => i !== currentIndex).sort(() => Math.random() - 0.5);
      next = shuffleBag.shift();
    }
    selectTrack(next);
  }
  function togglePlay() {
    if (currentIndex < 0) { selectTrack(0); return; }
    if (audio.paused) audio.play().catch(() => notify('Unable to play this audio file.')); else audio.pause();
  }
  function setRangeFill(input, value) { input.style.setProperty('--value', `${value}%`); }
  function setFavorite(id) { if (favorites.has(id)) favorites.delete(id); else favorites.add(id); persistFavorites(); renderTracks($('#searchInput').value); updateLikeUI(); }

  $('#trackList').addEventListener('click', (event) => {
    const add = event.target.closest('[data-add-track]');
    if (add) { event.stopPropagation(); openPlaylistDialog(add.dataset.addTrack); return; }
    const like = event.target.closest('[data-like]');
    if (like) { event.stopPropagation(); setFavorite(like.dataset.like); return; }
    const row = event.target.closest('[data-track]'); if (row) selectTrack(tracks.findIndex((track) => track.id === row.dataset.track));
  });
  $('#playButton').addEventListener('click', togglePlay);
  $('#heroPlay').addEventListener('click', togglePlay);
  $('#nextButton').addEventListener('click', playNext);
  function playPrevious() {
    if (!tracks.length) return;
    if (currentIndex < 0) { selectTrack(0); return; }
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    selectTrack((currentIndex - 1 + tracks.length) % tracks.length);
  }
  $('#previousButton').addEventListener('click', playPrevious);
  // The compact arrows in the top bar are also track navigation controls.
  $('.round-arrow:not(.forward)').addEventListener('click', playPrevious);
  $('.round-arrow.forward').addEventListener('click', playNext);
  $('#nowLike').addEventListener('click', () => { if (tracks[currentIndex]) setFavorite(tracks[currentIndex].id); });
  $('#playerLike').addEventListener('click', () => { if (tracks[currentIndex]) setFavorite(tracks[currentIndex].id); });
  $('#heroSave').addEventListener('click', (event) => { event.currentTarget.classList.toggle('saved'); event.currentTarget.textContent = event.currentTarget.classList.contains('saved') ? '♥' : '♡'; notify(event.currentTarget.classList.contains('saved') ? 'Mix saved to your collection' : 'Mix removed from your collection'); });
  $('#shuffleButton').addEventListener('click', (event) => { shuffled = !shuffled; shuffleBag = []; event.currentTarget.classList.toggle('mode-on', shuffled); event.currentTarget.title = shuffled ? 'Shuffle on' : 'Shuffle (S)'; notify(shuffled ? 'Shuffle is on' : 'Shuffle is off'); });
  $('#repeatButton').addEventListener('click', (event) => { repeat = (repeat + 1) % 3; event.currentTarget.classList.toggle('mode-on', repeat > 0); event.currentTarget.classList.toggle('repeat-one', repeat === 2); event.currentTarget.setAttribute('aria-label', ['Repeat off', 'Repeat playlist', 'Repeat track'][repeat]); notify(['Repeat is off', 'Repeating playlist', 'Repeating this track'][repeat]); });
  $('#autoplayButton').addEventListener('click', (event) => { autoplay = !autoplay; localStorage.setItem('vibeflow-autoplay', String(autoplay)); event.currentTarget.classList.toggle('mode-on', autoplay); event.currentTarget.setAttribute('aria-label', `Autoplay ${autoplay ? 'on' : 'off'}`); event.currentTarget.title = `Autoplay ${autoplay ? 'on' : 'off'}`; notify(`Autoplay is ${autoplay ? 'on' : 'off'}`); });
  $('#progressBar').addEventListener('input', (event) => { if (audio.duration) { audio.currentTime = (Number(event.target.value) / 1000) * audio.duration; setRangeFill(event.target, Number(event.target.value) / 10); } });
  $('#volumeBar').addEventListener('input', (event) => { audio.volume = Number(event.target.value) / 100; audio.muted = false; $('#muteButton').textContent = audio.volume === 0 ? '◌' : '◖'; setRangeFill(event.target, Number(event.target.value)); });
  $('#muteButton').addEventListener('click', () => { audio.muted = !audio.muted; $('#muteButton').textContent = audio.muted ? '◌' : '◖'; notify(audio.muted ? 'Volume muted' : 'Volume on'); });
  audio.volume = 0.72;
  audio.addEventListener('play', updatePlaybackUI);
  audio.addEventListener('pause', updatePlaybackUI);
  audio.addEventListener('loadedmetadata', () => { const track = tracks[currentIndex]; if (track && !track.duration) track.duration = audio.duration; $('#totalTime').textContent = fmt(audio.duration); renderTracks($('#searchInput').value); updateQueue(); });
  audio.addEventListener('timeupdate', () => { $('#currentTime').textContent = fmt(audio.currentTime); const value = audio.duration ? audio.currentTime / audio.duration * 1000 : 0; $('#progressBar').value = value; setRangeFill($('#progressBar'), value / 10); });
  audio.addEventListener('ended', () => { if (repeat === 2) { audio.currentTime = 0; audio.play(); } else if (autoplay || repeat === 1) playNext(); else { audio.currentTime = 0; updatePlaybackUI(); } });
  audio.addEventListener('error', () => notify('This file could not be played. Try another audio file.'));

  function addFiles(files) {
    const accepted = [...files].filter((file) => file.type.startsWith('audio/') || /\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(file.name));
    if (!accepted.length) { notify('Choose an audio file to add to your library.'); return; }
    const added = accepted.map((file, index) => ({ id: `local-${Date.now()}-${index}`, title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), artist: 'Your library', album: 'Local files', duration: 0, cover: ((tracks.length + index) % 6) + 1, added: 'Just now', demo: true, file }));
    tracks.push(...added); renderTracks($('#searchInput').value); updateQueue(); notify(`${added.length} ${added.length === 1 ? 'song' : 'songs'} added to your library`);
    if (currentIndex < 0) selectTrack(tracks.length - added.length, false);
  }
  $('#uploadSidebar').addEventListener('click', () => fileInput.click());
  $('#emptyUpload').addEventListener('click', () => fileInput.click());
  $('#createPlaylist').addEventListener('click', () => openPlaylistDialog());
  fileInput.addEventListener('change', (event) => { addFiles(event.target.files); event.target.value = ''; });

  $('#playlistForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = $('#playlistName').value.trim();
    const targetId = $('#playlistSelect').value;
    if (name) {
      const playlist = { id: `playlist-${Date.now()}`, name, trackIds: pendingTrackId ? [pendingTrackId] : [] };
      playlists.push(playlist); selectedPlaylist = playlist.id; persistPlaylists(); renderPlaylists();
      $('#playlistDialog').close(); $('#pageHeading').innerHTML = `${safeText(name)} <span>playlist.</span>`; $('#pageIntro').textContent = `${playlist.trackIds.length} tracks · Your own collection`; renderTracks($('#searchInput').value); notify(`“${name}” playlist created`);
      pendingTrackId = null;
      return;
    }
    if (pendingTrackId && targetId) {
      const playlist = playlists.find((item) => item.id === targetId);
      if (!playlist.trackIds.includes(pendingTrackId)) playlist.trackIds.push(pendingTrackId);
      selectedPlaylist = playlist.id; persistPlaylists(); renderPlaylists(); $('#playlistDialog').close();
      $('#pageHeading').innerHTML = `${safeText(playlist.name)} <span>playlist.</span>`; $('#pageIntro').textContent = `${playlist.trackIds.length} tracks · Your own collection`; renderTracks($('#searchInput').value); notify(`Added to “${playlist.name}”`); pendingTrackId = null;
      return;
    }
    $('#playlistName').focus(); notify('Enter a name for your playlist.');
  });
  const closePlaylistDialog = () => { pendingTrackId = null; $('#playlistDialog').close(); };
  $('#closePlaylistDialog').addEventListener('click', closePlaylistDialog);
  $('#cancelPlaylist').addEventListener('click', closePlaylistDialog);

  $('#customPlaylists').addEventListener('click', (event) => {
    const button = event.target.closest('[data-playlist]'); if (!button) return;
    selectedPlaylist = button.dataset.playlist; activeCategory = null; const playlist = playlists.find((item) => item.id === selectedPlaylist);
    $('#pageHeading').innerHTML = `${safeText(playlist.name)} <span>playlist.</span>`; $('#pageIntro').textContent = `${playlist.trackIds.length} tracks · Your own collection`;
    document.querySelectorAll('.nav-item').forEach((item) => item.classList.remove('active')); renderPlaylists(); updateCategorySelection(); renderTracks($('#searchInput').value);
    $('#recentSection').scrollIntoView({ behavior: 'smooth', block: 'start' }); if (innerWidth <= 680) $('#sidebar').classList.remove('open');
  });

  const storedTheme = localStorage.getItem('vibeflow-theme');
  const initialTheme = storedTheme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = initialTheme;
  const updateThemeToggle = () => {
    const theme = document.documentElement.dataset.theme;
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    const icon = theme === 'dark' ? '☼' : '☾';
    $('#themeToggle').textContent = icon;
    $('#themeToggle').setAttribute('aria-label', `Switch to ${nextTheme} theme`);
    $('#themeToggle').title = `Switch to ${nextTheme} theme`;
  };
  $('#themeToggle').addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme;
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('vibeflow-theme', next);
    updateThemeToggle();
  });
  updateThemeToggle();
  const accountMenu = $('#accountMenu');
  const updateAccount = () => {
    const name = signedIn ? 'Sana' : 'Guest';
    $('#profileName').textContent = name;
    $('#profileAvatar').textContent = signedIn ? 'S' : 'G';
    $('#menuName').textContent = name;
    $('#menuAvatar').textContent = signedIn ? 'S' : 'G';
    $('#menuEmail').textContent = signedIn ? 'sana@vibeflow.demo' : 'Signed out of this demo';
    $('#signOutButton').querySelector('span:nth-child(2)').textContent = signedIn ? 'Sign out' : 'Sign in';
    $('#accountPlan').textContent = signedIn ? 'Free plan' : 'Guest session';
  };
  $('#profileButton').addEventListener('click', () => {
    const open = accountMenu.hidden;
    accountMenu.hidden = !open;
    $('#profileButton').setAttribute('aria-expanded', String(open));
  });
  $('#signOutButton').addEventListener('click', () => {
    signedIn = !signedIn;
    localStorage.setItem('vibeflow-signed-in', String(signedIn));
    updateAccount();
    accountMenu.hidden = true;
    $('#profileButton').setAttribute('aria-expanded', 'false');
    notify(signedIn ? 'Signed in as Sana' : 'Signed out of the demo account');
  });
  $('#accountSettings').addEventListener('click', () => { accountMenu.hidden = true; $('#profileButton').setAttribute('aria-expanded', 'false'); $('#themeToggle').click(); });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.profile-wrap') && !accountMenu.hidden) {
      accountMenu.hidden = true;
      $('#profileButton').setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !accountMenu.hidden) { accountMenu.hidden = true; $('#profileButton').setAttribute('aria-expanded', 'false'); $('#profileButton').focus(); }
  });
  updateAccount();

  $('#searchInput').addEventListener('input', (event) => {
    renderTracks(event.target.value);
    if (!$('#discoverSection').hidden) {
      $('#discoverSearch').value = event.target.value;
      const searching = Boolean(event.target.value.trim());
      $('#discoverBrowse').hidden = searching; $('#recentSection').hidden = !searching;
    }
  });
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); $('#searchInput').focus(); }
    if (event.target.matches('input,textarea,[contenteditable="true"]')) return;
    if (event.code === 'Space') { event.preventDefault(); togglePlay(); }
    if (event.key === 'ArrowRight') { if (event.shiftKey) playNext(); else if (audio.duration) audio.currentTime = Math.min(audio.duration, audio.currentTime + 5); }
    if (event.key === 'ArrowLeft') { if (event.shiftKey) $('#previousButton').click(); else if (audio.duration) audio.currentTime = Math.max(0, audio.currentTime - 5); }
    if (event.key.toLowerCase() === 's') $('#shuffleButton').click();
  });
  $('#menuToggle').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  document.querySelectorAll('[data-view]').forEach((button) => button.addEventListener('click', () => {
    selectedPlaylist = null; activeCategory = button.dataset.category || null; renderPlaylists(); updateCategorySelection();
    document.querySelectorAll('.nav-item').forEach((item) => item.classList.remove('active'));
    if (button.classList.contains('nav-item')) button.classList.add('active');
    const view = button.dataset.view;
    const showLibrary = view === 'library';
    const showDiscover = view === 'discover';
    const showFavorites = view === 'favorites';
    $('#librarySection').hidden = !showLibrary;
    $('#discoverSection').hidden = !showDiscover;
    $('#trackSectionTitle').innerHTML = 'Recently played <span class="heading-spark">✳</span>';
    for (const selector of ['.hero-card', '.quick-grid', '.mood-section', '.footer']) $(selector).hidden = showLibrary || showDiscover || showFavorites;
    $('#recentSection').hidden = showLibrary || showDiscover;
    if (showLibrary) {
      activeCategory = null; renderLibrary();
      $('#pageHeading').innerHTML = 'Your <span>library.</span>'; $('#pageIntro').textContent = 'Your playlists, all in one place.';
    } else if (showDiscover) {
      activeCategory = null; renderDiscover(); $('#discoverSearch').value = ''; $('#searchInput').value = '';
      $('#discoverBrowse').hidden = false; $('#recentSection').hidden = true; renderTracks('');
      $('#pageHeading').innerHTML = 'Discover <span>music.</span>'; $('#pageIntro').textContent = 'Search your library or browse a playlist to get started.';
    } else if (showFavorites) {
      activeCategory = 'Favorites';
      $('#searchInput').value = '';
      $('#pageHeading').innerHTML = 'Songs you <span>love.</span>'; $('#trackSectionTitle').innerHTML = 'Songs you love <span class="heading-spark">✳</span>'; $('#pageIntro').textContent = `${tracks.filter((track) => favorites.has(track.id)).length} liked songs in your collection.`;
      renderTracks(''); $('#recentSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (activeCategory) {
      $('#pageHeading').innerHTML = `${safeText(activeCategory)} <span>mix.</span>`;
      $('#pageIntro').textContent = `${tracks.filter((track) => track.mood === activeCategory).length} tracks for this mood.`;
      renderTracks($('#searchInput').value); $('#recentSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else { $('#pageHeading').innerHTML = 'Find your <span>flow.</span>'; $('#pageIntro').textContent = 'A little music goes a long way. What sounds good today?'; renderTracks($('#searchInput').value); if (view !== 'home') $('#recentSection').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    if (innerWidth <= 680) $('#sidebar').classList.remove('open');
  }));
  $('#discoverSearch').addEventListener('input', (event) => {
    const query = event.target.value;
    $('#searchInput').value = query; renderTracks(query);
    const searching = Boolean(query.trim());
    $('#discoverBrowse').hidden = searching; $('#recentSection').hidden = !searching;
  });
  $('#discoverGrid').addEventListener('click', (event) => {
    const customCard = event.target.closest('[data-discover-playlist]');
    if (customCard) {
      const playlist = playlists.find((item) => item.id === customCard.dataset.discoverPlaylist);
      if (!playlist) return;
      selectedPlaylist = playlist.id; activeCategory = null;
      $('#pageHeading').innerHTML = `${safeText(playlist.name)} <span>playlist.</span>`; $('#pageIntro').textContent = `${playlist.trackIds.length} tracks · Your own collection`;
    } else {
      const moodCard = event.target.closest('[data-discover-mood]');
      if (!moodCard) return;
      selectedPlaylist = null; activeCategory = moodCard.dataset.discoverMood;
      $('#pageHeading').innerHTML = `${safeText(activeCategory)} <span>mix.</span>`; $('#pageIntro').textContent = `${tracks.filter((track) => track.mood === activeCategory).length} tracks in this playlist.`;
    }
    renderTracks(''); $('#recentSection').hidden = false; $('#discoverBrowse').hidden = true;
  });
  $('#libraryCreate').addEventListener('click', () => openPlaylistDialog());
  $('#libraryGrid').addEventListener('click', (event) => {
    const customCard = event.target.closest('[data-library-playlist]');
    if (customCard) {
      const playlist = playlists.find((item) => item.id === customCard.dataset.libraryPlaylist);
      if (!playlist) return;
      selectedPlaylist = playlist.id; activeCategory = null; renderPlaylists(); updateCategorySelection();
      $('#librarySection').hidden = true; $('#recentSection').hidden = false;
      for (const selector of ['.hero-card', '.quick-grid', '.mood-section', '.footer']) $(selector).hidden = true;
      $('#pageHeading').innerHTML = `${safeText(playlist.name)} <span>playlist.</span>`; $('#pageIntro').textContent = `${playlist.trackIds.length} tracks · Your own collection`;
      renderTracks($('#searchInput').value); return;
    }
    const moodCard = event.target.closest('[data-library-mood]');
    if (!moodCard) return;
    const mood = moodCard.dataset.libraryMood; selectedPlaylist = null; activeCategory = mood;
    $('#librarySection').hidden = true; $('#recentSection').hidden = false;
    for (const selector of ['.hero-card', '.quick-grid', '.mood-section', '.footer']) $(selector).hidden = true;
    $('#pageHeading').innerHTML = `${safeText(mood)} <span>mix.</span>`; $('#pageIntro').textContent = `${tracks.filter((track) => track.mood === mood).length} tracks in this playlist.`;
    renderTracks($('#searchInput').value);
  });
  document.querySelectorAll('[data-mood]').forEach((button) => button.addEventListener('click', () => {
    const mood = button.dataset.mood; selectedPlaylist = null; activeCategory = mood; renderPlaylists(); updateCategorySelection();
    const categoryTracks = tracks.filter((track) => track.mood === mood);
    if (!categoryTracks.length) { notify('There are no songs in this mood yet.'); return; }
    $('#pageHeading').innerHTML = `${safeText(mood)} <span>mix.</span>`; $('#pageIntro').textContent = `${categoryTracks.length} tracks for this mood.`;
    renderTracks($('#searchInput').value); selectTrack(tracks.indexOf(categoryTracks[0])); $('#recentSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  $('#seeAll').addEventListener('click', () => { $('#searchInput').value = ''; renderTracks(); $('#recentSection').scrollIntoView({ behavior: 'smooth' }); });
  $('#showQueue').addEventListener('click', () => notify(`Up next: ${tracks[(currentIndex + 1 + tracks.length) % tracks.length]?.title || 'your library'}`));
  $('#queueButton').addEventListener('click', () => $('#showQueue').click());

  $('#todayDate').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date()).toUpperCase();
  const hour = new Date().getHours(); $('#greeting').textContent = hour < 12 ? 'GOOD MORNING' : hour < 18 ? 'GOOD AFTERNOON' : 'GOOD EVENING';
  $('#autoplayButton').classList.toggle('mode-on', autoplay); $('#autoplayButton').setAttribute('aria-label', `Autoplay ${autoplay ? 'on' : 'off'}`); $('#autoplayButton').title = `Autoplay ${autoplay ? 'on' : 'off'}`;
  setRangeFill($('#volumeBar'), 72); setRangeFill($('#progressBar'), 0); renderPlaylists(); updateCategorySelection(); renderTracks(); updateQueue();
})();
