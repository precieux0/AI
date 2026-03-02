import { askShizo } from './shizo.js';
import { askDelirius } from './delerius.js';
import { askWorker } from './worker.js';

// Configuration des IA en rotation automatique
const AIs = [
  { 
    name: 'Shizo', 
    emoji: '🤖', 
    func: askShizo,
    description: 'IA générale polyvalente'
  },
  { 
    name: 'Delirius', 
    emoji: '🎭', 
    func: askDelirius,
    description: 'IA créative et fun'
  },
  { 
    name: 'Worker', 
    emoji: '⚡', 
    func: askWorker,
    description: 'IA professionnelle'
  }
];

let currentIndex = 0;
const stats = {
  shizo: { success: 0, fail: 0 },
  delirius: { success: 0, fail: 0 },
  worker: { success: 0, fail: 0 }
};

// Rotation automatique (round-robin)
export const getNextAI = () => {
  const ai = AIs[currentIndex];
  currentIndex = (currentIndex + 1) % AIs.length;
  return ai;
};

// Obtenir l'IA actuelle (sans rotation)
export const getCurrentAI = () => {
  return AIs[currentIndex];
};

// Fonction principale avec fallback automatique
export const askAI = async (message, mode = 'normal') => {
  // Adapter le message selon le mode
  let prompt = message;
  if (mode === 'fun') {
    prompt = `(réponds de façon drôle et humoristique) ${message}`;
  } else if (mode === 'serious') {
    prompt = `(réponds de façon professionnelle et sérieuse) ${message}`;
  } else if (mode === 'emotional') {
    prompt = `(réponds avec beaucoup d'émotions et d'empathie) ${message}`;
  }

  // Essayer chaque IA jusqu'à 3 tentatives
  const maxAttempts = AIs.length * 2;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const ai = getNextAI();
    
    try {
      console.log(`🔄 Tentative ${attempt + 1} avec ${ai.name}...`);
      const result = await ai.func(prompt);
      
      if (result.success && result.response) {
        console.log(`✅ ${ai.name} a répondu avec succès`);
        
        // Mettre à jour les stats
        const aiKey = ai.name.toLowerCase();
        if (stats[aiKey]) stats[aiKey].success++;
        
        return {
          success: true,
          response: result.response,
          ai: ai.name,
          emoji: ai.emoji
        };
      }
    } catch (error) {
      console.log(`❌ ${ai.name} a échoué, passage à la suivante...`);
      const aiKey = ai.name.toLowerCase();
      if (stats[aiKey]) stats[aiKey].fail++;
    }
    
    // Petit délai entre les tentatives
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  // Fallback si toutes les IA échouent
  console.log('⚠️ Toutes les IA ont échoué, utilisation du fallback');
  return {
    success: false,
    response: "🫩 Désolé, je n'arrive pas à répondre pour le moment. Réessaie dans quelques instants ! 🎉",
    ai: 'Fallback',
    emoji: '😅'
  };
};

// Obtenir les statistiques des IA
export const getAIStats = () => {
  return stats;
};