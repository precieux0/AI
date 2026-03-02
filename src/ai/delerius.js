import axios from 'axios';

export const askDelirius = async (message) => {
  try {
    console.log('🌐 Appel à Delirius AI...');
    const response = await axios.get(`https://api.delirius.store/ia/gptprompt?text=${encodeURIComponent(message)}`, {
      timeout: 10000
    });
    
    if (response.data && response.data.data) {
      return {
        success: true,
        response: response.data.data
      };
    }
    return {
      success: false,
      response: null
    };
  } catch (error) {
    console.error('❌ Delirius AI Error:', error.message);
    return {
      success: false,
      response: null
    };
  }
};