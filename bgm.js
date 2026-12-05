// それゆけ！担ぐくん 和風BGM
(() => {
  const gameButton = document.getElementById("actionButton");
  if (!gameButton) return;

  // 音楽のオン・オフボタンを作る
  const musicButton = document.createElement("button");
  musicButton.type = "button";
  musicButton.textContent = "🎵 音楽をオン";
  musicButton.setAttribute("aria-pressed", "false");
  musicButton.style.marginLeft = "8px";
  musicButton.style.marginTop = "8px";

  gameButton.insertAdjacentElement("afterend", musicButton);

  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    musicButton.textContent = "音楽に非対応";
    musicButton.disabled = true;
    return;
  }

  let audio = null;
  let master = null;
  let enabled = false;
  let timer = null;
  let session = 0;
  let noteIndex = 0;

  // ラ・ド・レ・ミ・ソを中心にした和風の旋律
  // 0 は休符
  const melody = [
    440.00, 523.25, 587.33, 659.25,
    783.99, 659.25, 587.33, 523.25,
    440.00, 523.25, 587.33, 0,
    659.25, 587.33, 523.25, 440.00
  ];

  const stepSeconds = 0.34;

  function updateButton() {
    musicButton.textContent = enabled
      ? "🎵 音楽をオフ"
      : "🎵 音楽をオン";

    musicButton.setAttribute("aria-pressed", String(enabled));
  }

  function createAudio() {
    if (audio) return;

    audio = new AudioContextClass();
    master = audio.createGain();
    master.gain.value = 0;
    master.connect(audio.destination);
  }

  function playTone(frequency, startTime, duration, volume, type) {
    if (!frequency) return;

    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    envelope.gain.setValueAtTime(0.0001, startTime);
    envelope.gain.exponentialRampToValueAtTime(
      volume,
      startTime + 0.04
    );
    envelope.gain.exponentialRampToValueAtTime(
      0.0001,
      startTime + duration
    );

    oscillator.connect(envelope);
    envelope.connect(master);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.02);
  }

  function playNextNote() {
    if (!enabled || document.hidden) return;

    const now = audio.currentTime + 0.02;
    const frequency = melody[noteIndex];

    // 笛をイメージしたメロディー
    playTone(frequency, now, 0.28, 0.5, "sine");

    // ときどき低い音を重ねる
    if (noteIndex % 4 === 0) {
      playTone(110, now, 0.24, 0.18, "triangle");
    }

    noteIndex = (noteIndex + 1) % melody.length;
    timer = setTimeout(playNextNote, stepSeconds * 1000);
  }

  function stopLoop() {
    clearTimeout(timer);
    timer = null;

    if (audio && master) {
      master.gain.setTargetAtTime(0, audio.currentTime, 0.02);
    }
  }

  async function startLoop() {
    const thisSession = ++session;
    clearTimeout(timer);
    timer = null;

    try {
      createAudio();
      await audio.resume();

      // オフにされた場合や、画面が隠れた場合は再生しない
      if (
        thisSession !== session ||
        !enabled ||
        document.hidden
      ) {
        return;
      }

      master.gain.setTargetAtTime(0.15, audio.currentTime, 0.03);
      playNextNote();
    } catch (error) {
      if (thisSession !== session) return;

      enabled = false;
      updateButton();
      alert("音楽を再生できませんでした。端末の音量設定も確認してね。");
    }
  }

  musicButton.addEventListener("click", () => {
    enabled = !enabled;
    updateButton();

    if (enabled) {
      startLoop();
    } else {
      session++;
      stopLoop();
    }
  });

  // 別のタブを開いたときは音を止め、戻ったら再開
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      session++;
      stopLoop();
    } else if (enabled) {
      startLoop();
    }
  });
})();
