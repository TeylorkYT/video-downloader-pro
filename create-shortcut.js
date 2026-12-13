const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Determine real desktop folder (OneDrive or standard)
let desktopPath = path.join(process.env.USERPROFILE, 'OneDrive', 'Desktop');
if (!fs.existsSync(desktopPath)) {
  desktopPath = path.join(process.env.USERPROFILE, 'Desktop');
}

// Windows Start Menu Programs folder
const startMenuPath = path.join(
  process.env.APPDATA,
  'Microsoft',
  'Windows',
  'Start Menu',
  'Programs'
);

const electronExe = path.resolve(__dirname, 'server/node_modules/electron/dist/electron.exe');
const serverDir = path.resolve(__dirname, 'server');
const iconIco = path.resolve(__dirname, 'server/public/icon.ico');

const desktopShortcut = path.join(desktopPath, 'Video Downloader Pro.lnk');
const startMenuShortcut = path.join(startMenuPath, 'Video Downloader Pro.lnk');

function makeShortcut(destLink) {
  const vbs = [
    'Set oWS = WScript.CreateObject("WScript.Shell")',
    `sLinkFile = "${destLink}"`,
    'Set oLink = oWS.CreateShortcut(sLinkFile)',
    `oLink.TargetPath = "${electronExe}"`,
    `oLink.Arguments = """${serverDir}"""`,
    `oLink.WorkingDirectory = "${serverDir}"`,
    'oLink.Description = "Video Downloader Pro - Descarga videos en calidad HD"',
    `oLink.IconLocation = "${iconIco},0"`,
    'oLink.Save',
  ].join('\r\n');

  const tmpVbs = path.join(__dirname, `temp_${Date.now()}_shortcut.vbs`);
  fs.writeFileSync(tmpVbs, vbs, 'utf8');

  try {
    execSync(`cscript //nologo "${tmpVbs}"`);
    console.log('✅ Acceso directo creado en:', destLink);
  } catch (e) {
    console.error('❌ Error creando acceso directo en', destLink, ':', e.message);
  } finally {
    if (fs.existsSync(tmpVbs)) fs.unlinkSync(tmpVbs);
  }
}

// 1. Create on Desktop
makeShortcut(desktopShortcut);

// 2. Create in Windows Start Menu
if (fs.existsSync(startMenuPath)) {
  makeShortcut(startMenuShortcut);
}

console.log('\n======================================================');
console.log('¡Acceso directo listo para el Menú Inicio y Escritorio!');
console.log('======================================================');
