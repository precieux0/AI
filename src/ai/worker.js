import axios from 'axios';

export const askWorker = async (message) => {
  try {
    console.log('🌐 Appel à Worker AI...');
    const response = await axios.post('https://llm-chat-app-template.deltaprecieux851.workers.dev/api/chat', 
      { message: message },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 10000
      }
    );
    
    if (response.data) {
      return {
        success: true,
        response: response.data.response || JSON.stringify(response.data)
      };
    }
    return {
      success: false,
      response: null
    };
  } catch (error) {
    console.error('❌ Worker AI Error:', error.message);
    return {
      success: false,
      response: null
    };
  }
};