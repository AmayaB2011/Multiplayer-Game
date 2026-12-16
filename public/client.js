const socket = io();
const $ = id => document.getElementById(id);

let myName = "";
let myCode = "";

// Create a room
$("createGame").onclick = () => {
  myName = $("nameInput").value;
  socket.emit("create", myName, reply => {
    if (reply.error) $("error").textContent = reply.error;
  });
};

// Join a room
$("joinGame").onclick = () => {
  myName = $("nameInput").value;
  socket.emit("join", { code: $("codeInput").value, name: myName }, reply => {
    if (reply.error) $("error").textContent = reply.error;
  });
};

// Host clicks Start
$("start").onclick = () => socket.emit("start");
socket.on("room", room => {
  myCode = room.code;
  $("container").style.display = "none";
  $("room").style.display = "block";
  $("roomCode").textContent = room.code;

  $("players").innerHTML = "";
  for (const name of room.players) {
    const li = document.createElement("li");
    li.textContent = name;
    $("players").appendChild(li);
  }

  // Only the host sees the Start button
  $("start").style.display = room.hostId === socket.id ? "inline-block" : "none";
});

// The host started the game: remember who we are, then go to game.html
socket.on("gameStarted", () => {
  sessionStorage.setItem("session", JSON.stringify({ code: myCode, name: myName }));
  location.href = "game.html";
});