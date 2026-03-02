import { askAI, getCurrentAI } from '../ai/index.js';
import { saveMessage, getStats, updateConversationMode, getConversationMode } from '../database.js';

// Émojis pour rendre la réponse plus naturelle
const emojis = ['🎉', '🫩', '🤣', '😅', '😔', '🙄', '🤓', '🤖', '😀', '😂', '🥹', '😏', '🙂‍↔️', '☺️', '🫨', '😇', '🤑', '🤒', '👾', '💫', '🙊', '💯', '🧡', '💛', '💚', '🩵', '💙', '💜', '🤎', '🖤', '🩶', '🤍', '🩷', '💓', '🫂', '👣'];

const getRandomEmoji = () => emojis[Math.floor(Math.random() * emojis.length)];

// MENU PRINCIPAL - Carousel sans images
const sendMainMenu = async (sock, jid) => {
  const sections = [
    {
      title: "🎯 MENU OKITAKOY",
      rows: [
        { title: "💬 Mode conversation", description: "Normal • Drôle • Sérieux • Émotif", id: "menu_mode" },
        { title: "📊 Mes statistiques", description: "Voir ton activité", id: "menu_stats" },
        { title: "🎮 Divertissement", description: "Blagues • Devinettes • Histoires", id: "menu_fun" },
        { title: "❓ Aide", description: "Voir toutes les commandes", id: "menu_help" }
      ]
    },
    {
      title: "⚡ RACCOURCIS",
      rows: [
        { title: "😂 Blague", description: "Pour rire un bon coup", id: "short_joke" },
        { title: "🎬 Devinette", description: "Pour réfléchir", id: "short_riddle" },
        { title: "📖 Citation", description: "Inspiration du jour", id: "short_quote" },
        { title: "💭 Poème", description: "Un peu de poésie", id: "short_poem" }
      ]
    }
  ];

  await sock.sendMessage(jid, {
    text: "🎯 *OKITAKOY AI - Menu Interactif* 🎯\n\nChoisis une option ci-dessous :",
    footer: "🤖 Les 3 IA tournent automatiquement",
    interactiveMessage: {
      body: { text: "Que veux-tu faire ?" },
      nativeFlowMessage: {
        buttons: [
          {
            name: "single_select",
            buttonParamsJson: JSON.stringify({
              title: "📋 Choisis une option",
              sections: sections
            })
          }
        ]
      }
    }
  });
};

// MENU MODES DE CONVERSATION
const sendModesMenu = async (sock, jid) => {
  const sections = [
    {
      title: "💬 MODES DE CONVERSATION",
      rows: [
        { title: "😊 Normal", description: "Mode équilibré par défaut", id: "mode_normal" },
        { title: "😂 Drôle", description: "Réponses humoristiques", id: "mode_fun" },
        { title: "🧐 Sérieux", description: "Style professionnel", id: "mode_serious" },
        { title: "🥹 Émotif", description: "Plein d'émotions", id: "mode_emotional" }
      ]
    }
  ];

  await sock.sendMessage(jid, {
    text: "💬 *Choisis ton mode de conversation* 💬\n\nComment veux-tu que je te parle ?",
    interactiveMessage: {
      body: { text: "Sélectionne un mode" },
      nativeFlowMessage: {
        buttons: [
          {
            name: "single_select",
            buttonParamsJson: JSON.stringify({
              title: "Mode de conversation",
              sections: sections
            })
          }
        ]
      }
    }
  });
};

// MENU DIVERTISSEMENT
const sendFunMenu = async (sock, jid) => {
  const sections = [
    {
      title: "🎮 DIVERTISSEMENT",
      rows: [
        { title: "😂 Blague", description: "Rire aux éclats", id: "fun_joke" },
        { title: "🎬 Devinette", description: "Trouve la réponse", id: "fun_riddle" },
        { title: "📖 Histoire courte", description: "Pour se détendre", id: "fun_story" },
        { title: "💭 Citation", description: "Parole inspirante", id: "fun_quote" },
        { title: "🎵 Poème", description: "Un peu de poésie", id: "fun_poem" }
      ]
    }
  ];

  await sock.sendMessage(jid, {
    text: "🎮 *DIVERTISSEMENT* 🎮\n\nChoisis ce qui te fait plaisir :",
    interactiveMessage: {
      body: { text: "Que veux-tu ?" },
      nativeFlowMessage: {
        buttons: [
          {
            name: "single_select",
            buttonParamsJson: JSON.stringify({
              title: "Activités",
              sections: sections
            })
          }
        ]
      }
    }
  });
};

// AIDE
const sendHelp = async (sock, jid) => {
  const currentAI = getCurrentAI();
  
  const helpText = `🎯 *OKITAKOY AI - AIDE* 🎯

📋 *Menus interactifs :*
• !menu - Menu principal
• !mode - Changer le mode
• !fun - Divertissement
• !stats - Mes statistiques

⚡ *Raccourcis :*
• !blague - Blague aléatoire
• !devinette - Devinette
• !citation - Citation
• !poeme - Poème

🤖 *IA en rotation automatique :*
• 🤖 Shizo → 🎭 Delirius → ⚡ Worker
• Les 3 IA se relaient automatiquement
• IA actuelle: ${currentAI.emoji} ${currentAI.name}

💬 *Modes disponibles :*
• 😊 Normal - Équilibré
• 😂 Drôle - Humoristique
• 🧐 Sérieux - Professionnel
• 🥹 Émotif - Émotionnel

🎉 *Amuse-toi bien !* ${getRandomEmoji()}`;

  await sock.sendMessage(jid, { text: helpText });
};

// STATISTIQUES
const sendStats = async (sock, jid, phoneNumber) => {
  try {
    const stats = await getStats(phoneNumber, jid.split('@')[0]);
    const currentAI = getCurrentAI();
    const mode = await getConversationMode(phoneNumber);
    
    const modeEmojis = {
      normal: '😊',
      fun: '😂',
      serious: '🧐',
      emotional: '🥹'
    };
    
    const statsText = `📊 *TES STATISTIQUES* 📊

💬 Messages échangés: ${stats.totalMessages}
🤖 IA actuelle: ${currentAI.emoji} ${currentAI.name}
💬 Mode actuel: ${modeEmojis[mode] || '😊'} ${mode}
🎯 Prochaine IA: En rotation automatique
📅 Dernier message: ${stats.lastActive ? new Date(stats.lastActive).toLocaleDateString('fr-FR') : "Aujourd'hui"}
🎉 Émojis utilisés: ${stats.emojiCount}

Continue comme ça ! ${getRandomEmoji()}`;

    await sock.sendMessage(jid, { text: statsText });
  } catch (error) {
    await sock.sendMessage(jid, { 
      text: `📊 Pas encore assez de données ! Envoie des messages d'abord ${getRandomEmoji()}` 
    });
  }
};

// Gestionnaire principal des messages
export const handleIncomingMessage = async (sock, msg, phoneNumber) => {
  try {
    const sender = msg.key.remoteJid;
    const messageText = msg.message.conversation || 
                       msg.message.extendedTextMessage?.text || 
                       '';

    console.log(`📨 Message de ${sender}: ${messageText}`);

    // Indicateur de frappe
    await sock.sendPresenceUpdate('composing', sender);

    // Gestion des réponses aux menus interactifs
    if (msg.message.buttonsResponseMessage) {
      const selectedId = msg.message.buttonsResponseMessage.selectedButtonId;
      console.log(`🔄 Réponse bouton: ${selectedId}`);
      return await handleMenuResponse(sock, sender, selectedId, phoneNumber);
    }

    if (msg.message.listResponseMessage) {
      const selectedId = msg.message.listResponseMessage.singleSelectReply.selectedRowId;
      console.log(`🔄 Réponse liste: ${selectedId}`);
      return await handleMenuResponse(sock, sender, selectedId, phoneNumber);
    }

    // Commandes textuelles
    const lowerMsg = messageText.toLowerCase().trim();

    // Menu principal
    if (lowerMsg === '!menu' || lowerMsg === 'menu' || lowerMsg === '📋') {
      await sendMainMenu(sock, sender);
      return;
    }

    // Modes
    if (lowerMsg === '!mode' || lowerMsg === 'mode' || lowerMsg === '💬') {
      await sendModesMenu(sock, sender);
      return;
    }

    // Divertissement
    if (lowerMsg === '!fun' || lowerMsg === 'fun' || lowerMsg === '🎮' || lowerMsg === '!divertissement') {
      await sendFunMenu(sock, sender);
      return;
    }

    // Aide
    if (lowerMsg === '!aide' || lowerMsg === '!help' || lowerMsg === 'aide' || lowerMsg === 'help' || lowerMsg === '❓') {
      await sendHelp(sock, sender);
      return;
    }

    // Statistiques
    if (lowerMsg === '!stats' || lowerMsg === 'stats' || lowerMsg === 'statistiques' || lowerMsg === '📊') {
      await sendStats(sock, sender, phoneNumber);
      return;
    }

    // Raccourcis directs
    if (lowerMsg === '!blague' || lowerMsg === 'blague' || lowerMsg === '😂') {
      await handleMenuResponse(sock, sender, 'fun_joke', phoneNumber);
      return;
    }

    if (lowerMsg === '!devinette' || lowerMsg === 'devinette' || lowerMsg === '🎬') {
      await handleMenuResponse(sock, sender, 'fun_riddle', phoneNumber);
      return;
    }

    if (lowerMsg === '!citation' || lowerMsg === 'citation' || lowerMsg === '💭') {
      await handleMenuResponse(sock, sender, 'fun_quote', phoneNumber);
      return;
    }

    if (lowerMsg === '!poeme' || lowerMsg === 'poème' || lowerMsg === 'poem' || lowerMsg === '🎵') {
      await handleMenuResponse(sock, sender, 'fun_poem', phoneNumber);
      return;
    }

    // Récupérer le mode de conversation actuel
    const mode = await getConversationMode(phoneNumber);

    // Pour tous les autres messages, l'IA répond avec le mode approprié
    const aiResponse = await askAI(messageText, mode);
    
    // Ajouter un émoji aléatoire si la réponse n'en a pas
    let finalResponse = aiResponse.response;
    if (!finalResponse.match(/[🎉🫩🤣😅😔🙄🤓🤖😀😂🥹😏🙂‍↔️☺️🫨😇🤑🤒👾💫🙊💯🧡💛💚🩵💙💜🤎🖤🩶🤍🩷💓🫂👣]/)) {
      finalResponse += ` ${getRandomEmoji()}`;
    }

    // Ajouter une petite indication de l'IA qui a répondu
    finalResponse += `\n\n_${aiResponse.emoji} ${aiResponse.ai}_`;

    // Envoyer la réponse
    await sock.sendMessage(sender, { text: finalResponse });

    // Sauvegarder dans la base de données
    await saveMessage(phoneNumber, sender, messageText, finalResponse, aiResponse.ai);
    console.log(`✅ Réponse envoyée via ${aiResponse.ai}`);

  } catch (error) {
    console.error('❌ Erreur gestion message:', error);
    try {
      await sock.sendMessage(msg.key.remoteJid, {
        text: `🫩 Oups ! Une erreur technique. Utilise *!menu* pour voir les options. ${getRandomEmoji()}`
      });
    } catch (e) {
      console.error('❌ Impossible d\'envoyer le message d\'erreur:', e);
    }
  }
};

// Gestionnaire des réponses aux menus
const handleMenuResponse = async (sock, jid, selectedId, phoneNumber) => {
  console.log(`🎯 Exécution de: ${selectedId}`);

  try {
    switch(selectedId) {
      // Menus
      case 'menu_mode':
        await sendModesMenu(sock, jid);
        break;
        
      case 'menu_stats':
        await sendStats(sock, jid, phoneNumber);
        break;
        
      case 'menu_fun':
        await sendFunMenu(sock, jid);
        break;
        
      case 'menu_help':
        await sendHelp(sock, jid);
        break;
        
      // Modes de conversation
      case 'mode_normal':
      case 'mode_fun':
      case 'mode_serious':
      case 'mode_emotional':
        const mode = selectedId.replace('mode_', '');
        await updateConversationMode(phoneNumber, mode);
        
        const modeMessages = {
          normal: "😊 Mode *normal* activé ! Réponses équilibrées.",
          fun: "😂 Mode *drôle* activé ! Prépare-toi à rire !",
          serious: "🧐 Mode *sérieux* activé ! Style professionnel.",
          emotional: "🥹 Mode *émotif* activé ! Plein d'émotions !"
        };
        
        await sock.sendMessage(jid, { 
          text: `${modeMessages[mode] || '✅ Mode mis à jour !'} ${getRandomEmoji()}` 
        });
        break;
        
      // Blague
      case 'fun_joke':
      case 'short_joke':
        await sock.sendPresenceUpdate('composing', jid);
        const jokeAI = await askAI("raconte moi une blague drôle et courte");
        await sock.sendMessage(jid, { text: jokeAI.response });
        break;
        
      // Devinette
      case 'fun_riddle':
      case 'short_riddle':
        await sock.sendPresenceUpdate('composing', jid);
        const riddleAI = await askAI("pose moi une devinette intéressante avec la réponse à la fin");
        await sock.sendMessage(jid, { text: riddleAI.response });
        break;
        
      // Histoire
      case 'fun_story':
        await sock.sendPresenceUpdate('composing', jid);
        const storyAI = await askAI("raconte une histoire très courte et captivante");
        await sock.sendMessage(jid, { text: storyAI.response });
        break;
        
      // Citation
      case 'fun_quote':
      case 'short_quote':
        await sock.sendPresenceUpdate('composing', jid);
        const quoteAI = await askAI("donne moi une citation inspirante et motivante");
        await sock.sendMessage(jid, { text: quoteAI.response });
        break;
        
      // Poème
      case 'fun_poem':
      case 'short_poem':
        await sock.sendPresenceUpdate('composing', jid);
        const poemAI = await askAI("écris un petit poème court et touchant");
        await sock.sendMessage(jid, { text: poemAI.response });
        break;
        
      default:
        await sock.sendMessage(jid, { 
          text: `Option non reconnue. Utilise *!menu* ${getRandomEmoji()}` 
        });
    }
  } catch (error) {
    console.error('❌ Erreur handleMenuResponse:', error);
    await sock.sendMessage(jid, { 
      text: `🫩 Erreur lors de l'exécution. Réessaie ! ${getRandomEmoji()}` 
    });
  }
};