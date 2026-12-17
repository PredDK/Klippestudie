// Klippestudie – bro mellem editoren og Windows (FFmpeg, gem-dialog, filer)
const { contextBridge, ipcRenderer, webUtils } = require('electron');
const { spawn, execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : ''; };
const FFMPEG = arg('ks-ffmpeg') || 'ffmpeg';
const VERSION = arg('ks-version') || '';
const TMP = path.join(os.tmpdir(), 'klippestudie');
try { fs.mkdirSync(TMP, { recursive: true }); } catch (e) {}

function run(file, args, timeout = 20000) {
  return new Promise(res => {
    execFile(file, args, { timeout, windowsHide: true, maxBuffer: 8 << 20 }, (err, stdout, stderr) =>
      res({ ok: !err, code: err ? (err.code ?? 1) : 0, out: String(stdout || ''), err: String(stderr || '') }));
  });
}

// Encodere i den rækkefølge, de foretrækkes: grafikkort først, så processoren
const ENCODERS = {
  h264: [['h264_nvenc', 'NVIDIA NVENC', true], ['h264_amf', 'AMD AMF', true], ['h264_qsv', 'Intel Quick Sync', true], ['libx264', 'processoren (x264)', false]],
  hevc: [['hevc_nvenc', 'NVIDIA NVENC', true], ['hevc_amf', 'AMD AMF', true], ['hevc_qsv', 'Intel Quick Sync', true], ['libx265', 'processoren (x265)', false]],
  av1:  [['av1_nvenc', 'NVIDIA NVENC', true], ['av1_amf', 'AMD AMF', true], ['av1_qsv', 'Intel Quick Sync', true], ['libsvtav1', 'processoren (SVT-AV1)', false]]
};
let detectP = null;
async function detectEncoders() {
  const res = { ffmpeg: FFMPEG, ok: false, version: '', gpu: '', codecs: {}, tested: [] };
  const v = await run(FFMPEG, ['-hide_banner', '-version'], 15000);
  if (!v.ok) { res.error = 'FFmpeg kunne ikke startes: ' + (v.err || v.code); return res; }
  res.ok = true; res.version = (v.out.split('\n')[0] || '').replace('ffmpeg version ', '').slice(0, 60);
  const list = (await run(FFMPEG, ['-hide_banner', '-encoders'], 15000)).out;
  for (const [codec, cands] of Object.entries(ENCODERS)) {
    for (const [name, label, hw] of cands) {
      if (!new RegExp('\\s' + name + '\\s').test(list)) continue;
      const t = await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=1920x1080:r=30', '-frames:v', '5', '-pix_fmt', 'yuv420p', '-c:v', name, '-f', 'null', '-'], 20000);
      res.tested.push({ name, ok: t.ok, err: t.ok ? '' : t.err.trim().split('\n').slice(-2).join(' ').slice(0, 300) });
      if (t.ok) { res.codecs[codec] = { name, label, hw }; break; }
    }
  }
  if (process.platform === 'win32') {
    const n = await run('nvidia-smi', ['--query-gpu=name,driver_version', '--format=csv,noheader'], 8000);
    if (n.ok && n.out.trim()) res.gpu = n.out.trim().split('\n')[0];
    else {
      const p = await run('powershell', ['-NoProfile', '-Command', '(Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name) -join ", "'], 10000);
      if (p.ok) res.gpu = p.out.trim();
    }
  }
  return res;
}

const jobs = new Map();
let jobSeq = 0;
function startEncode(args) {
  const id = ++jobSeq;
  const child = spawn(FFMPEG, args, { windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] });
  const job = { child, log: '', exited: null, waiters: [] };
  child.stderr.on('data', d => { job.log = (job.log + d.toString()).slice(-12000); });
  child.stdin.on('error', () => {});
  const done = new Promise(res => {
    child.on('error', e => { job.log += '\n' + e.message; job.exited = { code: -1 }; res(job.exited); });
    child.on('close', code => { job.exited = { code }; res(job.exited); });
  });
  job.done = done;
  jobs.set(id, job);
  return id;
}
function write(id, u8) {
  const job = jobs.get(id);
  if (!job) return Promise.reject(new Error('ingen eksport kører'));
  if (job.exited) return Promise.reject(new Error('FFmpeg stoppede: ' + job.log.trim().split('\n').slice(-3).join(' ')));
  const buf = Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength);
  return new Promise((res, rej) => {
    const ok = job.child.stdin.write(buf, e => { if (e) rej(new Error('FFmpeg tog ikke imod billedet: ' + e.message)); });
    if (ok) { res(); return; }
    let settled = false;
    job.child.stdin.once('drain', () => { if (!settled) { settled = true; res(); } });
    job.done.then(() => { if (!settled) { settled = true; rej(new Error('FFmpeg stoppede: ' + job.log.trim().split('\n').slice(-3).join(' '))); } });
  });
}
async function finish(id) {
  const job = jobs.get(id);
  if (!job) throw new Error('ingen eksport kører');
  try { job.child.stdin.end(); } catch (e) {}
  const r = await job.done;
  jobs.delete(id);
  return { code: r.code, log: job.log };
}
function kill(id) {
  const job = jobs.get(id);
  if (!job) return;
  try { job.child.stdin.destroy(); } catch (e) {}
  try { job.child.kill('SIGKILL'); } catch (e) {}
  jobs.delete(id);
}

contextBridge.exposeInMainWorld('klippestudieDesktop', {
  version: VERSION,
  platform: process.platform,
  detectEncoders: () => (detectP = detectP || detectEncoders()),
  saveDialog: name => ipcRenderer.invoke('ks:save-dialog', { name }),
  showInFolder: p => ipcRenderer.invoke('ks:show-in-folder', p),
  openPath: p => ipcRenderer.invoke('ks:open-path', p),
  gpuInfo: () => ipcRenderer.invoke('ks:gpu-info'),
  fileUrl: p => pathToFileURL(p).href,
  pathForFile: f => { try { return webUtils.getPathForFile(f) || ''; } catch (e) { return ''; } },
  writeTemp: (name, u8) => { const p = path.join(TMP, Date.now() + '-' + String(name).replace(/[^\w.-]/g, '_')); fs.writeFileSync(p, Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength)); return p; },
  removeFile: p => { try { fs.unlinkSync(p); return true; } catch (e) { return false; } },
  fileSize: p => { try { return fs.statSync(p).size; } catch (e) { return -1; } },
  startEncode, write, finish, kill
});
