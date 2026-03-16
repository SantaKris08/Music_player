const fileInput = document.getElementById("fileInput");
const songList = document.getElementById("songList");
const historyList = document.getElementById("historyList");
const audioPlayer = document.getElementById("audioPlayer");
const nowPlaying = document.getElementById("nowPlaying");
const progressBar = document.getElementById("progressBar");
const currentTimeEl = document.getElementById("currentTime");
const durationEl = document.getElementById("duration");
const volumeBar = document.getElementById("volumeBar");
const playBtn = document.getElementById("playBtn");
const canvas = document.getElementById("visualizer");
const ctx = canvas.getContext("2d");

let songs = [];
let queue = [];
let currentIndex = -1;
let history = JSON.parse(localStorage.getItem("history")) || [];

let audioContext, analyser, source;

/* Upload songs */
fileInput.addEventListener("change", () => {
  const newSongs = Array.from(fileInput.files);
  songs = [...songs, ...newSongs];
  displaySongs();
});

/* Display songs */
function displaySongs(){
  songList.innerHTML="";
  songs.forEach((song,index)=>{
    const card=document.createElement("div");
    card.className="song-card";
    if(index===currentIndex) card.classList.add("active");
    card.textContent=song.name;

    card.onclick=()=>{
      queue=songs;
      currentIndex=index;
      startPlaying();
    };

    songList.appendChild(card);
  });
}

/* Start playing */
function startPlaying(){
  const song=queue[currentIndex];
  audioPlayer.src=URL.createObjectURL(song);
  audioPlayer.play();
  playBtn.textContent="⏸";
  nowPlaying.textContent=song.name;

  if(!audioContext){
    setupVisualizer();
  }

  addToHistory(song.name);
  displaySongs();
}

/* Controls */
function nextSong(){
  if(currentIndex<queue.length-1){
    currentIndex++;
    startPlaying();
  }
}

function prevSong(){
  if(currentIndex>0){
    currentIndex--;
    startPlaying();
  }
}

function togglePlay(){
  if(audioPlayer.paused){
    audioPlayer.play();
    playBtn.textContent="⏸";
  } else {
    audioPlayer.pause();
    playBtn.textContent="▶";
  }
}

audioPlayer.addEventListener("ended", nextSong);

/* Timeline */
audioPlayer.addEventListener("timeupdate",()=>{
  if(audioPlayer.duration){
    progressBar.value=(audioPlayer.currentTime/audioPlayer.duration)*100;
    currentTimeEl.textContent=formatTime(audioPlayer.currentTime);
    durationEl.textContent=formatTime(audioPlayer.duration);
  }
});

progressBar.addEventListener("input",()=>{
  audioPlayer.currentTime=(progressBar.value/100)*audioPlayer.duration;
});

function formatTime(sec){
  let m=Math.floor(sec/60);
  let s=Math.floor(sec%60);
  if(s<10) s="0"+s;
  return `${m}:${s}`;
}

/* Volume */
volumeBar.addEventListener("input",()=>{
  audioPlayer.volume=volumeBar.value;
});

/* History */
function addToHistory(name){
  history=history.filter(s=>s!==name);
  history.unshift(name);
  history=history.slice(0,10);
  localStorage.setItem("history",JSON.stringify(history));
  displayHistory();
}

function displayHistory(){
  historyList.innerHTML="";
  history.forEach((song,index)=>{
    const li=document.createElement("li");
    li.innerHTML=`
      <span>${song}</span>
      <button class="delete-btn" onclick="deleteHistory(${index})">✖</button>
    `;
    historyList.appendChild(li);
  });
}

function deleteHistory(index){
  history.splice(index,1);
  localStorage.setItem("history",JSON.stringify(history));
  displayHistory();
}

function clearHistory(){
  history=[];
  localStorage.removeItem("history");
  displayHistory();
}

displayHistory();

/* Visualizer setup */
function setupVisualizer(){
  audioContext=new (window.AudioContext||window.webkitAudioContext)();
  analyser=audioContext.createAnalyser();
  source=audioContext.createMediaElementSource(audioPlayer);

  source.connect(analyser);
  analyser.connect(audioContext.destination);
  analyser.fftSize=256;

  drawVisualizer();
}

/* Draw visualizer */
function drawVisualizer(){
  requestAnimationFrame(drawVisualizer);

  const bufferLength=analyser.frequencyBinCount;
  const dataArray=new Uint8Array(bufferLength);
  analyser.getByteFrequencyData(dataArray);

  ctx.clearRect(0,0,canvas.width,canvas.height);

  let barWidth=(canvas.width/bufferLength)*2.5;
  let x=0;

  for(let i=0;i<bufferLength;i++){
    let barHeight=dataArray[i];
    ctx.fillStyle="rgb(150,80,255)";
    ctx.fillRect(x,canvas.height-barHeight/2,barWidth,barHeight/2);
    x+=barWidth+1;
  }
}

/* Resize canvas */
function resizeCanvas(){
  canvas.width=canvas.clientWidth;
  canvas.height=canvas.clientHeight;
}
window.addEventListener("resize",resizeCanvas);
resizeCanvas();
