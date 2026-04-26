const clockEl   = document.getElementById('clock');
const timeInput  = document.getElementById('alarm-time');
const setBtn     = document.getElementById('set-btn');
const alarmList  = document.getElementById('alarm-list');
const overlay    = document.getElementById('overlay');
const ringTime   = document.getElementById('ring-time');
const stopBtn    = document.getElementById('stop-btn');

let alarms = JSON.parse(localStorage.getItem('alarms') || '[]');
let audioCtx = null;
let ringtoneNodes = [];

function pad(n) {
  return String(n).padStart(2, '0');
}

function getNow() {
  const d = new Date();
  return {
    h: d.getHours(),
    m: d.getMinutes(),
    s: d.getSeconds(),
    hhmm: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

function updateClock() {
  const { h, m, s } = getNow();
  clockEl.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function saveAlarms() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
}

function playRingtone() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const freqs = [880, 1100, 880, 660];
  let time = audioCtx.currentTime;

  function schedule() {
    freqs.forEach((freq) => {
      const osc  = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.value = freq;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.4, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
      osc.start(time);
      osc.stop(time + 0.3);
      ringtoneNodes.push(osc);
      time += 0.35;
    });
    time += 0.3;
  }

  for (let i = 0; i < 6; i++) schedule();
  ringtoneNodes[ringtoneNodes.length - 1].onended = () => {
    if (overlay.classList.contains('hidden')) return;
    ringtoneNodes = [];
    playRingtone();
  };
}

function stopRingtone() {
  if (audioCtx) {
    audioCtx.close();
    audioCtx = null;
  }
  ringtoneNodes = [];
}

function triggerAlarm(time) {
  overlay.classList.remove('hidden');
  ringTime.textContent = time;
  playRingtone();
}

stopBtn.addEventListener('click', () => {
  overlay.classList.add('hidden');
  stopRingtone();
});

function checkAlarms() {
  const { hhmm } = getNow();
  alarms.forEach((alarm) => {
    if (alarm.enabled && alarm.time === hhmm && !alarm.fired) {
      alarm.fired = true;
      saveAlarms();
      triggerAlarm(alarm.time);
    }
    if (alarm.fired && alarm.time !== hhmm) {
      alarm.fired = false;
    }
  });
}

function renderAlarms() {
  alarmList.innerHTML = '';
  alarms.forEach((alarm, i) => {
    const item = document.createElement('div');
    item.className = 'alarm-item';
    item.innerHTML = `
      <span class="time">${alarm.time}</span>
      <div class="controls">
        <label class="toggle">
          <input type="checkbox" ${alarm.enabled ? 'checked' : ''} data-index="${i}" />
          <span class="slider"></span>
        </label>
        <button class="delete-btn" data-index="${i}" title="削除">✕</button>
      </div>`;
    alarmList.appendChild(item);
  });

  alarmList.querySelectorAll('.toggle input').forEach((cb) => {
    cb.addEventListener('change', (e) => {
      const idx = Number(e.target.dataset.index);
      alarms[idx].enabled = e.target.checked;
      saveAlarms();
    });
  });

  alarmList.querySelectorAll('.delete-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const idx = Number(e.target.dataset.index);
      alarms.splice(idx, 1);
      saveAlarms();
      renderAlarms();
    });
  });
}

setBtn.addEventListener('click', () => {
  const t = timeInput.value;
  if (!t) return;
  if (alarms.some((a) => a.time === t)) {
    alert('同じ時刻のアラームがすでにあります。');
    return;
  }
  alarms.push({ time: t, enabled: true, fired: false });
  alarms.sort((a, b) => a.time.localeCompare(b.time));
  saveAlarms();
  renderAlarms();
  timeInput.value = '';
});

setInterval(updateClock, 1000);
setInterval(checkAlarms, 1000);
updateClock();
renderAlarms();
