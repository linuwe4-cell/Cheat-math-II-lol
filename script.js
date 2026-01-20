// --- গেমের ভেরিয়েবল ---
let diamonds = 0;
let currentMode = "easy";
let currentLevel = 1;

// প্রতিটি মোডের আলাদা লেভেল ট্র্যাকিং
let modeLevels = {
  easy: 1,
  normal: 1,
  hard: 1,
  tricky: 1
};

let unlockedModes = { easy: true, normal: false, hard: false, tricky: false };
let currentTheme = "theme-purple"; 
let num1 = 0, num2 = 0, answer = 0, operator = "+";
let worker = null;
let currentQuestionText = ""; 

// --- শপ এবং ইনভেন্টরি ---
let inventory = ['black'];
let currentPenColor = 'black';
const shopItems = [
  { id: 'black', name: 'কালো কলম', price: 0, color: 'black', icon: '🖊️' },
  { id: 'blue', name: 'নীল কলম', price: 20, color: '#3498db', icon: '🖊️' },
  { id: 'red', name: 'লাল কলম', price: 30, color: '#e74c3c', icon: '🖊️' },
  { id: 'green', name: 'সবুজ কলম', price: 30, color: '#2ecc71', icon: '🖊️' },
  { id: 'pink', name: 'গোলাপি কলম', price: 50, color: '#ff7979', icon: '🖊️' },
  { id: 'rainbow', name: 'রংধনু', price: 100, color: 'rainbow', icon: '🌈' }
];

// --- ক্যানভাস ভেরিয়েবল ---
const mainCanvas = document.getElementById("drawing-board");
const mainCtx = mainCanvas.getContext("2d");
const roughCanvas = document.getElementById("rough-board");
const roughCtx = roughCanvas.getContext("2d");

// --- এলিমেন্টস ---
const msgBox = document.getElementById("msgBox");
const checkBtn = document.getElementById("checkBtn");
const nextBtn = document.getElementById("nextBtn");
const diamondDisplay = document.getElementById("diamond-display");
const levelDisplay = document.getElementById("level-display");
const progressBar = document.getElementById("progressBar");
const themeSelect = document.getElementById("themeSelect");

// --- বাংলা সংখ্যা ম্যাপ ---
const benToEng = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };
function toBengali(n) { 
    if(isNaN(n)) return "০"; 
    return n.toString().replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]); 
}
function toEnglish(str) { 
  const fullMap = { ...benToEng, "0":"0", "1":"1", "2":"2", "3":"3", "4":"4", "5":"5", "6":"6", "7":"7", "8":"8", "9":"9" };
  return parseInt(str.split("").map((c) => fullMap[c] || "").join("")); 
}

// ---------------- ১. সেভ, লোড এবং রিসেট (UPDATED) ----------------

function saveGameData() {
  const gameData = {
    diamonds: diamonds,
    modeLevels: modeLevels, // এখন আলাদা লেভেল সেভ হবে
    unlockedModes: unlockedModes, 
    currentTheme: currentTheme, 
    inventory: inventory, 
    currentPenColor: currentPenColor
  };
  localStorage.setItem("mathWizardSaveData", JSON.stringify(gameData));
}

function loadGameData() {
  try {
    const savedData = localStorage.getItem("mathWizardSaveData");
    if (savedData) {
      const data = JSON.parse(savedData);
      
      diamonds = parseInt(data.diamonds) || 0;
      
      // মোড লেভেল লোড করা
      if (data.modeLevels) {
        modeLevels = data.modeLevels;
      }

      if (data.unlockedModes) unlockedModes = data.unlockedModes;
      if (data.currentTheme) currentTheme = data.currentTheme;
      if (data.inventory) inventory = data.inventory;
      if (data.currentPenColor) currentPenColor = data.currentPenColor;
    }
  } catch (error) {
    console.log("New User or Error loading data");
  }
  
  applyTheme(currentTheme);
  updateMenuUI();
}

function resetProgress() {
  if (confirm("⚠️ সতর্কতা: সব মুছে ফেলতে চান?")) {
    diamonds = 0;
    modeLevels = { easy: 1, normal: 1, hard: 1, tricky: 1 }; // সব লেভেল ১-এ রিসেট
    unlockedModes = { easy: true, normal: false, hard: false, tricky: false };
    inventory = ['black'];
    currentPenColor = 'black';
    saveGameData();
    setTimeout(() => location.reload(), 200);
  }
}

// ---------------- ২. ভয়েস ও সাউন্ড ----------------

function speak(text) {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  let bnVoice = voices.find(v => v.lang.includes('bn') || v.lang.includes('Bangla'));
  if (bnVoice) utterance.voice = bnVoice;
  utterance.lang = 'bn-BD'; 
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

function readQuestion() {
  if (currentQuestionText) {
    speak(currentQuestionText);
  }
}

// ---------------- ৩. ক্যানভাস সেটআপ ----------------

function resizeRoughCanvas() {
  if(roughCanvas) {
    roughCanvas.width = roughCanvas.offsetWidth;
    roughCanvas.height = roughCanvas.offsetHeight;
  }
}
window.addEventListener('resize', resizeRoughCanvas);

function setupDrawing(canvas, context, colorType, lineWidth) {
  let isDrawing = false;
  let lastX = 0, lastY = 0;
  let hue = 0;

  context.lineCap = "round";
  context.lineJoin = "round";
  if (colorType !== 'rainbow') context.strokeStyle = colorType;
  context.lineWidth = lineWidth;

  const getPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX || e.touches[0].clientX;
    const clientY = e.clientY || e.touches[0].clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const startDraw = (e) => {
    isDrawing = true;
    const pos = getPos(e);
    lastX = pos.x;
    lastY = pos.y;
    if (currentPenColor !== 'rainbow' && canvas === mainCanvas) {
      context.strokeStyle = currentPenColor;
    }
  };

  const draw = (e) => {
    if (!isDrawing) return;
    if(e.cancelable) e.preventDefault();
    const pos = getPos(e);
    context.beginPath();
    if (currentPenColor === 'rainbow' && canvas === mainCanvas) {
      context.strokeStyle = `hsl(${hue}, 100%, 50%)`;
      hue = (hue + 1) % 360;
    } else if (canvas === mainCanvas) {
      context.strokeStyle = currentPenColor;
    }
    context.moveTo(lastX, lastY);
    context.lineTo(pos.x, pos.y);
    context.stroke();
    lastX = pos.x;
    lastY = pos.y;
  };

  const endDraw = () => { isDrawing = false; };

  canvas.addEventListener("mousedown", startDraw);
  canvas.addEventListener("mousemove", draw);
  canvas.addEventListener("mouseup", endDraw);
  canvas.addEventListener("mouseout", endDraw);
  canvas.addEventListener("touchstart", startDraw, { passive: false });
  canvas.addEventListener("touchmove", draw, { passive: false });
  canvas.addEventListener("touchend", endDraw);
}

mainCtx.fillStyle = "white";
mainCtx.fillRect(0, 0, mainCanvas.width, mainCanvas.height);
setupDrawing(mainCanvas, mainCtx, currentPenColor, 8);

setTimeout(resizeRoughCanvas, 500); 
setupDrawing(roughCanvas, roughCtx, "rgba(52, 152, 219, 0.7)", 4);

function clearMainCanvas() {
  mainCtx.fillStyle = "white";
  mainCtx.fillRect(0, 0, mainCanvas.width, mainCanvas.height);
}
function clearRough() { roughCtx.clearRect(0, 0, roughCanvas.width, roughCanvas.height); }
function clearCanvas() { clearMainCanvas(); clearRough(); }

function aiWriteAnswer() {
  clearMainCanvas();
  const benAnswer = toBengali(answer);
  mainCtx.font = "bold 80px 'Hind Siliguri', sans-serif";
  mainCtx.fillStyle = "#e74c3c";
  mainCtx.textAlign = "center";
  mainCtx.textBaseline = "middle";
  mainCtx.fillText(benAnswer, mainCanvas.width / 2, mainCanvas.height / 2);
  msgBox.innerText = "দেখো কিভাবে লিখতে হয়! 👀";
  msgBox.style.color = "var(--accent-color)";
}

function getTrimmedCanvas(c) {
  const ctx = c.getContext('2d');
  const copy = document.createElement('canvas').getContext('2d');
  const pixels = ctx.getImageData(0, 0, c.width, c.height);
  const l = pixels.data.length;
  let bound = { top: null, left: null, right: null, bottom: null };

  for (let i = 0; i < l; i += 4) {
    if (pixels.data[i] !== 255 || pixels.data[i + 1] !== 255 || pixels.data[i + 2] !== 255) {
      const x = (i / 4) % c.width;
      const y = ~~((i / 4) / c.width);
      if (bound.top === null) bound.top = y;
      if (bound.left === null) bound.left = x; else if (x < bound.left) bound.left = x;
      if (bound.right === null) bound.right = x; else if (bound.right < x) bound.right = x;
      if (bound.bottom === null) bound.bottom = y; else if (bound.bottom < y) bound.bottom = y;
    }
  }

  if (bound.top === null) return null;
  const padding = 20;
  const trimHeight = bound.bottom - bound.top + padding * 2;
  const trimWidth = bound.right - bound.left + padding * 2;
  const trimmed = ctx.getImageData(bound.left - padding, bound.top - padding, trimWidth, trimHeight);
  copy.canvas.width = trimWidth;
  copy.canvas.height = trimHeight;
  copy.fillStyle = "white";
  copy.fillRect(0,0, trimWidth, trimHeight);
  copy.putImageData(trimmed, 0, 0);
  return copy.canvas;
}

// ---------------- ৪. শপ ও থিম ----------------

function openShop() {
  document.getElementById("menu-screen").classList.remove("active");
  document.getElementById("menu-screen").classList.add("hidden");
  document.getElementById("shop-screen").classList.remove("hidden");
  document.getElementById("shop-screen").classList.add("active");
  renderShop();
}

function renderShop() {
  const container = document.getElementById('shop-items');
  container.innerHTML = '';
  shopItems.forEach(item => {
    const isOwned = inventory.includes(item.id);
    const isActive = currentPenColor === item.color || (currentPenColor === 'rainbow' && item.id === 'rainbow');
    const div = document.createElement('div');
    div.className = `shop-item ${isActive ? 'active' : ''}`;
    div.onclick = () => buyOrEquip(item);
    div.innerHTML = `<span class="item-icon">${item.icon}</span><div style="font-weight:bold;">${item.name}</div>${isOwned ? `<div class="item-owned">কেনা আছে ${isActive ? '(চালু)' : ''}</div>` : `<div class="item-price">💎 ${toBengali(item.price)}</div>`}`;
    container.appendChild(div);
  });
}

function buyOrEquip(item) {
  if (inventory.includes(item.id)) {
    currentPenColor = item.color === 'rainbow' ? 'rainbow' : item.color;
    saveGameData();
    renderShop();
  } else {
    if (diamonds >= item.price) {
      if(confirm(`${toBengali(item.price)} হীরা দিয়ে কিনতে চাও?`)) {
        diamonds -= item.price;
        inventory.push(item.id);
        currentPenColor = item.color === 'rainbow' ? 'rainbow' : item.color;
        diamondDisplay.innerText = toBengali(diamonds);
        saveGameData();
        renderShop();
      }
    } else {
      alert("যথেষ্ট হীরা নেই!");
    }
  }
}

function changeTheme(themeName) {
  currentTheme = themeName;
  applyTheme(themeName);
  saveGameData();
}

function applyTheme(themeName) {
  document.body.className = themeName;
  if(themeSelect) themeSelect.value = themeName;
}

// ---------------- ৫. গেম প্লে ----------------

function updateProgressBar() {
  let percentage = (currentLevel / 50) * 100;
  if (percentage > 100) percentage = 100;
  progressBar.style.width = percentage + "%";
}

function triggerPraise() {
  const praises = ["চমৎকার! 😍", "অসাধারণ! 🔥", "দারুণ! ✨", "সাবাস! 🚀"];
  const word = praises[Math.floor(Math.random() * praises.length)];
  const popup = document.createElement("div");
  popup.innerText = word;
  popup.className = "praise-popup";
  document.body.appendChild(popup);
  setTimeout(() => { if(popup.parentNode) popup.parentNode.removeChild(popup); }, 1200);
}

async function initAI() {
  msgBox.innerText = "AI চালু হচ্ছে... ⏳";
  worker = Tesseract.createWorker({ logger: (m) => console.log(m) });
  try {
    await worker.load();
    await worker.loadLanguage("ben");
    await worker.initialize("ben");
    await worker.setParameters({ tessedit_char_whitelist: "0123456789০১২৩৪৫৬৭৮৯", tessedit_pageseg_mode: '10' });
    msgBox.innerText = "AI প্রস্তুত! 🇧";
    msgBox.style.color = "var(--success-color)";
    checkBtn.innerText = "চেক করো ✅";
    checkBtn.disabled = false;
  } catch (e) {
    console.error(e);
    msgBox.innerText = "ইন্টারনেট চেক করো!";
  }
}
initAI();

function updateMenuUI() {
  ["normal", "hard", "tricky"].forEach((mode) => {
    const btn = document.getElementById(`btn-${mode}`);
    const status = btn.querySelector(".status");
    if (unlockedModes[mode]) {
      btn.classList.remove("locked");
      status.innerHTML = "খেলুন";
      status.classList.remove("lock");
      status.classList.add("open");
      btn.onclick = () => startGame(mode);
    } else {
      btn.onclick = () => unlockMode(mode);
    }
  });
  diamondDisplay.innerText = toBengali(diamonds);
}

function unlockMode(mode) {
  if (diamonds >= 30) {
    if (confirm("৩০টি হীরা খরচ করবে?")) {
      diamonds -= 30;
      unlockedModes[mode] = true;
      saveGameData();
      updateMenuUI();
    }
  } else {
    alert("হীরা নেই!");
  }
}

function startGame(mode) {
  currentMode = mode;
  // --- ফিক্স: যেই মোড সিলেক্ট করা হয়েছে, সেই মোডের লেভেল লোড করা ---
  currentLevel = modeLevels[mode] || 1; 
  
  document.getElementById("menu-screen").classList.remove("active");
  document.getElementById("menu-screen").classList.add("hidden");
  document.getElementById("game-screen").classList.remove("hidden");
  document.getElementById("game-screen").classList.add("active");
  document.getElementById("victory-area").style.display = "none";
  document.getElementById("math-area").style.display = "block";
  document.querySelector(".canvas-wrapper").style.display = "flex"; 
  resizeRoughCanvas(); 
  generateQuestion();
}

function showMenu() {
  document.getElementById("game-screen").classList.remove("active");
  document.getElementById("game-screen").classList.add("hidden");
  document.getElementById("shop-screen").classList.remove("active");
  document.getElementById("shop-screen").classList.add("hidden");
  document.getElementById("menu-screen").classList.remove("hidden");
  document.getElementById("menu-screen").classList.add("active");
  saveGameData(); 
  updateMenuUI();
}

function generateQuestion() {
  clearMainCanvas();
  clearRough();
  updateProgressBar();
  if (worker) {
    checkBtn.innerText = "চেক করো ✅";
    checkBtn.disabled = false;
    msgBox.innerText = "উত্তর লেখো ✍️";
    msgBox.style.color = "var(--text-sub)";
  }
  checkBtn.style.display = "inline-block";
  nextBtn.style.display = "none";
  levelDisplay.innerText = toBengali(currentLevel);

  if (currentLevel > 50) {
    triggerVictory();
    return;
  }
  let max = 10;
  if (currentMode === "easy") max = currentLevel <= 20 ? 10 : 20;
  else if (currentMode === "normal") max = 30;
  else max = 50;

  if (currentLevel <= 20) setupMath("+", max);
  else if (currentLevel <= 40) setupMath("-", max);
  else setupMath("*", 10);
  if ((currentMode === "normal" || currentMode === "hard") && currentLevel > 40) setupMath("/", 10);
}

function setupMath(op, limit) {
  operator = op;
  let title = "";
  let verbalOp = ""; 
  if (op === "+") {
    num1 = Math.floor(Math.random() * limit) + 1;
    num2 = Math.floor(Math.random() * limit) + 1;
    answer = num1 + num2;
    title = "যোগ (+)";
    verbalOp = "যোগ";
  } else if (op === "-") {
    num1 = Math.floor(Math.random() * limit) + 5;
    num2 = Math.floor(Math.random() * (num1 - 1)) + 1;
    answer = num1 - num2;
    title = "বিয়োগ (-)";
    verbalOp = "বিয়োগ";
  } else if (op === "*") {
    num1 = Math.floor(Math.random() * limit) + 1;
    num2 = Math.floor(Math.random() * limit) + 1;
    answer = num1 * num2;
    title = "গুণ (×)";
    operator = "×";
    verbalOp = "গুণ";
  } else if (op === "/") {
    answer = Math.floor(Math.random() * 9) + 1;
    num2 = Math.floor(Math.random() * 5) + 2;
    num1 = answer * num2;
    title = "ভাগ (÷)";
    operator = "÷";
    verbalOp = "ভাগ";
  }
  document.getElementById("game-title").innerText = title;
  document.getElementById("num1").innerText = toBengali(num1);
  document.getElementById("num2").innerText = toBengali(num2);
  document.getElementById("operator").innerText = operator;
  currentQuestionText = `${toBengali(num1)} ${verbalOp} ${toBengali(num2)} কত হয়?`;
}

checkBtn.addEventListener("click", async () => {
  if (!worker) return;
  checkBtn.disabled = true;
  msgBox.innerText = "দেখছি... 🤔";
  const trimmedCanvas = getTrimmedCanvas(mainCanvas);
  if (!trimmedCanvas) {
    msgBox.innerText = "কিছু লেখোনি! ❌";
    msgBox.style.color = "var(--danger-color)";
    checkBtn.disabled = false;
    return;
  }
  const imgData = trimmedCanvas.toDataURL("image/png");
  try {
    const { data: { text } } = await worker.recognize(imgData);
    let cleanedText = text.replace(/[^0-9০-৯]/g, "");
    if (!cleanedText) {
      msgBox.innerText = "বুঝতে পারিনি! ❌";
      msgBox.style.color = "var(--danger-color)";
      checkBtn.disabled = false;
      return;
    }
    const userVal = toEnglish(cleanedText);
    if (userVal === answer) {
      checkBtn.style.display = "none";
      nextBtn.style.display = "inline-block";
      msgBox.innerText = `সঠিক উত্তর! 🎉`;
      msgBox.style.color = "var(--success-color)";
      try {
        diamonds++;
        currentLevel++;
        
        // --- ফিক্স: যেই মোডে আছি, সেই মোডের লেভেল আপডেট করা ---
        modeLevels[currentMode] = currentLevel;
        
        saveGameData();
        updateProgressBar();
        diamondDisplay.innerText = toBengali(diamonds);
        triggerPraise(); 
        celebrate();
      } catch(err) { console.log(err); }
    } else {
      msgBox.innerText = `ভুল! ${toBengali(userVal)} ❌`;
      msgBox.style.color = "var(--danger-color)";
      checkBtn.disabled = false;
    }
  } catch (e) {
    if(checkBtn.style.display !== "none") {
        msgBox.innerText = "সমস্যা হচ্ছে।";
        checkBtn.disabled = false;
    }
  }
});

nextBtn.addEventListener("click", generateQuestion);

function triggerVictory() {
  document.getElementById("math-area").style.display = "none";
  document.querySelector(".canvas-wrapper").style.display = "none";
  document.getElementById("victory-area").style.display = "block";
  addDiamond(50);
  celebrate();
}
function celebrate() {
  const colors = ["#e74c3c", "#3498db", "#f1c40f", "#2ecc71"];
  for (let i = 0; i < 30; i++) {
    const confetti = document.createElement("div");
    confetti.classList.add("confetti");
    confetti.style.left = Math.random() * 100 + "vw";
    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    confetti.style.animationDuration = Math.random() * 2 + 1 + "s";
    document.body.appendChild(confetti);
    setTimeout(() => confetti.remove(), 3000);
  }
}

// ---------------- চিট কোড ----------------
setTimeout(() => {
  const boxes = document.querySelectorAll('.diamond-box');
  boxes.forEach(box => {
    box.style.cursor = "pointer";
    box.onclick = function() {
      const code = prompt("গোপন কোড (Cheat):");
      if(!code) return;
      const clean = code.trim().toLowerCase();
      if(clean === "money") {
        diamonds += 500;
        saveGameData();
        updateMenuUI();
        diamondDisplay.innerText = toBengali(diamonds);
        alert("💎 ৫০০ হীরা যোগ হয়েছে!");
      } else if(clean === "unlock") {
        unlockedModes = { easy: true, normal: true, hard: true, tricky: true };
        saveGameData();
        updateMenuUI();
        alert("🔓 সব আনলক হয়েছে!");
      } else {
        alert("❌ ভুল কোড!");
      }
    };
  });
}, 1000);

loadGameData();