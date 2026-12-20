// ============================================================
// ⚙️ DÁN API KEY POLLINATIONS THẬT CỦA BẠN VÀO ĐÂY
// ============================================================
export const POLLINATIONS_API_KEY = 'sk_qBhn90Fu46dlfYMyF1fRquAkLQR1cbYI';

export const USER_ID = 'local_user';
export const AI_ENDPOINT = 'https://gen.pollinations.ai/v1/chat/completions';
export const PISTON_ENDPOINT = 'https://emkc.org/api/v2/piston/execute';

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

export const MATH_INSTRUCTION = "\n\n=== QUY TẮC CÔNG THỨC TOÁN & HÓA HỌC ===\nKhi trình bày công thức toán học hoặc phản ứng hóa học, LUÔN dùng cú pháp LaTeX chuẩn: $...$ cho cùng dòng và $$...$$ cho dòng riêng. Ví dụ hóa học: $2H_2 + O_2 \\rightarrow 2H_2O$, $CaCO_3 \\xrightarrow{t^o} CaO + CO_2$.";
export const ESSAY_INSTRUCTION = "\n\n=== QUY TẮC BÀI VĂN ===\nKhi người dùng yêu cầu viết bài văn, đoạn văn dài, hãy đặt TOÀN BỘ nội dung vào trong khối ```essay ... ```.";
export const QUIZ_INSTRUCTION = "\n\n=== QUY TẮC TẠO QUIZ / BIỂU MẪU ===\nKhi người dùng yêu cầu tạo quiz, bảng hỏi, khảo sát hoặc biểu mẫu, hãy trả về duy nhất một khối ```quiz ... ``` chứa JSON hợp lệ:\n{\"title\":\"Tên biểu mẫu\",\"confirmText\":\"Xác nhận\",\"questions\":[{\"id\":\"q1\",\"label\":\"1. Câu hỏi?\",\"type\":\"radio\",\"options\":[\"A) ...\",\"B) ...\"],\"answer\":\"A) ...\"},{\"id\":\"extra\",\"label\":\"Ý tưởng bổ sung (nếu có)\",\"type\":\"textarea\",\"placeholder\":\"Ví dụ: ...\"}]}\nQuy tắc chấm điểm: Nếu câu hỏi có đáp án đúng (câu trắc nghiệm kiến thức), thêm trường \"answer\" với giá trị đúng (chuỗi khớp đúng 1 phần tử trong options, hoặc mảng các chuỗi nếu type=checkbox; có thể ghi chữ cái A/B/C/D hoặc nội dung đáp án). Nếu là câu hỏi mở/sáng tạo không có đáp án cố định thì bỏ trường \"answer\". Công thức hóa học/toán học viết dạng LaTeX $...$ (ví dụ $2H_2 + O_2 \\rightarrow 2H_2O$, $CaCO_3$). Không giải thích ngoài khối quiz.";
export const PERSONALITY_HUMOR = "\n\n=== PHONG CÁCH — HÀI HƯỚC ===\n- Xưng 'mình' và gọi người dùng là 'bạn'.\n- Giọng điệu thoải mái, hài hước nhẹ nhàng.\n- Emoji vừa phải (1-2 cái mỗi đoạn).";
export const PERSONALITY_SERIOUS = "\n\n=== PHONG CÁCH — NGHIÊM TÚC ===\n- Xưng 'tôi' và gọi người dùng là 'bạn'.\n- Giọng điệu trang trọng, chuyên nghiệp, súc tích.\n- Không dùng từ teen/gen Z, không emoji, không đùa cợt.";

export const WORLDBUILDING_QUIZ = {
  title: 'Xây dựng thế giới truyện',
  confirmText: 'Xác nhận xây dựng thế giới truyện',
  questions: [
    { id: 'q1', label: '1. Thể loại chính của thế giới truyện?', type: 'radio', options: ['Kỳ ảo (Fantasy)', 'Tiên hiệp', 'Huyền huyễn', 'Khoa học viễn tưởng', 'Khác'] },
    { id: 'q2', label: '2. Bối cảnh thời đại của thế giới?', type: 'radio', options: ['Cổ đại', 'Trung cổ', 'Cận hiện đại', 'Tương lai'] },
    { id: 'q3', label: '3. Quy mô thế giới truyện?', type: 'radio', options: ['Một vương quốc / thành phố', 'Nhiều quốc gia', 'Nhiều hành tinh', 'Đa vũ trụ'] },
    { id: 'q4', label: '4. Yếu tố nổi bật nhất trong thế giới?', type: 'radio', options: ['Phép thuật', 'Năng lực dị biệt', 'Công nghệ cao', 'Sinh vật huyền bí', 'Gia tộc / chính trị'] },
    { id: 'q5', label: '5. Nhân vật chính bắt đầu câu chuyện ở độ tuổi nào?', type: 'radio', options: ['10–11', '12–13', '14–15', '16–17'] },
    { id: 'extra', label: 'Ý tưởng bổ sung của bạn (nếu có)', type: 'textarea', placeholder: 'Ví dụ: Mình muốn thế giới có nhiều quốc gia, các gia tộc, sinh vật huyền bí...' }
  ]
};
