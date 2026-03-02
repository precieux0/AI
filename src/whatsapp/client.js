import makeWASocket, { 
  useMultiFileAuthState, 
  makeCacheableSignalKeyStore,
  Browsers,
  fetchLatestBaileysVersion,
  jidNormalizedUser
} from '@whiskeysockets/baileys';
import pino from 'pino';
import { getSession, saveSession, updateLastActive } from '../database.js';
import { handleIncomingMessage } from './messageHandler.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

class WhatsAppClient {
  constructor(phoneNumber) {
    this.phoneNumber = phoneNumber;
    this.sock = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.tempDir = `./temp_sessions/${phoneNumber}`;
  }

  async initialize() {
    try {
      console.log(`🔄 Initialisation du client WhatsApp pour ${this.phoneNumber}...`);
      
      // Créer le dossier temporaire si nécessaire
      if (!fs.existsSync('./temp_sessions')) {
        fs.mkdirSync('./temp_sessions', { recursive: true });
      }

      // Essayer de récupérer la session depuis la base de données
      const savedSession = await getSession(this.phoneNumber);
      
      let auth;
      if (savedSession) {
        console.log(`📱 Session trouvée en base de données pour ${this.phoneNumber}`);
        auth = savedSession;
      } else {
        console.log(`📱 Nouvelle session pour ${this.phoneNumber}`);
        auth = { creds: {}, keys: {} };
      }

      const { version } = await fetchLatestBaileysVersion();
      
      this.sock = makeWASocket({
        version,
        auth: {
          creds: auth.creds || {},
          keys: makeCacheableSignalKeyStore(auth.keys || {}, pino({ level: 'silent' }))
        },
        logger: pino({ level: 'silent' }),
        browser: Browsers.appropriate('Chrome'),
        markOnlineOnConnect: true,
        generateHighQualityLinkPreview: false,
        defaultQueryTimeoutMs: 60000,
        keepAliveIntervalMs: 30000,
        syncFullHistory: false,
        fireInitQueries: false
      });

      this.setupEventListeners();
      console.log(`✅ Client initialisé pour ${this.phoneNumber}`);
      return this.sock;
      
    } catch (error) {
      console.error(`❌ Erreur initialisation client ${this.phoneNumber}:`, error);
      throw error;
    }
  }

  setupEventListeners() {
    this.sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        console.log(`📱 QR Code reçu pour ${this.phoneNumber} (ignoré car on utilise le code pairing)`);
      }

      if (connection === 'open') {
        console.log(`✅ WhatsApp connecté pour ${this.phoneNumber}`);
        this.isConnected = true;
        this.reconnectAttempts = 0;
        
        // Sauvegarder la session dans la base de données
        const sessionData = {
          creds: this.sock.authState.creds,
          keys: this.sock.authState.keys
        };
        await saveSession(this.phoneNumber, sessionData);
        await updateLastActive(this.phoneNumber);
        
        console.log(`🎉 ${this.phoneNumber} est maintenant en ligne 24/7`);
      }

      if (connection === 'close') {
        this.isConnected = false;
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        
        console.log(`❌ Connexion fermée pour ${this.phoneNumber}. Code: ${statusCode || 'inconnu'}`);
        
        // 401 = déconnecté (logout)
        if (statusCode === 401) {
          console.log(`🔐 Session expirée pour ${this.phoneNumber}. Nouveau code nécessaire.`);
          await this.cleanup();
        } 
        // Tentative de reconnexion pour les autres erreurs
        else if (this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          const delay = 5000 * Math.min(this.reconnectAttempts, 5);
          console.log(`🔄 Reconnexion dans ${delay/1000}s... (tentative ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
          setTimeout(() => this.reconnect(), delay);
        } else {
          console.log(`⚠️ Maximum de tentatives atteint pour ${this.phoneNumber}`);
        }
      }
    });

    this.sock.ev.on('messages.upsert', async ({ messages }) => {
      for (const msg of messages) {
        // Ignorer nos propres messages
        if (!msg.key.fromMe && msg.message) {
          await handleIncomingMessage(this.sock, msg, this.phoneNumber);
        }
      }
    });

    this.sock.ev.on('creds.update', async () => {
      // Sauvegarder automatiquement les crédentials mis à jour
      const sessionData = {
        creds: this.sock.authState.creds,
        keys: this.sock.authState.keys
      };
      await saveSession(this.phoneNumber, sessionData);
      console.log(`💾 Session sauvegardée pour ${this.phoneNumber}`);
    });
  }

  async reconnect() {
    try {
      console.log(`🔄 Reconnexion de ${this.phoneNumber}...`);
      await this.initialize();
    } catch (error) {
      console.error(`❌ Échec reconnexion ${this.phoneNumber}:`, error);
    }
  }

  async cleanup() {
    try {
      if (this.sock) {
        this.sock.end();
      }
      this.isConnected = false;
      
      // Nettoyer le dossier temporaire
      if (fs.existsSync(this.tempDir)) {
        fs.rmSync(this.tempDir, { recursive: true, force: true });
      }
      
      console.log(`🧹 Nettoyage effectué pour ${this.phoneNumber}`);
    } catch (error) {
      console.error(`❌ Erreur cleanup ${this.phoneNumber}:`, error);
    }
  }

  isActive() {
    return this.isConnected;
  }
}

// Stockage des clients actifs
const activeClients = new Map();

// Obtenir ou créer un client WhatsApp
export const getWhatsAppClient = async (phoneNumber) => {
  if (!activeClients.has(phoneNumber)) {
    console.log(`🆕 Création nouveau client pour ${phoneNumber}`);
    const client = new WhatsAppClient(phoneNumber);
    activeClients.set(phoneNumber, client);
    await client.initialize();
  }
  return activeClients.get(phoneNumber);
};

// Supprimer un client
export const removeWhatsAppClient = (phoneNumber) => {
  if (activeClients.has(phoneNumber)) {
    console.log(`🗑️ Suppression client ${phoneNumber}`);
    activeClients.get(phoneNumber).cleanup();
    activeClients.delete(phoneNumber);
  }
};

// Obtenir tous les clients actifs
export const getActiveClients = () => {
  const active = [];
  for (const [phone, client] of activeClients.entries()) {
    if (client.isActive()) {
      active.push(phone);
    }
  }
  return active;
};