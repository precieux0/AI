import axios from 'axios';

export const askShizo = async (message) => {
  try {
    console.log('🌐 Appel à Shizo AI...');
    const response = await axios.get(`https://api.shizo.top/ai/gpt?apikey=shizo&query=${encodeURIComponent(message)}`, {
      timeout: 10000
    });
    
    if (response.data && response.data.msg) {
      return {
        success: true,
        response: response.data.msg
      };
    }
    return {
      success: false,
      response: null
    };
  } catch (error) {
    console.error('❌ Shizo AI Error:', error.message);
    return {
      success: false,
      response: null
    };
  }
};