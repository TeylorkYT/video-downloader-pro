const path = require('path');
const fs = require('fs');
const { validateVideoUrl } = require('../utils/urlValidator');
let ytdlp;
try {
  ytdlp = require('yt-dlp-exec');
} catch {
  ytdlp = null;
}

const DEFAULT_DEST = path.resolve(__dirname, '../../downloads');

async function downloadVideo(url, index = 1, destDir = DEFAULT_DEST, quality = '1080') {
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  const validation = validateVideoUrl(url);
  if (!validation.valid) {
    throw new Error(`Validación fallida: ${validation.error}`);
  }

  console.log(`\n==================================================`);
  console.log(`[${index}] Procesando video (${validation.platform}):`);
  console.log(`URL: ${url}`);

  if (!ytdlp) {
    throw new Error('yt-dlp no está disponible en node_modules');
  }

  // 1. Get metadata
  console.log(`-> Extrayendo metadatos en calidad HD (${quality}p)...`);
  const info = await ytdlp(url, {
    dumpSingleJson: true,
    noWarnings: true,
    noCheckCertificates: true,
    preferFreeFormats: true,
  });

  const rawTitle = info.title || `facebook_video_${Date.now()}`;
  const cleanTitle = rawTitle.replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 80);
  const outTemplate = path.join(destDir, `${index}_${cleanTitle}.%(ext)s`);

  console.log(`-> Título: ${rawTitle}`);
  if (info.duration) console.log(`-> Duración: ${info.duration}s`);
  if (info.uploader) console.log(`-> Creador/Página: ${info.uploader}`);

  // 2. Download in best HD quality
  console.log(`-> Descargando en calidad máxima HD (<= ${quality}p)...`);
  const filesBefore = new Set(fs.readdirSync(destDir));

  await ytdlp(url, {
    output: outTemplate,
    format: `bestvideo[height<=${quality}]+bestaudio/best[height<=${quality}]/best`,
    noPlaylist: true,
    noWarnings: true,
    noCheckCertificates: true,
  });

  // Find the newly generated file
  const filesAfter = fs.readdirSync(destDir);
  const matched = filesAfter.find(f => !filesBefore.has(f)) || filesAfter.find(f => f.startsWith(`${index}_`));
  if (!matched) {
    throw new Error('No se encontró el archivo descargado en la carpeta de destino');
  }

  const finalPath = path.join(destDir, matched);
  const stats = fs.statSync(finalPath);
  const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);

  console.log(`✅ Descarga completada con éxito!`);
  console.log(`-> Archivo: ${matched}`);
  console.log(`-> Tamaño: ${sizeMb} MB`);
  console.log(`-> Ruta: ${finalPath}`);

  return {
    index,
    url,
    title: rawTitle,
    filename: matched,
    path: finalPath,
    sizeMb: `${sizeMb} MB`,
    duration: info.duration ? `${info.duration}s` : 'Desconocida',
    uploader: info.uploader || 'N/A',
  };
}

async function main() {
  const args = process.argv.slice(2);
  const targetUrls = args.length > 0 ? args : [
    'https://www.facebook.com/share/r/1GhRZaSwFq/',
    'https://www.facebook.com/share/r/1KPLYytsoh/',
    'https://www.facebook.com/share/v/14u5jdUaode/',
  ];

  console.log(`Iniciando descarga de ${targetUrls.length} video(s)...`);
  console.log(`Carpeta de destino: ${DEFAULT_DEST}`);

  const existingFiles = fs.existsSync(DEFAULT_DEST) ? fs.readdirSync(DEFAULT_DEST) : [];
  let nextIndex = 1;
  existingFiles.forEach(f => {
    const match = f.match(/^(\d+)_/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num >= nextIndex) nextIndex = num + 1;
    }
  });

  const results = [];
  for (let i = 0; i < targetUrls.length; i++) {
    const currentIndex = nextIndex + i;
    try {
      const res = await downloadVideo(targetUrls[i], currentIndex, DEFAULT_DEST, '1080');
      results.push(res);
    } catch (err) {
      console.error(`❌ Error descargando [${currentIndex}] ${targetUrls[i]}: ${err.message}`);
      results.push({
        index: currentIndex,
        url: targetUrls[i],
        error: err.message,
      });
    }
  }

  console.log('\n==================================================');
  console.log('RESUMEN DE DESCARGAS:');
  console.log('==================================================');
  results.forEach(r => {
    if (r.error) {
      console.log(`[${r.index}] ❌ Fallido: ${r.url} - ${r.error}`);
    } else {
      console.log(`[${r.index}] ✅ ${r.filename} (${r.sizeMb})`);
    }
  });
}

if (require.main === module) {
  main();
}

module.exports = { downloadVideo };
