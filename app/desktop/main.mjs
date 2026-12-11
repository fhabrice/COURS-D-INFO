/* ============================================================================
   STRUCTO — Application desktop (Electron)
   ----------------------------------------------------------------------------
   Démarre un petit serveur HTTP local (127.0.0.1) qui sert les fichiers de
   l'application, puis ouvre une fenêtre dessus. Le serveur local est nécessaire
   car l'application lit le plan DXF avec fetch() (interdit en file://).
   ========================================================================== */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, Menu, shell, dialog } from 'electron';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(ROOT, 'build');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.dxf': 'application/dxf; charset=us-ascii',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
};

/* --------------------------------------------------------- serveur local */
function creerServeur() {
  return http.createServer((req, res) => {
    try {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = url === '/' ? 'index.html' : url.replace(/^\/+/, '');
      const fichier = path.resolve(ROOT, rel);
      // pas de sortie du dossier applicatif (anti path traversal)
      if (fichier !== ROOT && !fichier.startsWith(ROOT + path.sep)) {
        res.writeHead(403).end('Interdit');
        return;
      }
      fs.readFile(fichier, (err, data) => {
        if (err) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Introuvable');
          return;
        }
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(fichier).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'no-cache',
        });
        res.end(data);
      });
    } catch {
      res.writeHead(500).end('Erreur');
    }
  });
}

/* --------------------------------------------------------------- fenêtre */
function creerFenetre(url) {
  const win = new BrowserWindow({
    width: 1500,
    height: 950,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#f3f7fb',
    title: 'Structo — Dimensionnement & devis',
    icon: path.join(BUILD, 'icon.png'),
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: true,
    },
  });

  win.once('ready-to-show', () => win.show());

  // liens externes → navigateur par défaut, jamais dans la fenêtre applicative
  win.webContents.setWindowOpenHandler(({ url: u }) => {
    if (/^https?:\/\/(127\.0\.0\.1|localhost)([:/]|$)/.test(u)) return { action: 'allow' };
    shell.openExternal(u);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, u) => {
    if (!u.startsWith(url)) e.preventDefault();
  });

  const modele = [
    {
      label: 'Fichier',
      submenu: [
        { label: 'Imprimer le rapport…', accelerator: 'CmdOrCtrl+P', click: () => win.webContents.print({ silent: false }) },
        { type: 'separator' },
        app.isMac ? { role: 'close', label: 'Fermer' } : { role: 'quit', label: 'Quitter' },
      ],
    },
    { label: 'Édition', role: 'editMenu' },
    {
      label: 'Affichage',
      submenu: [
        { role: 'reload', label: 'Recharger' },
        { role: 'toggleDevTools', label: 'Outils de développement' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Zoom par défaut' },
        { role: 'zoomIn', label: 'Zoom avant' },
        { role: 'zoomOut', label: 'Zoom arrière' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Plein écran' },
      ],
    },
    {
      label: 'Aide',
      submenu: [
        {
          label: 'À propos de Structo',
          click: () => dialog.showMessageBox(win, {
            type: 'info',
            title: 'À propos de Structo',
            message: `Structo ${app.getVersion()}`,
            detail:
              'Outil d’avant-projet : dimensionnement béton armé et devis à partir d’un plan.\n\n'
              + 'Normes : Eurocode 2 et BAEL 91 (simplifiées).\n'
              + 'Les résultats doivent être validés par un ingénieur structure\n'
              + '(vent, séisme et contreventement non calculés).',
            buttons: ['OK'],
          }),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(modele));

  win.loadURL(url);
  return win;
}

/* ------------------------------------------------------------------- main */
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [w] = BrowserWindow.getAllWindows();
    if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
  });

  app.whenReady().then(() => {
    const serveur = creerServeur();
    serveur.listen(0, '127.0.0.1', () => {
      const { port } = serveur.address();
      creerFenetre(`http://127.0.0.1:${port}/index.html`);
    });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        const s = serveur.address();
        creerFenetre(`http://127.0.0.1:${s.port}/index.html`);
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('before-quit', () => app.removeAllListeners('window-all-closed'));
}
