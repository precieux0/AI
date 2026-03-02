import express from 'express';
import bodyParser from 'body-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase } from './database.js';
import { getWhatsAppClient, getActiveClients } from './whatsapp/client.js';
import pn from 'awesome-phonenumber';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Initialiser la base de données
await initDatabase();
console.log('✅ Base de données prête');

// Page d'accueil
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Health check pour Render
app.get('/health', (req, res) => {
  const activeClients = getActiveClients();
  res.json({
    status: 'OK',
    message: 'OKITAKOY AI est en ligne 🎉',
    timestamp: new Date().toISOString(),
    activeSessions: activeClients.length,
    sessions: activeClients,
    uptime: process.uptime()
  });
});

// API pour le pairing
app.get('/pair', async (req, res) => {
  let num = req.query.number;
  
  if (!num) {
    return res.status(400).json({ 
      success: false, 
      error: 'Le numéro est requis' 
    });
  }

  // Nettoyer le numéro
  num = num.replace(/[^0-9]/g, '');
  
  // Valider le numéro
  const phone = pn('+' + num);
  if (!phone.isValid()) {
    return res.status(400).json({ 
      success: false, 
      error: 'Numéro invalide. Utilise le format international (ex: 243XXXXXXXXX)' 
    });
  }

  const internationalNum = phone.getNumber('e164').replace('+', '');
  
  try {
    console.log(`🔄 Demande de code pour ${internationalNum}`);
    
    // Importer Baileys
    const makeWASocket = (await import('@whiskeysockets/baileys')).default;
    const { useMultiFileAuthState } = await import('@whiskeysockets/baileys');
    
    const tempDir = `./temp_pair_${internationalNum}`;
    const { state } = await useMultiFileAuthState(tempDir);
    
    const sock = makeWASocket({
      auth: state,
      printQRInTerminal: false,
      browser: ['OKITAKOY AI', 'Chrome', '2.0.0'],
      syncFullHistory: false,
      fireInitQueries: false
    });

    // Demander le code après un petit délai
    setTimeout(async () => {
      try {
        console.log(`📱 Génération du code pour ${internationalNum}...`);
        const code = await sock.requestPairingCode(internationalNum);
        const formattedCode = code.match(/.{1,4}/g)?.join('-') || code;
        
        console.log(`✅ Code généré: ${formattedCode} pour ${internationalNum}`);
        
        res.json({ 
          success: true, 
          code: formattedCode,
          message: 'Entre ce code dans WhatsApp pour connecter OKITAKOY AI'
        });

        // Attendre la connexion
        sock.ev.on('connection.update', async (update) => {
          const { connection } = update;
          
          if (connection === 'open') {
            console.log(`✅ ${internationalNum} connecté avec succès`);
            
            // Sauvegarder la session dans la base de données
            const sessionData = {
              creds: sock.authState.creds,
              keys: sock.authState.keys
            };
            
            // Importer la fonction de sauvegarde
            const { saveSession } = await import('./database.js');
            await saveSession(internationalNum, sessionData);
            
            // Initialiser le client permanent
            await getWhatsAppClient(internationalNum);
            
            // Nettoyer les fichiers temporaires
            if (fs.existsSync(tempDir)) {
              fs.rmSync(tempDir, { recursive: true, force: true });
            }
            
            console.log(`🎉 ${internationalNum} est maintenant prêt 24/7`);
          }
        });

      } catch (error) {
        console.error('❌ Erreur génération code:', error);
        if (!res.headersSent) {
          res.status(500).json({ 
            success: false, 
            error: 'Erreur lors de la génération du code' 
          });
        }
        // Nettoyer
        if (fs.existsSync(tempDir)) {
          fs.rmSync(tempDir, { recursive: true, force: true });
        }
      }
    }, 3000);

  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Erreur serveur' 
    });
  }
});

// API pour lister les sessions actives
app.get('/sessions', (req, res) => {
  const active = getActiveClients();
  res.json({
    success: true,
    activeSessions: active.length,
    sessions: active
  });
});

// API pour déconnecter une session
app.post('/disconnect', async (req, res) => {
  const { phoneNumber } = req.body;
  
  if (!phoneNumber) {
    return res.status(400).json({ success: false, error: 'Numéro requis' });
  }
  
  try {
    const { removeWhatsAppClient } = await import('./whatsapp/client.js');
    removeWhatsAppClient(phoneNumber);
    
    // Marquer comme inactif dans la DB
    const pool = (await import('./database.js')).default;
    await pool.query(
      'UPDATE sessions SET is_active = false WHERE phone_number = $1',
      [phoneNumber]
    );
    
    res.json({ success: true, message: 'Déconnecté' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Gestion des erreurs 404
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, '../public/index.html'));
});

// Démarrage du serveur
app.listen(PORT, '0.0.0.0', () => {
  console.log(`
  ╔══════════════════════════════════════╗
  ║     OKITAKOY AI - Version 2.0        ║
  ║     Assistant WhatsApp Intelligent    ║
  ╚══════════════════════════════════════╝
  
  🎉 Serveur démarré sur http://localhost:${PORT}
  🤖 3 IA en rotation automatique:
     • Shizo 🤖 → Delirius 🎭 → Worker ⚡
  💾 Base de données PostgreSQL connectée
  📱 WhatsApp 24/7 - Même sans forfait
  🔄 Auto-reconnexion activée
  
  Créé pour BANDAKO PROGRAMMER
  `);
});

// Gestion de l'arrêt propre
process.on('SIGTERM', async () => {
  console.log('📴 SIGTERM reçu, arrêt propre...');
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('📴 SIGINT reçu, arrêt propre...');
  process.exit(0);
});

export default app;