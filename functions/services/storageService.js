const { bucket } = require('../firebase');
const { v4: uuidv4 } = require("uuid");
const path = require("path");

/**
 * Upload một file ảnh buffer lên Firebase Storage và trả về public URL
 * @param {Buffer} fileBuffer - Nội dung ảnh
 * @param {string} originalName - Tên file gốc (để lấy đuôi file)
 * @param {string} uid - ID người dùng (để tổ chức thư mục)
 * @returns {string} publicDownloadUrl
 */
async function uploadImageToStorage(fileBuffer, originalName, uid) {
  console.log("🟡 [uploadImageToStorage] Start");
  console.log("📥 originalName:", originalName);
  console.log("👤 uid:", uid);
  console.log("📦 fileBuffer size:", fileBuffer?.length);

  try {
    const fileExt = path.extname(originalName);
    const fileName = `recommendation_logs/${uid}/${Date.now()}_${uuidv4()}${fileExt}`;
    const file = bucket.file(fileName);

    const token = uuidv4(); // dùng cho URL public
    await file.save(fileBuffer, {
      metadata: {
        contentType: `image/${fileExt.replace(".", "")}`,
        metadata: {
          firebaseStorageDownloadTokens: token,
        },
      },
      public: true,
      resumable: false,
    });

    const downloadURL = `https://storage.googleapis.com/${bucket.name}/${file.name}`;
    console.log("✅ File uploaded:", downloadURL);
    return downloadURL;
  } catch (err) {
    console.error("❌ [uploadImageToStorage] Failed:", err);
    throw err;
  }
}

module.exports = { uploadImageToStorage };
