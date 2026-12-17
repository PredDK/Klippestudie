// Klippestudie – hovedproces for Windows-programmet
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

// Grafikkortet skal bruges til afkodning og tegning
app.commandLine.appendSwitch('enable-features', 'PlatformHEVCDecoderSupport,AcceleratedVideoEncoder,AcceleratedVideoDecodeLinuxGL');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('force_high_performance_gpu');

function ffmpegPath() {
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const candidates = app.isPackaged
    ? [path.join(process.resourcesPath, 'ffmpeg', exe)]
    : [path.join(__dirname, 'ffmpeg', exe)];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return exe; // fra PATH
}

let win = null;
function createWindow() {
  win = new BrowserWindow({
    width: 1600, height: 960, minWidth: 1180, minHeight: 720,
    backgroundColor: '#0e0f13', title: 'Klippestudie', show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: false,
      nodeIntegration: false,
      backgroundThrottling: false,
      additionalArguments: ['--ks-ffmpeg=' + ffmpegPath(), '--ks-version=' + app.getVersion()]
    }
  });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  // Links til hjemmesider åbnes i den almindelige browser
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  // F12 eller Ctrl+Shift+I åbner udviklerværktøjer (til fejlfinding)
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i'))) win.webContents.toggleDevTools();
    if (input.type === 'keyDown' && input.key === 'F11') win.setFullScreen(!win.isFullScreen());
  });
  win.webContents.on('render-process-gone', (e, d) => {
    dialog.showMessageBox(win, { type: 'error', title: 'Klippestudie', message: 'Editoren stoppede uventet (' + d.reason + '). Den genstartes nu – dit projekt er gemt automatisk.' }).then(() => win.reload());
  });
}

ipcMain.handle('ks:save-dialog', async (_e, opts) => {
  const r = await dialog.showSaveDialog(win, {
    title: 'Gem video',
    defaultPath: path.join(app.getPath('videos'), opts.name || 'video.mp4'),
    filters: [{ name: 'MP4-video', extensions: ['mp4'] }]
  });
  return r.canceled ? null : r.filePath;
});
ipcMain.handle('ks:show-in-folder', (_e, p) => { shell.showItemInFolder(p); return true; });
ipcMain.handle('ks:open-path', (_e, p) => shell.openPath(p));
ipcMain.handle('ks:gpu-info', async () => { try { return await app.getGPUInfo('basic'); } catch (e) { return null; } });

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
