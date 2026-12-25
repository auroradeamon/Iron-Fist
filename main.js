// main.js
const { app, BrowserWindow } = require("electron");

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 700,
    autoHideMenuBar: true,
  });
  win.loadFile("index.html"); // your game's entry point
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());