const express = require('express');
const router = express.Router();
const { recommendPlaylists } = require('../controllers/recommendController');

// Thêm raw body parser cho route này
router.use(express.raw({
  type: 'multipart/form-data',
  limit: '50mb'
}));

// Hàm parse multipart tương tự GCS Upload
function parseMultipartForm(body, boundary) {
  const bodyStr = body.toString('binary');
  const boundaryStr = '--' + boundary;
  
  const parts = bodyStr.split(boundaryStr).slice(1, -1); // Bỏ phần đầu và cuối
  const result = {
    fields: {},
    files: []
  };
  
  for (const part of parts) {
    if (part.trim() === '') continue;
    
    // Tìm header end
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd === -1) continue;
    
    const headers = part.substring(0, headerEnd);
    const data = part.substring(headerEnd + 4);
    
    // Parse Content-Disposition
    const nameMatch = headers.match(/name="([^"]+)"/);
    const filenameMatch = headers.match(/filename="([^"]+)"/);
    const contentTypeMatch = headers.match(/Content-Type:\s*([^\r\n]+)/);
    
    if (!nameMatch) continue;
    
    const fieldName = nameMatch[1];
    
    if (filenameMatch) {
      // Đây là file
      const filename = filenameMatch[1];
      const mimeType = contentTypeMatch ? contentTypeMatch[1].trim() : 'application/octet-stream';
      
      // Loại bỏ \r\n cuối
      const fileData = data.substring(0, data.length - 2);
      const fileBuffer = Buffer.from(fileData, 'binary');
      
      result.files.push({
        fieldName,
        filename,
        mimeType,
        buffer: fileBuffer,
        originalname: filename
      });
    } else {
      // Đây là field thường
      const value = data.substring(0, data.length - 2); // Loại bỏ \r\n cuối
      result.fields[fieldName] = value;
    }
  }
  
  return result;
}

router.post('/', async (req, res) => {
  console.log('RECOMMEND START');
  
  try {
    // Kiểm tra Content-Type
    const contentType = req.headers['content-type'] || '';
    if (!contentType.includes('multipart/form-data')) {
      console.error('❌ Thiếu hoặc sai Content-Type:', contentType);
      return res.status(400).json({ error: 'Yêu cầu phải là multipart/form-data' });
    }

    // Lấy boundary
    const boundary = contentType.split('boundary=')[1];
    if (!boundary || !req.body || req.body.length === 0) {
      console.error('❌ Không có boundary hoặc body rỗng');
      return res.status(400).json({ error: 'Invalid request' });
    }

    console.log(`📦 Body size: ${req.body.length}, Boundary: ${boundary.substring(0, 20)}...`);

    // Parse multipart form
    const { fields, files } = parseMultipartForm(req.body, boundary);
    
    console.log('✅ Parsed fields:', Object.keys(fields));
    console.log('✅ Parsed files:', files.map(f => ({ name: f.fieldName, filename: f.filename, size: f.buffer.length })));

    // Lấy dữ liệu từ fields
    const uid = fields.uid || '';
    const moodText = fields.moodText || '';
    let circumplex = {};
    
    if (fields.circumplex) {
      try {
        circumplex = JSON.parse(fields.circumplex);
        console.log('✅ Parsed circumplex:', circumplex);
      } catch (err) {
        console.error('❌ Lỗi phân tích circumplex:', err.message);
        circumplex = {};
      }
    }

    // Lấy file image (nếu có)
    let imageFile = null;
    const imageFileData = files.find(f => f.fieldName === 'image');
    
    if (imageFileData && imageFileData.filename && imageFileData.filename !== 'undefined') {
      imageFile = {
        buffer: imageFileData.buffer,
        originalname: imageFileData.filename,
        mimetype: imageFileData.mimeType
      };
      console.log('✅ Created imageFile:', {
        size: imageFile.buffer.length,
        name: imageFile.originalname,
        type: imageFile.mimetype
      });
    } else {
      console.log('⚠️ Không có file hợp lệ');
    }

    console.log('📋 Final data:');
    console.log('- uid:', uid);
    console.log('- moodText:', moodText);
    console.log('- circumplex:', circumplex);
    console.log('- imageFile:', !!imageFile);

    // Gọi recommendPlaylists
    const result = await recommendPlaylists({
      uid,
      moodText,
      circumplex,
      imageFile,
    });
    
    res.status(200).json(result);

  } catch (error) {
    console.error('❌ Lỗi xử lý recommend:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;