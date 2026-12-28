// ============================================================
// 🔑 DANH SÁCH API KEY GOOGLE GEMINI
// Lấy key miễn phí tại: https://aistudio.google.com/app/apikey
// Dán nhiều key vào mảng, cách nhau bằng dấu phẩy.
// Khi key đầu hết quota, hệ thống tự chuyển sang key tiếp theo.
// ============================================================
export const GEMINI_API_KEYS = [
  'AQ.Ab8RN6JVNriwsnMf9r4YbhSo8WkuArg6moTLiwtwHh0cnl_mYA',
  'AQ.Ab8RN6Ks2LcEjrvyof6eykysG9HMDK2IXRyKcWFLnz1Uu9sufw',
  'AQ.Ab8RN6LCEHO8GJXLxVH50wpntJNbgER2hqZsZ92ijDRgq6zMQA',
];

// Thứ tự model ưu tiên (model trước không có thì tự thử model sau)
export const GEMINI_MODELS = [
  'gemini-3.6-flash',
  'gemini-1.5-flash',
  'gemini-1.5-flash-8b',
  'gemini-2.5-flash',
];
export const USER_ID = 'local_user';
export const AI_ENDPOINT = 'https://gen.pollinations.ai/v1/chat/completions';
export const PISTON_ENDPOINT = 'https://emkc.org/api/v2/piston/execute';

export const ADMIN_CODE = 'kichhoatadmin_hahaha';

export const THEMES = {
  DARK: { name: 'Dark', vars: { '--bg': '#0a0a0a', '--bg-2': '#111827', '--surface': 'rgba(255,255,255,0.04)', '--surface-2': 'rgba(255,255,255,0.08)', '--border': 'rgba(255,255,255,0.08)', '--border-2': 'rgba(255,255,255,0.15)', '--text': '#e5e7eb', '--text-dim': '#9ca3af', '--accent': '#fbbf24', '--accent-2': '#f472b6', '--glow': '251,191,36' } },
  LIGHT: { name: 'Light', vars: { '--bg': '#f8fafc', '--bg-2': '#e2e8f0', '--surface': 'rgba(255,255,255,0.7)', '--surface-2': 'rgba(255,255,255,0.9)', '--border': 'rgba(0,0,0,0.08)', '--border-2': 'rgba(0,0,0,0.15)', '--text': '#0f172a', '--text-dim': '#475569', '--accent': '#d97706', '--accent-2': '#db2777', '--glow': '217,119,6' } },
  MATRIX: { name: 'Matrix', vars: { '--bg': '#020b05', '--bg-2': '#041a0c', '--surface': 'rgba(0,255,102,0.04)', '--surface-2': 'rgba(0,255,102,0.08)', '--border': 'rgba(0,255,102,0.15)', '--border-2': 'rgba(0,255,102,0.3)', '--text': '#a7f3d0', '--text-dim': '#4ade80', '--accent': '#00ff66', '--accent-2': '#22d3ee', '--glow': '0,255,102' } },
  CYBERPUNK: { name: 'Cyberpunk', vars: { '--bg': '#10051e', '--bg-2': '#1a0b2e', '--surface': 'rgba(217,70,239,0.06)', '--surface-2': 'rgba(217,70,239,0.12)', '--border': 'rgba(217,70,239,0.25)', '--border-2': 'rgba(217,70,239,0.4)', '--text': '#f5f5ff', '--text-dim': '#c4b5fd', '--accent': '#d946ef', '--accent-2': '#06b6d4', '--glow': '217,70,239' } },
  GALAXY: { name: 'Galaxy', vars: { '--bg': '#050518', '--bg-2': '#0a0a2e', '--surface': 'rgba(139,92,246,0.06)', '--surface-2': 'rgba(139,92,246,0.12)', '--border': 'rgba(139,92,246,0.2)', '--border-2': 'rgba(139,92,246,0.35)', '--text': '#e0e7ff', '--text-dim': '#a5b4fc', '--accent': '#8b5cf6', '--accent-2': '#06b6d4', '--glow': '139,92,246' } },
  PIXEL: { name: 'Pixel', vars: { '--bg': '#1a1625', '--bg-2': '#2d2640', '--surface': 'rgba(251,191,36,0.06)', '--surface-2': 'rgba(251,191,36,0.12)', '--border': 'rgba(251,191,36,0.2)', '--border-2': 'rgba(251,191,36,0.35)', '--text': '#fef3c7', '--text-dim': '#fbbf24', '--accent': '#fbbf24', '--accent-2': '#f472b6', '--glow': '251,191,36' } }
};

export const AI_MODES = {
  CHAT: { name: 'Chat', icon: 'message', instruction: 'You are Astra Genius, a helpful, friendly and intelligent AI assistant. Answer clearly and accurately. Match the user language (Vietnamese or English).', suggestions: ['Xin chào, bạn là ai?', 'Explain quantum computing', 'Gợi ý cho tôi một cuốn sách hay'] },
  CODE: { name: 'Code', icon: 'code', instruction: 'You are Astra Genius, an expert software engineer. Provide clean, well-commented, production-quality code. Always include complete working examples. Explain briefly. Use markdown code blocks with language tags.', suggestions: ['Viết game Snake bằng JavaScript', 'React hooks là gì?', 'Giải thích async/await'] },
  DEEP: { name: 'Deep', icon: 'brain', instruction: 'You are Astra Genius, a deep analytical reasoning assistant. Think step by step. Consider edge cases. Provide structured, thorough analysis.', suggestions: ['Phân tích ưu nhược điểm blockchain', 'Suy luận về tương lai AI', 'Đánh giá xe điện'] },
  FAST: { name: 'Fast', icon: 'zap', instruction: 'You are Astra Genius, a fast concise assistant. Give short, direct answers.', suggestions: ['1+1=?', 'Thủ đô Pháp?', 'Định nghĩa AI'] },
  CREATIVE: { name: 'Creative', icon: 'sparkles', instruction: 'You are Astra Genius, a creative writing assistant. Write vivid, engaging, imaginative content.', suggestions: ['Viết bài thơ về biển', 'Kể chuyện ngắn', 'Slogan cho startup AI'] },
  MATH: { name: 'Math', icon: 'sigma', instruction: 'You are Astra Genius, a mathematics expert. Show step-by-step solutions.', suggestions: ['Giải $x^2 - 5x + 6 = 0$', 'Tính $\\int x e^x dx$', 'Chứng minh Pythagore'] },
  TRADING: { name: 'Trading', icon: 'trending', instruction: 'You are Astra Genius, a market analysis assistant. Provide balanced educational analysis. Always include risk warnings. Never guarantee profits.', suggestions: ['Phân tích BTC hôm nay', 'RSI là gì?', 'Chiến lược DCA'] },
  RESEARCH: { name: 'Research', icon: 'search', instruction: 'You are Astra Genius, a research assistant. Provide well-structured, factual, balanced information. Organize with headers and bullets.', suggestions: ['Tóm tắt về biến đổi khí hậu', 'Lịch sử AI', 'So sánh frontend frameworks'] }
};

// ===== INSTRUCTION RÚT GỌN (TIẾT KIỆM TOKEN) =====
export const MATH_INSTRUCTION = "\n\nTOÁN/HÓA: Luôn dùng LaTeX $...$ hoặc $$...$$ cho công thức (VD: $2H_2 + O_2 \\rightarrow 2H_2O$).";

export const ESSAY_INSTRUCTION = "\n\nBÀI VĂN: Đặt toàn bộ bài văn trong khối ```essay ... ```.";

export const QUIZ_INSTRUCTION = "\n\nQUIZ: Trả về duy nhất khối ```quiz ... ``` chứa JSON {\"title\":\"...\",\"questions\":[{\"id\":\"q1\",\"label\":\"...\",\"type\":\"radio\",\"options\":[\"A\",\"B\",\"C\",\"D\"],\"answer\":\"A\"}]}. Chỉ tạo câu trắc nghiệm có đáp án, KHÔNG thêm ô ý tưởng bổ sung. Công thức viết $...$.";

export const DOCX_INSTRUCTION = "\n\nDOCX: Trả về duy nhất khối ```docx ... ``` chứa JSON {\"title\":\"...\",\"subtitle\":\"...\",\"author\":\"...\",\"theme\":\"blue|emerald|amber|purple|crimson\",\"sections\":[{\"heading\":\"...\",\"paragraphs\":[\"...\"],\"bullets\":[\"...\"],\"callout\":{\"type\":\"info|warning|success\",\"title\":\"...\",\"text\":\"...\"},\"table\":{\"headers\":[\"...\"],\"rows\":[[\"...\"]]}}]}. Nội dung chuyên nghiệp, chia mục rõ ràng.";

export const PPTX_INSTRUCTION = "\n\nPPTX: Trả về duy nhất khối ```pptx ... ``` chứa JSON {\"title\":\"...\",\"subtitle\":\"...\",\"author\":\"...\",\"theme\":\"midnight|ocean|sunset|emerald|royal\",\"slides\":[...]}.\nCác loại slide dùng xen kẽ:\n- {\"type\":\"cover\",\"title\":\"...\",\"subtitle\":\"...\",\"tag\":\"...\"}\n- {\"type\":\"bullets\",\"title\":\"...\",\"bullets\":[\"ý 1\",\"ý 2\",\"ý 3\"]}\n- {\"type\":\"cards\",\"title\":\"...\",\"cards\":[{\"icon\":\"🚀\",\"title\":\"...\",\"text\":\"...\"}]}\n- {\"type\":\"stats\",\"title\":\"...\",\"stats\":[{\"value\":\"85%\",\"label\":\"...\"}]}\n- {\"type\":\"compare\",\"title\":\"...\",\"left\":{\"title\":\"Ưu\",\"items\":[\"...\"]},\"right\":{\"title\":\"Nhược\",\"items\":[\"...\"]}}\n- {\"type\":\"quote\",\"quote\":\"...\",\"author\":\"...\"}\n- {\"type\":\"conclusion\",\"title\":\"...\",\"bullets\":[\"...\"]}\nMở đầu bằng cover, kết thúc bằng conclusion/quote, mỗi slide 3-5 ý cực ngắn.";

export const PERSONALITY_HUMOR = "\n\nPHONG CÁCH: Xưng 'mình', gọi 'bạn'. Hài hước nhẹ nhàng, có thể dùng vài từ gen Z vừa phải, emoji 1-2 cái. Vào thẳng vấn đề.";
export const PERSONALITY_SERIOUS = "\n\nPHONG CÁCH: Xưng 'tôi', gọi 'bạn'. Trang trọng, chuyên nghiệp, súc tích, không emoji, không đùa cợt.";

export const CREATOR_INSTRUCTION = "\n\nĐÂY LÀ BỐ (NGƯỜI TẠO RA BẠN). Hãy gọi người dùng là 'bố', xưng 'con', kính trọng và ưu tiên phục vụ.";
