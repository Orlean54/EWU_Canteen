const { app, BrowserWindow } = require("electron");
const path = require("path");

let mainWindow;

app.whenReady().then(() => {

    const portableDir =
        process.env.PORTABLE_EXECUTABLE_DIR ||
        path.dirname(process.execPath);

    global.userDataPath = path.join(
        portableDir,
        "database"
    );

    require("./app");

    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800
    });

    mainWindow.loadURL("http://localhost:3000");

    console.log("Database path:", global.userDataPath);
});