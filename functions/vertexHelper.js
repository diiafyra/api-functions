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
 * Sinh keyword và searchQueries từ mood + VAD để gọi Spotify Search API.
 * @param {string} moodText - Mô tả tâm trạng của người dùng
 * @param {{valence: number, arousal: number, dominance: number}|null} vad - Tham số VAD (tuỳ chọn)
 * @returns {Promise<{success: boolean, data?:object, error?:string, rawText?:string}>}
 */
async function getSearchKeywordsFromMood(moodText, vad = null) {
  let prompt = `Dựa trên mô tả cảm xúc sau:\n"${moodText}"`;

  if (vad) {
    prompt += `\n\nChỉ số VAD:\n- Valence: ${vad.valence}\n- Arousal: ${vad.arousal}\n- Dominance: ${vad.dominance}`;
  }

  prompt += `
  
Trả về kết quả dưới dạng JSON THUẦN như sau, không được viết gì khác ngoài JSON:
{
  "summary": "Tóm tắt ngắn gọn tâm trạng",
  "genres": ["Tên thể loại nhạc gợi ý"],
  "keywords": ["Các từ khoá âm nhạc"],
  "searchQueries": ["Cụm từ nên dùng để tìm nhạc trên Spotify"]
}

Chỉ in ra đúng JSON, không có giải thích, không thêm chữ, không có markdown hay mô tả gì khác. Hãy chắc chắn là JSON hợp lệ và có thể phân tích cú pháp.`;

  try {
    const response = await model.generateContent(prompt);
    const result = response.response.candidates[0].content.parts[0].text.trim();

    const jsonStart = result.indexOf("{");
    const jsonEnd = result.lastIndexOf("}") + 1;
    const jsonString = result.slice(jsonStart, jsonEnd);

    const parsed = JSON.parse(jsonString);
    return { success: true, data: parsed };
  } catch (error) {
    console.error("Lỗi parse JSON:", error);
    return { success: false, error: error.message };
  }
}

module.exports = { getSearchKeywordsFromMood };
