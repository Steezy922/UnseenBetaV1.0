(function () {
  const tracks = [
    { id: "4-raws", title: "4 Raws", artist: "EsDeeKid", file: "4 Raws - EsDeeKid.mp3", duration: 146 },
    { id: "back2back", title: "Back2Back", artist: "SMOKEDOPE2016", file: "Back2Back - SMOKEDOPE2016.mp3", duration: 161 },
    { id: "fever", title: "Fever", artist: "Buckshot", file: "Fever - Buckshot.mp3", duration: 144 },
    { id: "icey-soles", title: "Icey Soles", artist: "SMOKEDOPE2016", file: "Icey Soles - SMOKEDOPE2016.mp3", duration: 198 },
    { id: "lv-sandals", title: "LV Sandals", artist: "EsDeeKid", file: "LV Sandals - EsDeeKid.mp3", duration: 111 },
    { id: "phantom", title: "Phantom", artist: "EsDeeKid", file: "Phantom - EsDeeKid.mp3", duration: 109 },
    { id: "polo", title: "Polo", artist: "SMOKEDOPE2016", file: "Polo - SMOKEDOPE2016.mp3", duration: 120 },
    { id: "sleep", title: "Sleep", artist: "SMOKEDOPE2016", file: "Sleep - SMOKEDOPE2016.mp3", duration: 155 }
  ];
  const styles = [
    ["hip-hop", "Hip-hop"],
    ["r-and-b", "R&B"],
    ["pop", "Pop"],
    ["electronic", "Electronic"],
    ["rock", "Rock"],
    ["lo-fi", "Lo-fi"],
    ["jazz", "Jazz"],
    ["soundtracks", "Soundtracks"]
  ];
  const tasteKey = "unseen-music-taste";
  const likedKey = "unseen-music-liked";
  const playlistKey = "unseen-music-playlists";
  const listensKey = "unseen-music-listens";
  const settingsKey = "unseen-music-settings";
  const get = function (id) { return document.getElementById(id); };
  const screen = get("music-screen");
  const tasteScreen = get("music-taste-screen");
  const tasteForm = get("music-taste-form");
  const tasteStatus = get("music-taste-status");
  const workspace = get("music-workspace");
  const tasteSummary = get("music-taste-summary");
  const searchInput = get("music-search");
  const audio = get("music-audio");
  const currentTitle = get("music-current-title");
  const currentArtist = get("music-current-artist");
  const currentStats = get("music-current-stats");
  const currentLike = get("music-current-like");
  const playButton = get("music-play");
  const shuffleButton = get("music-shuffle");
  const repeatButton = get("music-repeat");
  const seek = get("music-seek");
  const currentTimeLabel = get("music-time-current");
  const durationLabel = get("music-duration");
  const waveformCanvas = get("music-waveform");
  const visualizerCanvas = get("music-visualizer");
  const visualizerMode = get("music-visualizer-mode");
  const status = get("music-status");
  const libraryFilter = get("music-library-filter");
  const playlistTarget = get("music-playlist-target");
  const playlistNameInput = get("music-playlist-name");
  const playlistForm = get("music-playlist-form");
  const playlistDelete = get("music-delete-playlist");
  const libraryMessage = get("music-library-message");
  const trackList = get("music-track-list");
  const libraryEmpty = get("music-library-empty");
  const songCount = get("music-song-count");
  const mini = get("music-mini-player");
  const miniTitle = get("music-mini-title");
  const miniArtist = get("music-mini-artist");
  const miniPlay = get("music-mini-play");
  const miniSeek = get("music-mini-seek");
  const miniTime = get("music-mini-time");
  const miniDuration = get("music-mini-duration");

  function readStored(key, fallback) {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : fallback;
    } catch (error) {
      console.error("Could not read Music data from local storage.", error);
      return fallback;
    }
  }

  function writeStored(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("Could not save Music data to local storage.", error);
      setStatus("Changes could not be saved in this browser. Check available storage and try again.");
      return false;
    }
  }

  function setStatus(message) {
    status.textContent = message;
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "--:--";
    const total = Math.floor(seconds);
    const minutes = Math.floor(total / 60);
    const remainder = total % 60;
    return minutes + ":" + String(remainder).padStart(2, "0");
  }

  function validTrackIds(ids) {
    return Array.isArray(ids)
      ? ids.filter(function (id) { return tracks.some(function (track) { return track.id === id; }); })
      : [];
  }

  let taste = readStored(tasteKey, null);
  if (!taste || !Array.isArray(taste.styles)) taste = null;
  else taste.styles = taste.styles.filter(function (style) {
    return styles.some(function (knownStyle) { return knownStyle[0] === style; });
  });
  let likedTracks = validTrackIds(readStored(likedKey, []));
  let playlists = readStored(playlistKey, []);
  if (!Array.isArray(playlists)) playlists = [];
  playlists = playlists.filter(function (playlist) {
    return playlist && typeof playlist.id === "string" && typeof playlist.name === "string" && playlist.name.trim();
  }).map(function (playlist) {
    return { id: playlist.id, name: playlist.name.trim(), trackIds: validTrackIds(playlist.trackIds) };
  });
  let listens = readStored(listensKey, {});
  if (!listens || typeof listens !== "object" || Array.isArray(listens)) listens = {};
  const savedSettingsValue = readStored(settingsKey, {});
  const savedSettings = savedSettingsValue && typeof savedSettingsValue === "object" && !Array.isArray(savedSettingsValue)
    ? savedSettingsValue
    : {};
  const knownEffects = ["original", "warm", "bright", "lofi", "echo", "vocal"];
  const knownVisualizers = ["wave", "spectrum", "spectrogram", "off"];
  const audioSettings = {
    volume: Number.isFinite(Number(savedSettings.volume)) ? Math.max(0, Math.min(100, Number(savedSettings.volume))) : 75,
    speed: ["0.75", "0.9", "1", "1.1", "1.25", "1.5", "1.75", "2"].includes(String(savedSettings.speed)) ? String(savedSettings.speed) : "1",
    bassBoost: savedSettings.bassBoost === true,
    pitchFollow: savedSettings.pitchFollow === true,
    effect: knownEffects.includes(savedSettings.effect) ? savedSettings.effect : "original",
    visualizer: knownVisualizers.includes(savedSettings.visualizer) ? savedSettings.visualizer : "wave",
    shuffle: savedSettings.shuffle === true,
    repeat: ["off", "all", "one"].includes(savedSettings.repeat) ? savedSettings.repeat : "off"
  };
  let currentIndex = 0;
  let listenCounted = false;
  let activeLibrary = "all";
  let selectedPlaylist = "";
  let sleepTimer = 0;
  let audioContext = null;
  let sourceNode = null;
  let bassFilter = null;
  let effectFilter = null;
  let delayNode = null;
  let feedbackGain = null;
  let wetGain = null;
  let dryGain = null;
  let masterGain = null;
  let compressor = null;
  let analyser = null;
  let timeData = null;
  let frequencyData = null;
  let visualizerFrame = 0;
  let activePage = false;
  const waveformCache = new Map();
  let waveformPeaks = null;
  let waveformLoadingId = null;
  let waveformLoadToken = 0;

  function storeSettings() {
    writeStored(settingsKey, audioSettings);
  }

  function currentTrack() {
    return tracks[currentIndex] || null;
  }

  function getTrackSource(track) {
    return "assets/sounds/music/" + encodeURIComponent(track.file);
  }

  function setAudioSource(track) {
    audio.src = getTrackSource(track);
    audio.dataset.trackId = track.id;
    audio.load();
  }

  function updateMini() {
    const track = currentTrack();
    miniTitle.textContent = track ? track.title : "Choose a song";
    miniArtist.textContent = track ? track.artist : "Local library";
    miniPlay.textContent = audio.paused ? "▶" : "Ⅱ";
    miniPlay.setAttribute("aria-label", audio.paused ? "Play" : "Pause");
    miniPlay.title = audio.paused ? "Play" : "Pause";
    const duration = Number.isFinite(audio.duration) ? audio.duration : (track ? track.duration : 0);
    miniDuration.textContent = formatTime(duration);
    const currentTime = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    miniTime.textContent = formatTime(currentTime);
    miniSeek.value = duration > 0 ? String(Math.round(currentTime / duration * 1000)) : "0";
  }

  function updatePlayButtons() {
    const isPlaying = !audio.paused;
    playButton.textContent = isPlaying ? "Ⅱ" : "▶";
    playButton.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
    playButton.title = isPlaying ? "Pause" : "Play";
    miniPlay.textContent = isPlaying ? "Ⅱ" : "▶";
    miniPlay.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
    miniPlay.title = isPlaying ? "Pause" : "Play";
  }

  function setLikeButton(button, track, isLiked, labelPrefix) {
    button.textContent = isLiked ? "♥" : "♡";
    button.setAttribute("aria-pressed", String(isLiked));
    button.setAttribute("aria-label", (isLiked ? "Unlike " : "Like ") + labelPrefix + track.title);
    button.title = isLiked ? "Remove from liked songs" : "Add to liked songs";
  }

  function renderCurrentTrack() {
    const track = currentTrack();
    if (!track) {
      currentTitle.textContent = "Choose a song";
      currentArtist.textContent = "Your local library is ready";
      currentStats.textContent = "0 listens · --:--";
      currentLike.disabled = true;
      updateMini();
      return;
    }
    currentTitle.textContent = track.title;
    currentArtist.textContent = track.artist;
    currentStats.textContent = (Number(listens[track.id]) || 0) + " listens · " + formatTime(Number.isFinite(audio.duration) ? audio.duration : track.duration);
    setLikeButton(currentLike, track, likedTracks.includes(track.id), "");
    updatePlayButtons();
    updateMini();
  }

  function updateProgress() {
    const track = currentTrack();
    const duration = Number.isFinite(audio.duration) ? audio.duration : (track ? track.duration : 0);
    const currentTime = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;
    seek.value = String(Math.round(progress * 1000));
    currentTimeLabel.textContent = formatTime(currentTime);
    durationLabel.textContent = formatTime(duration);
    if (track) currentStats.textContent = (Number(listens[track.id]) || 0) + " listens · " + formatTime(duration);
    updateMini();
    drawWaveform();
  }

  function renderTasteSummary() {
    const selected = taste && taste.styles.length
      ? taste.styles.map(function (style) {
        const found = styles.find(function (item) { return item[0] === style; });
        return found ? found[1] : "";
      }).filter(Boolean).join(" · ")
      : "Open to every style";
    tasteSummary.textContent = "Your listening taste: " + selected;
  }

  function showTasteScreen() {
    tasteScreen.hidden = false;
    workspace.hidden = true;
    const selected = taste ? taste.styles : [];
    tasteForm.querySelectorAll('input[type="checkbox"]').forEach(function (input) {
      input.checked = selected.includes(input.value);
    });
    tasteStatus.textContent = "";
  }

  function showWorkspace() {
    tasteScreen.hidden = true;
    workspace.hidden = false;
    renderTasteSummary();
    updateVisualizerLoop();
  }

  function renderLibrary() {
    const activeValue = libraryFilter.value || activeLibrary;
    const targetValue = playlistTarget.value || selectedPlaylist;
    libraryFilter.replaceChildren();
    const allOption = document.createElement("option");
    allOption.value = "all";
    allOption.textContent = "All songs";
    libraryFilter.appendChild(allOption);
    const likedOption = document.createElement("option");
    likedOption.value = "liked";
    likedOption.textContent = "Liked songs";
    libraryFilter.appendChild(likedOption);
    playlists.forEach(function (playlist) {
      const option = document.createElement("option");
      option.value = "playlist:" + playlist.id;
      option.textContent = playlist.name;
      libraryFilter.appendChild(option);
    });
    activeLibrary = Array.from(libraryFilter.options).some(function (option) { return option.value === activeValue; })
      ? activeValue
      : "all";
    libraryFilter.value = activeLibrary;

    playlistTarget.replaceChildren();
    const chooseOption = document.createElement("option");
    chooseOption.value = "";
    chooseOption.textContent = playlists.length ? "Select playlist" : "Create a playlist first";
    playlistTarget.appendChild(chooseOption);
    playlists.forEach(function (playlist) {
      const option = document.createElement("option");
      option.value = playlist.id;
      option.textContent = playlist.name;
      playlistTarget.appendChild(option);
    });
    selectedPlaylist = playlists.some(function (playlist) { return playlist.id === targetValue; })
      ? targetValue
      : (playlists[0] ? playlists[0].id : "");
    playlistTarget.value = selectedPlaylist;
    playlistTarget.disabled = playlists.length === 0;
    playlistDelete.hidden = !activeLibrary.startsWith("playlist:");

    const query = searchInput.value.trim().toLocaleLowerCase();
    const playlistId = activeLibrary.startsWith("playlist:") ? activeLibrary.slice(9) : "";
    const activePlaylist = playlists.find(function (playlist) { return playlist.id === playlistId; });
    const visibleTracks = tracks.filter(function (track) {
      const matchesQuery = (track.title + " " + track.artist).toLocaleLowerCase().includes(query);
      const matchesLibrary = activeLibrary === "all"
        || (activeLibrary === "liked" && likedTracks.includes(track.id))
        || Boolean(activePlaylist && activePlaylist.trackIds.includes(track.id));
      return matchesQuery && matchesLibrary;
    });
    songCount.textContent = visibleTracks.length + (visibleTracks.length === 1 ? " song" : " songs");
    trackList.replaceChildren();
    visibleTracks.forEach(function (track) {
      const row = document.createElement("article");
      row.className = "music-track-row" + (currentTrack() && currentTrack().id === track.id ? " is-current" : "");

      const titleButton = document.createElement("button");
      titleButton.className = "music-track-select";
      titleButton.type = "button";
      titleButton.setAttribute("aria-label", "Play " + track.title + " by " + track.artist);
      const number = document.createElement("span");
      number.className = "music-track-play-icon";
      number.textContent = currentTrack() && currentTrack().id === track.id && !audio.paused ? "Ⅱ" : "▶";
      const details = document.createElement("span");
      details.className = "music-track-details";
      const title = document.createElement("strong");
      title.textContent = track.title;
      const artist = document.createElement("small");
      artist.textContent = track.artist;
      details.append(title, artist);
      titleButton.append(number, details);
      titleButton.addEventListener("click", function () {
        if (currentTrack() && currentTrack().id === track.id) togglePlayback();
        else playTrack(track.id);
      });

      const duration = document.createElement("small");
      duration.className = "music-track-duration";
      duration.textContent = formatTime(track.duration);
      const likeButton = document.createElement("button");
      likeButton.className = "music-like-button music-row-like";
      likeButton.type = "button";
      setLikeButton(likeButton, track, likedTracks.includes(track.id), "");
      likeButton.addEventListener("click", function () { toggleLike(track); });

      const addButton = document.createElement("button");
      addButton.className = "music-row-add";
      addButton.type = "button";
      const inCurrentPlaylist = Boolean(activePlaylist && activePlaylist.trackIds.includes(track.id));
      addButton.textContent = inCurrentPlaylist ? "−" : "+";
      addButton.disabled = !inCurrentPlaylist && !selectedPlaylist;
      addButton.setAttribute("aria-label", inCurrentPlaylist ? "Remove " + track.title + " from playlist" : "Add " + track.title + " to selected playlist");
      addButton.title = inCurrentPlaylist ? "Remove from playlist" : "Add to selected playlist";
      addButton.addEventListener("click", function () {
        if (inCurrentPlaylist) removeTrackFromPlaylist(activePlaylist, track);
        else addTrackToPlaylist(selectedPlaylist, track);
      });
      row.append(titleButton, duration, likeButton, addButton);
      trackList.appendChild(row);
    });

    libraryEmpty.hidden = visibleTracks.length > 0;
    if (!visibleTracks.length) {
      libraryEmpty.textContent = query
        ? "No songs match your search."
        : (activeLibrary === "liked"
          ? "Like songs with the heart button and they’ll show up here."
          : (activePlaylist
            ? "This playlist is empty. Choose a playlist above, then add songs with +."
            : "No local songs found. Add MP3 files to assets/sounds/music and list them in src/music.js."));
    }
  }

  function toggleLike(track) {
    const isLiked = likedTracks.includes(track.id);
    likedTracks = isLiked
      ? likedTracks.filter(function (id) { return id !== track.id; })
      : likedTracks.concat(track.id);
    writeStored(likedKey, likedTracks);
    renderCurrentTrack();
    renderLibrary();
  }

  function addTrackToPlaylist(playlistId, track) {
    const playlist = playlists.find(function (item) { return item.id === playlistId; });
    if (!playlist) {
      libraryMessage.textContent = "Create or select a playlist before adding songs.";
      return;
    }
    if (!playlist.trackIds.includes(track.id)) playlist.trackIds.push(track.id);
    writeStored(playlistKey, playlists);
    libraryMessage.textContent = "Added " + track.title + " to " + playlist.name + ".";
    renderLibrary();
  }

  function removeTrackFromPlaylist(playlist, track) {
    playlist.trackIds = playlist.trackIds.filter(function (id) { return id !== track.id; });
    writeStored(playlistKey, playlists);
    libraryMessage.textContent = "Removed " + track.title + " from " + playlist.name + ".";
    renderLibrary();
  }

  function createPlaylist(event) {
    event.preventDefault();
    const name = playlistNameInput.value.trim();
    if (!name) {
      libraryMessage.textContent = "Enter a name for your playlist.";
      playlistNameInput.focus();
      return;
    }
    if (playlists.some(function (playlist) { return playlist.name.toLocaleLowerCase() === name.toLocaleLowerCase(); })) {
      libraryMessage.textContent = "A playlist with that name already exists.";
      playlistNameInput.focus();
      return;
    }
    const id = "playlist-" + Date.now().toString(36);
    playlists.push({ id: id, name: name, trackIds: [] });
    writeStored(playlistKey, playlists);
    activeLibrary = "playlist:" + id;
    selectedPlaylist = id;
    playlistNameInput.value = "";
    libraryMessage.textContent = "Created playlist " + name + ". Add songs with +.";
    renderLibrary();
  }

  function deleteActivePlaylist() {
    const id = activeLibrary.startsWith("playlist:") ? activeLibrary.slice(9) : "";
    const playlist = playlists.find(function (item) { return item.id === id; });
    if (!playlist) return;
    playlists = playlists.filter(function (item) { return item.id !== id; });
    activeLibrary = "all";
    selectedPlaylist = playlists[0] ? playlists[0].id : "";
    writeStored(playlistKey, playlists);
    libraryMessage.textContent = "Deleted playlist " + playlist.name + ".";
    renderLibrary();
  }

  function renderProgress() {
    updateProgress();
  }

  function drawWaveform() {
    const context = waveformCanvas.getContext("2d");
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round((waveformCanvas.clientWidth || 360) * ratio));
    const height = Math.max(1, Math.round((waveformCanvas.clientHeight || 42) * ratio));
    if (waveformCanvas.width !== width || waveformCanvas.height !== height) {
      waveformCanvas.width = width;
      waveformCanvas.height = height;
    }
    context.clearRect(0, 0, width, height);
    const duration = Number.isFinite(audio.duration) ? audio.duration : (currentTrack() ? currentTrack().duration : 0);
    const progress = duration > 0 ? Math.min(1, audio.currentTime / duration) : 0;
    const samples = waveformPeaks;
    const columns = Math.max(1, Math.floor(width / (2 * ratio)));
    const barWidth = width / columns;
    for (let index = 0; index < columns; index += 1) {
      const sample = samples && samples.length
        ? samples[Math.min(samples.length - 1, Math.floor(index / columns * samples.length))]
        : .08;
      const barHeight = Math.max(2 * ratio, sample * height * 0.88);
      const x = index * barWidth;
      const y = (height - barHeight) / 2;
      context.fillStyle = index / columns <= progress ? "rgba(199,166,255,.92)" : "rgba(171,162,190,.47)";
      context.fillRect(x, y, Math.max(1, barWidth - ratio), barHeight);
    }
  }

  async function loadWaveform(track) {
    if (waveformCache.has(track.id)) {
      waveformPeaks = waveformCache.get(track.id);
      drawWaveform();
      return;
    }
    if (waveformLoadingId === track.id) return;
    const token = ++waveformLoadToken;
    waveformLoadingId = track.id;
    waveformPeaks = waveformCache.get(track.id) || null;
    drawWaveform();
    if (waveformPeaks) return;
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextType) return;
    try {
      if (!audioContext) audioContext = new AudioContextType();
      const response = await fetch(getTrackSource(track));
      if (!response.ok) throw new Error("Waveform request returned " + response.status + ".");
      const decoded = await audioContext.decodeAudioData(await response.arrayBuffer());
      const channel = decoded.getChannelData(0);
      const bucketCount = 520;
      const step = Math.max(1, Math.floor(channel.length / bucketCount));
      const peaks = new Float32Array(bucketCount);
      for (let bucket = 0; bucket < bucketCount; bucket += 1) {
        let peak = 0;
        const end = Math.min(channel.length, (bucket + 1) * step);
        for (let index = bucket * step; index < end; index += 1) {
          peak = Math.max(peak, Math.abs(channel[index]));
        }
        peaks[bucket] = peak;
      }
      waveformCache.set(track.id, peaks);
      if (token === waveformLoadToken && currentTrack() && currentTrack().id === track.id) {
        waveformPeaks = peaks;
        drawWaveform();
      }
    } catch (error) {
      console.warn("Could not build the local song waveform.", error);
      if (token === waveformLoadToken && currentTrack() && currentTrack().id === track.id) {
        setStatus("Waveform preview is unavailable here; song playback and seeking still work.");
      }
    } finally {
      if (token === waveformLoadToken) waveformLoadingId = null;
    }
  }

  function resizeVisualizer() {
    const context = visualizerCanvas.getContext("2d");
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round((visualizerCanvas.clientWidth || 400) * ratio));
    const height = Math.max(1, Math.round((visualizerCanvas.clientHeight || 110) * ratio));
    if (visualizerCanvas.width !== width || visualizerCanvas.height !== height) {
      visualizerCanvas.width = width;
      visualizerCanvas.height = height;
    }
    return context;
  }

  function drawVisualizer() {
    visualizerFrame = 0;
    if (screen.hidden || workspace.hidden || visualizerMode.value === "off") return;
    const context = resizeVisualizer();
    const width = visualizerCanvas.width;
    const height = visualizerCanvas.height;
    context.clearRect(0, 0, width, height);
    context.fillStyle = "rgba(255,255,255,.025)";
    context.fillRect(0, 0, width, height);
    if (!analyser) {
      context.beginPath();
      context.strokeStyle = "rgba(194,168,255,.7)";
      context.lineWidth = Math.max(1, width / 500);
      context.moveTo(0, height / 2);
      context.lineTo(width, height / 2);
      context.stroke();
    } else if (visualizerMode.value === "spectrum") {
      analyser.getByteFrequencyData(frequencyData);
      const bars = Math.min(72, frequencyData.length);
      const barWidth = width / bars;
      for (let index = 0; index < bars; index += 1) {
        const value = frequencyData[Math.floor(index / bars * frequencyData.length)] / 255;
        const barHeight = Math.max(2, value * height * .9);
        const gradient = context.createLinearGradient(0, height, 0, height - barHeight);
        gradient.addColorStop(0, "#7b65d8");
        gradient.addColorStop(1, "#65d5e8");
        context.fillStyle = gradient;
        context.fillRect(index * barWidth + 1, height - barHeight, Math.max(1, barWidth - 3), barHeight);
      }
    } else if (visualizerMode.value === "spectrogram") {
      if (width > 1) {
        const image = context.getImageData(1, 0, width - 1, height);
        context.putImageData(image, 0, 0);
      }
      analyser.getByteFrequencyData(frequencyData);
      for (let y = 0; y < height; y += 1) {
        const bin = Math.min(frequencyData.length - 1, Math.floor((height - y) / height * frequencyData.length * .65));
        const value = frequencyData[bin] / 255;
        context.fillStyle = "hsla(" + Math.round(250 - value * 70) + ",85%," + Math.round(25 + value * 48) + "%,.95)";
        context.fillRect(width - 1, y, 1, 1);
      }
    } else {
      analyser.getByteTimeDomainData(timeData);
      context.beginPath();
      context.strokeStyle = "#bca3ff";
      context.lineWidth = Math.max(1.5, width / 380);
      for (let index = 0; index < timeData.length; index += 1) {
        const x = index / (timeData.length - 1) * width;
        const y = timeData[index] / 255 * height;
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }
    if (!audio.paused && activePage) visualizerFrame = window.requestAnimationFrame(drawVisualizer);
  }

  function updateVisualizerLoop() {
    if (screen.hidden || workspace.hidden || visualizerMode.value === "off" || audio.paused) {
      if (visualizerFrame) window.cancelAnimationFrame(visualizerFrame);
      visualizerFrame = 0;
      if (activePage && !screen.hidden && !workspace.hidden && visualizerMode.value !== "off") drawVisualizer();
      return;
    }
    if (!visualizerFrame) visualizerFrame = window.requestAnimationFrame(drawVisualizer);
  }

  function updateAudioGraphSettings() {
    if (!bassFilter || !effectFilter || !wetGain || !feedbackGain || !delayNode) return;
    bassFilter.frequency.value = 110;
    bassFilter.gain.value = get("music-bass-boost").checked ? 7.5 : 0;
    const presets = {
      original: { type: "peaking", frequency: 1000, gain: 0, q: 1, wet: 0, feedback: .08 },
      warm: { type: "lowshelf", frequency: 220, gain: 2.5, q: .7, wet: 0, feedback: .08 },
      bright: { type: "highshelf", frequency: 3600, gain: 3, q: .7, wet: 0, feedback: .08 },
      lofi: { type: "lowpass", frequency: 5200, gain: 0, q: .7, wet: 0, feedback: .08 },
      echo: { type: "peaking", frequency: 1000, gain: 0, q: 1, wet: .22, feedback: .28 },
      vocal: { type: "peaking", frequency: 2100, gain: 2.2, q: 1.15, wet: 0, feedback: .08 }
    };
    const preset = presets[get("music-effect").value] || presets.original;
    effectFilter.type = preset.type;
    effectFilter.frequency.value = preset.frequency;
    effectFilter.gain.value = preset.gain;
    effectFilter.Q.value = preset.q;
    wetGain.gain.value = preset.wet;
    feedbackGain.gain.value = preset.feedback;
    delayNode.delayTime.value = .32;
  }

  function setupAudioGraph() {
    if (sourceNode) return true;
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextType) {
      setStatus("Your browser supports playback, but not the audio effects engine.");
      return false;
    }
    try {
      if (!audioContext) audioContext = new AudioContextType();
      sourceNode = audioContext.createMediaElementSource(audio);
      bassFilter = audioContext.createBiquadFilter();
      bassFilter.type = "lowshelf";
      effectFilter = audioContext.createBiquadFilter();
      delayNode = audioContext.createDelay(1);
      feedbackGain = audioContext.createGain();
      wetGain = audioContext.createGain();
      dryGain = audioContext.createGain();
      masterGain = audioContext.createGain();
      compressor = audioContext.createDynamicsCompressor();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = .82;
      timeData = new Uint8Array(analyser.fftSize);
      frequencyData = new Uint8Array(analyser.frequencyBinCount);
      sourceNode.connect(bassFilter);
      bassFilter.connect(effectFilter);
      effectFilter.connect(dryGain);
      effectFilter.connect(delayNode);
      delayNode.connect(feedbackGain);
      feedbackGain.connect(delayNode);
      delayNode.connect(wetGain);
      dryGain.connect(masterGain);
      wetGain.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(analyser);
      analyser.connect(audioContext.destination);
      compressor.threshold.value = -12;
      compressor.knee.value = 12;
      compressor.ratio.value = 3;
      compressor.attack.value = .004;
      compressor.release.value = .18;
      masterGain.gain.value = audioSettings.volume / 100;
      audio.volume = 1;
      updateAudioGraphSettings();
      return true;
    } catch (error) {
      console.error("Could not initialize the Music audio effects.", error);
      sourceNode = null;
      setStatus("Audio effects could not start; try reloading the Music page.");
      return false;
    }
  }

  function applyPitchFollow() {
    const shouldFollow = get("music-pitch-follow").checked;
    if ("preservesPitch" in audio) audio.preservesPitch = !shouldFollow;
    else if ("webkitPreservesPitch" in audio) audio.webkitPreservesPitch = !shouldFollow;
    else if ("mozPreservesPitch" in audio) audio.mozPreservesPitch = !shouldFollow;
  }

  function playCurrent() {
    const track = currentTrack();
    if (!track) return;
    if (audio.dataset.trackId !== track.id) {
      setAudioSource(track);
      loadWaveform(track);
    }
    setupAudioGraph();
    if (audioContext && audioContext.state === "suspended") {
      audioContext.resume().catch(function (error) {
        console.error("Could not resume Music audio effects.", error);
      });
    }
    const result = audio.play();
    if (result && typeof result.catch === "function") {
      result.catch(function (error) {
        console.error("Could not play " + currentTrack().title + ".", error);
        setStatus("Could not play this MP3. Check that the file is available in assets/sounds/music.");
      });
    }
  }

  function playTrack(trackId) {
    const index = tracks.findIndex(function (track) { return track.id === trackId; });
    if (index < 0) {
      setStatus("That song is not in the local library.");
      return;
    }
    currentIndex = index;
    listenCounted = false;
    waveformPeaks = waveformCache.get(tracks[index].id) || null;
    setAudioSource(tracks[index]);
    renderCurrentTrack();
    renderLibrary();
    loadWaveform(tracks[index]);
    playCurrent();
    setStatus("Playing " + tracks[index].title + ".");
  }

  function togglePlayback() {
    if (!currentTrack()) return;
    if (audio.paused) {
      if (audio.currentTime === 0 && listenCounted) listenCounted = false;
      playCurrent();
    } else {
      audio.pause();
    }
  }

  function nextTrack(manual) {
    if (!tracks.length) return;
    if (audioSettings.shuffle && tracks.length > 1) {
      let nextIndex = currentIndex;
      while (nextIndex === currentIndex) nextIndex = Math.floor(Math.random() * tracks.length);
      playTrack(tracks[nextIndex].id);
      return;
    }
    if (currentIndex < tracks.length - 1) {
      playTrack(tracks[currentIndex + 1].id);
      return;
    }
    if (audioSettings.repeat === "all" || manual) playTrack(tracks[0].id);
    else audio.pause();
  }

  function previousTrack() {
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    const index = currentIndex > 0 ? currentIndex - 1 : tracks.length - 1;
    if (tracks[index]) playTrack(tracks[index].id);
  }

  function skipSeconds(amount) {
    const duration = Number.isFinite(audio.duration) ? audio.duration : (currentTrack() ? currentTrack().duration : 0);
    if (duration > 0) audio.currentTime = Math.max(0, Math.min(duration, audio.currentTime + amount));
  }

  function setRepeat(mode) {
    audioSettings.repeat = mode;
    repeatButton.dataset.mode = mode;
    repeatButton.setAttribute("aria-pressed", String(mode !== "off"));
    repeatButton.setAttribute("aria-label", "Repeat " + mode);
    repeatButton.title = "Repeat " + mode;
    repeatButton.classList.toggle("is-active", mode !== "off");
    storeSettings();
  }

  function setShuffle(enabled) {
    audioSettings.shuffle = enabled;
    shuffleButton.setAttribute("aria-pressed", String(enabled));
    shuffleButton.setAttribute("aria-label", enabled ? "Turn shuffle off" : "Turn shuffle on");
    shuffleButton.title = enabled ? "Shuffle on" : "Shuffle off";
    shuffleButton.classList.toggle("is-active", enabled);
    storeSettings();
  }

  function startSleepTimer(minutes) {
    if (sleepTimer) window.clearTimeout(sleepTimer);
    sleepTimer = 0;
    const duration = Number(minutes);
    if (!duration) {
      setStatus("Sleep timer off.");
      return;
    }
    sleepTimer = window.setTimeout(function () {
      audio.pause();
      audio.currentTime = 0;
      sleepTimer = 0;
      get("music-sleep-timer").value = "0";
      setStatus("Sleep timer ended playback.");
    }, duration * 60 * 1000);
    setStatus("Playback will stop in " + duration + " minutes.");
  }

  function saveTaste(stylesPicked, skipped) {
    taste = { styles: stylesPicked, skipped: skipped };
    writeStored(tasteKey, taste);
    showWorkspace();
  }

  function openMini() {
    mini.hidden = false;
    updateMini();
    get("music-mini-close").focus();
  }

  function hideMini() {
    mini.hidden = true;
  }

  function toggleMini() {
    if (mini.hidden) openMini();
    else hideMini();
  }

  get("music-taste-skip").addEventListener("click", function () {
    saveTaste([], true);
  });
  tasteForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const selected = Array.from(tasteForm.querySelectorAll('input[type="checkbox"]:checked'))
      .map(function (input) { return input.value; });
    if (!selected.length) {
      tasteStatus.textContent = "Choose at least one style or use Skip.";
      return;
    }
    saveTaste(selected, false);
  });
  get("music-preferences-button").addEventListener("click", showTasteScreen);
  get("music-mini-close").addEventListener("click", hideMini);
  get("music-mini-previous").addEventListener("click", previousTrack);
  get("music-mini-next").addEventListener("click", function () { nextTrack(true); });
  get("music-mini-play").addEventListener("click", togglePlayback);
  get("music-play").addEventListener("click", togglePlayback);
  get("music-previous").addEventListener("click", previousTrack);
  get("music-next").addEventListener("click", function () { nextTrack(true); });
  get("music-back-10").addEventListener("click", function () { skipSeconds(-10); });
  get("music-forward-10").addEventListener("click", function () { skipSeconds(10); });
  currentLike.addEventListener("click", function () {
    if (currentTrack()) toggleLike(currentTrack());
  });
  get("music-shuffle").addEventListener("click", function () {
    setShuffle(!audioSettings.shuffle);
  });
  get("music-repeat").addEventListener("click", function () {
    const modes = ["off", "all", "one"];
    setRepeat(modes[(modes.indexOf(audioSettings.repeat) + 1) % modes.length]);
  });
  seek.addEventListener("input", function () {
    const duration = Number.isFinite(audio.duration) ? audio.duration : (currentTrack() ? currentTrack().duration : 0);
    currentTimeLabel.textContent = formatTime(duration * Number(seek.value) / 1000);
    drawWaveform();
  });
  seek.addEventListener("change", function () {
    const duration = Number.isFinite(audio.duration) ? audio.duration : (currentTrack() ? currentTrack().duration : 0);
    if (duration > 0) audio.currentTime = duration * Number(seek.value) / 1000;
  });
  miniSeek.addEventListener("input", function () {
    const duration = Number.isFinite(audio.duration) ? audio.duration : (currentTrack() ? currentTrack().duration : 0);
    miniTime.textContent = formatTime(duration * Number(miniSeek.value) / 1000);
  });
  miniSeek.addEventListener("change", function () {
    const duration = Number.isFinite(audio.duration) ? audio.duration : (currentTrack() ? currentTrack().duration : 0);
    if (duration > 0) audio.currentTime = duration * Number(miniSeek.value) / 1000;
  });
  audio.addEventListener("timeupdate", renderProgress);
  audio.addEventListener("loadedmetadata", function () {
    renderCurrentTrack();
    renderProgress();
    renderLibrary();
  });
  audio.addEventListener("durationchange", renderProgress);
  audio.addEventListener("playing", function () {
    updatePlayButtons();
    if (currentTrack() && !listenCounted) {
      listenCounted = true;
      listens[currentTrack().id] = (Number(listens[currentTrack().id]) || 0) + 1;
      writeStored(listensKey, listens);
      renderCurrentTrack();
      renderLibrary();
    }
    setStatus("Playing " + (currentTrack() ? currentTrack().title : "song") + ".");
    updateVisualizerLoop();
  });
  audio.addEventListener("pause", function () {
    updatePlayButtons();
    if (activePage) drawVisualizer();
  });
  audio.addEventListener("ended", function () {
    if (audioSettings.repeat === "one") {
      listenCounted = false;
      audio.currentTime = 0;
      playCurrent();
    } else if (currentIndex < tracks.length - 1 || audioSettings.repeat === "all" || audioSettings.shuffle) {
      nextTrack(false);
    } else {
      updatePlayButtons();
      setStatus("Finished " + (currentTrack() ? currentTrack().title : "song") + ".");
    }
  });
  audio.addEventListener("error", function () {
    const track = currentTrack();
    setStatus("Could not load " + (track ? track.file : "this MP3") + ". Check that it exists in assets/sounds/music.");
  });
  searchInput.addEventListener("input", renderLibrary);
  libraryFilter.addEventListener("change", function () {
    activeLibrary = libraryFilter.value;
    renderLibrary();
  });
  playlistTarget.addEventListener("change", function () {
    selectedPlaylist = playlistTarget.value;
    renderLibrary();
  });
  playlistForm.addEventListener("submit", createPlaylist);
  playlistDelete.addEventListener("click", deleteActivePlaylist);
  get("music-volume").addEventListener("input", function () {
    audioSettings.volume = Number(get("music-volume").value);
    get("music-volume-value").textContent = audioSettings.volume + "%";
    if (masterGain) masterGain.gain.value = audioSettings.volume / 100;
    else audio.volume = audioSettings.volume / 100;
    storeSettings();
  });
  get("music-speed").addEventListener("change", function () {
    audioSettings.speed = get("music-speed").value;
    audio.playbackRate = Number(audioSettings.speed);
    applyPitchFollow();
    storeSettings();
  });
  get("music-pitch-follow").addEventListener("change", function () {
    audioSettings.pitchFollow = get("music-pitch-follow").checked;
    applyPitchFollow();
    storeSettings();
  });
  get("music-bass-boost").addEventListener("change", function () {
    audioSettings.bassBoost = get("music-bass-boost").checked;
    updateAudioGraphSettings();
    storeSettings();
  });
  get("music-effect").addEventListener("change", function () {
    audioSettings.effect = get("music-effect").value;
    updateAudioGraphSettings();
    storeSettings();
  });
  visualizerMode.addEventListener("change", function () {
    audioSettings.visualizer = visualizerMode.value;
    storeSettings();
    updateVisualizerLoop();
  });
  get("music-sleep-timer").addEventListener("change", function () {
    startSleepTimer(get("music-sleep-timer").value);
  });
  window.addEventListener("resize", function () {
    drawWaveform();
    if (activePage) resizeVisualizer();
  });

  get("music-volume").value = String(audioSettings.volume);
  get("music-volume-value").textContent = audioSettings.volume + "%";
  get("music-speed").value = audioSettings.speed;
  get("music-pitch-follow").checked = audioSettings.pitchFollow;
  get("music-bass-boost").checked = audioSettings.bassBoost;
  get("music-effect").value = audioSettings.effect;
  visualizerMode.value = audioSettings.visualizer;
  audio.playbackRate = Number(audioSettings.speed);
  audio.volume = audioSettings.volume / 100;
  applyPitchFollow();
  setShuffle(audioSettings.shuffle);
  setRepeat(audioSettings.repeat);
  renderLibrary();
  renderCurrentTrack();

  window.UNSEEN_MUSIC = {
    onPageChange: function (isMusicPage) {
      activePage = isMusicPage;
      if (isMusicPage) {
        hideMini();
        if (taste) showWorkspace();
        else showTasteScreen();
        if (currentTrack() && audio.dataset.trackId === currentTrack().id) loadWaveform(currentTrack());
      } else {
        updateVisualizerLoop();
      }
    },
    toggleMini: toggleMini,
    hideMini: hideMini
  };
})();
