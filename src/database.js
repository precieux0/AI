import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Initialisation de la base de données
export const initDatabase = async () => {
  try {
    await pool.query(`
      -- Table des sessions WhatsApp
      CREATE TABLE IF NOT EXISTS sessions (
        id SERIAL PRIMARY KEY,
        phone_number VARCHAR(20) UNIQUE NOT NULL,
        session_data TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_active BOOLEAN DEFAULT true
      );

      -- Table des messages
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        phone_number VARCHAR(20) NOT NULL,
        sender VARCHAR(50) NOT NULL,
        message TEXT,
        response TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        ai_used VARCHAR(50)
      );

      -- Table des paramètres utilisateur
      CREATE TABLE IF NOT EXISTS settings (
        id SERIAL PRIMARY KEY,
        phone_number VARCHAR(20) UNIQUE NOT NULL,
        auto_reply BOOLEAN DEFAULT true,
        conversation_mode VARCHAR(20) DEFAULT 'normal',
        language VARCHAR(10) DEFAULT 'fr',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Index pour améliorer les performances
      CREATE INDEX IF NOT EXISTS idx_messages_phone ON messages(phone_number);
      CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender);
      CREATE INDEX IF NOT EXISTS idx_sessions_phone ON sessions(phone_number);
    `);
    
    console.log('✅ Base de données initialisée avec succès');
  } catch (error) {
    console.error('❌ Erreur d\'initialisation de la base de données:', error);
  }
};

// Sauvegarder une session
export const saveSession = async (phoneNumber, sessionData) => {
  try {
    const result = await pool.query(
      `INSERT INTO sessions (phone_number, session_data, last_active) 
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (phone_number) 
       DO UPDATE SET session_data = EXCLUDED.session_data, last_active = CURRENT_TIMESTAMP
       RETURNING *`,
      [phoneNumber, JSON.stringify(sessionData)]
    );
    console.log(`✅ Session sauvegardée pour ${phoneNumber}`);
    return result.rows[0];
  } catch (error) {
    console.error('❌ Erreur sauvegarde session:', error);
    throw error;
  }
};

// Récupérer une session
export const getSession = async (phoneNumber) => {
  try {
    const result = await pool.query(
      'SELECT * FROM sessions WHERE phone_number = $1 AND is_active = true',
      [phoneNumber]
    );
    return result.rows[0] ? JSON.parse(result.rows[0].session_data) : null;
  } catch (error) {
    console.error('❌ Erreur récupération session:', error);
    return null;
  }
};

// Sauvegarder un message
export const saveMessage = async (phoneNumber, sender, message, response, aiUsed) => {
  try {
    await pool.query(
      `INSERT INTO messages (phone_number, sender, message, response, ai_used) 
       VALUES ($1, $2, $3, $4, $5)`,
      [phoneNumber, sender, message, response, aiUsed]
    );
  } catch (error) {
    console.error('❌ Erreur sauvegarde message:', error);
  }
};

// Mettre à jour la dernière activité
export const updateLastActive = async (phoneNumber) => {
  try {
    await pool.query(
      'UPDATE sessions SET last_active = CURRENT_TIMESTAMP WHERE phone_number = $1',
      [phoneNumber]
    );
  } catch (error) {
    console.error('❌ Erreur mise à jour activité:', error);
  }
};

// Obtenir les statistiques
export const getStats = async (phoneNumber, senderJid) => {
  try {
    const result = await pool.query(
      `SELECT 
        COUNT(*) as total_messages,
        COUNT(DISTINCT ai_used) as ai_count,
        MAX(created_at) as last_active,
        SUM(
          (LENGTH(message) - LENGTH(REPLACE(message, '🎉', ''))) +
          (LENGTH(message) - LENGTH(REPLACE(message, '😂', ''))) +
          (LENGTH(message) - LENGTH(REPLACE(message, '😅', '')))
        ) as emoji_count
       FROM messages 
       WHERE phone_number = $1 AND sender = $2`,
      [phoneNumber, senderJid]
    );
    
    return {
      totalMessages: result.rows[0].total_messages || 0,
      aiCount: result.rows[0].ai_count || 0,
      lastActive: result.rows[0].last_active,
      emojiCount: result.rows[0].emoji_count || 0
    };
  } catch (error) {
    console.error('❌ Erreur récupération stats:', error);
    return {
      totalMessages: 0,
      aiCount: 0,
      lastActive: null,
      emojiCount: 0
    };
  }
};

// Mettre à jour le mode de conversation
export const updateConversationMode = async (phoneNumber, mode) => {
  try {
    const exists = await pool.query(
      'SELECT * FROM settings WHERE phone_number = $1',
      [phoneNumber]
    );
    
    if (exists.rows.length > 0) {
      await pool.query(
        'UPDATE settings SET conversation_mode = $1 WHERE phone_number = $2',
        [mode, phoneNumber]
      );
    } else {
      await pool.query(
        'INSERT INTO settings (phone_number, conversation_mode) VALUES ($1, $2)',
        [phoneNumber, mode]
      );
    }
    console.log(`✅ Mode conversation mis à jour: ${mode} pour ${phoneNumber}`);
  } catch (error) {
    console.error('❌ Erreur mise à jour mode:', error);
  }
};

// Obtenir le mode de conversation
export const getConversationMode = async (phoneNumber) => {
  try {
    const result = await pool.query(
      'SELECT conversation_mode FROM settings WHERE phone_number = $1',
      [phoneNumber]
    );
    return result.rows[0]?.conversation_mode || 'normal';
  } catch (error) {
    console.error('❌ Erreur récupération mode:', error);
    return 'normal';
  }
};

export default pool;