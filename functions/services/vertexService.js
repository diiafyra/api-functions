const dotenv = require("dotenv");
dotenv.config();

const { VertexAI } = require("@google-cloud/vertexai");

const vertexAI = new VertexAI({
  project: process.env.PROJECT_ID,
  location: process.env.REGION,
});

const model = vertexAI.getGenerativeModel({
  model: process.env.MODEL_ID || "gemini-pro",
  generationConfig: {
    temperature: 0.3,
    maxOutputTokens: 256,
    topP: 1,
    topK: 40,
  },
});

/**
 * Gửi prompt tới Vertex AI để sinh từ khóa
 */
async function getSearchKeywordsFromMood(moodText, circumplex = null, musicProfile = null) {
  let prompt = `Dựa trên mô tả cảm xúc sau:\n"${moodText}"`;

  if (circumplex) {
    prompt += `\n\nChỉ số cảm xúc theo mô hình Circumplex:\n- Valence: ${circumplex.valence}\n- Arousal: ${circumplex.arousal}`;
  }

  if (musicProfile) {
    prompt += `\n\nThông tin sở thích âm nhạc của người dùng:\n${JSON.stringify(musicProfile)}`;
  }

  prompt += ` Tôi cần tìm kiếm playlist phù hợp để nghe trên Spotify. Tuy nhiên tôi lại không có nhiều hiểu biết về nền tảng này. Hãy sử dụng công cụ tìm kiếm thông tin của bạn, để hiểu biết thật kỹ về thuật toán xử lý của nền tảng này và phản hồi của người dùng như tôi với nó. Sau đó hãy giả sử bạn là spotify, cho tôi biết keyword nào phù hợp với tôi nhất để search hiệu quả, tôi chỉ xem vài playlist đầu nên hãy đảm bảo từ khóa có thể trả về playlist đúng ý tôi hiện tại nhất trên nền tảng Spotify.
  
Trả về JSON hợp lệ, không có giải thích, không thêm chữ, không có markdown hay mô tả gì khác. Hãy chắc chắn là JSON hợp lệ và có thể phân tích cú pháp:
{
  "keywords": ["từ khóa 1", "từ khóa 2", "từ khóa 3"]
}`;

  try {
    const response = await model.generateContent(prompt);
    const text = response.response.candidates[0].content.parts[0].text.trim();
    const jsonStart = text.indexOf("{");
    const jsonEnd = text.lastIndexOf("}") + 1;
    const parsed = JSON.parse(text.slice(jsonStart, jsonEnd));
    return { success: true, data: parsed };
  } catch (error) {
    console.error("Vertex AI Error:", error.message);
    return { success: false, error: error.message };
  }
}

module.exports = { getSearchKeywordsFromMood };
