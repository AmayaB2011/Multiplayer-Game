const socket = io();
const $ = id => document.getElementById(id);
const saved = JSON.parse(sessionStorage.getItem("session") || "null");

if (!saved) {
  $("info").textContent = "No saved game found. Go back to the lobby and join a room first.";
} else {
  socket.on("connect", () => {
    socket.emit("enterGame", saved, reply => {
      if (reply.error) {
        $("info").textContent = "Couldn't join the game: " + reply.error;
        return;
      }
      $("info").textContent = `Game: ${saved.code}`;

      $("players").innerHTML = "";
      for (const name of reply.players) {
        const li = document.createElement("li");
        li.textContent = name;
        $("players").appendChild(li);
      }
    });
  });
}

function sayHi() {
    socket.emit("sayHi");
}

socket.on("someoneSaidHi", name => {
    console.log(`${name} says hi!`);
});