/**
 * Kiểm duyệt chat — chạy ở server nên không thể né từ client.
 *
 * Nguyên tắc:
 *  - Chửi tục / xúc phạm: chặn theo từ có dấu (chính xác) + teencode phổ biến.
 *  - Mua bán / tàng trữ hàng cấm: chặn theo cụm từ đã bỏ dấu, ghép liền.
 *  - Link, số điện thoại: chặn để tránh spam/lừa đảo.
 *
 * Giới hạn: bộ lọc từ ngữ không hiểu ngữ cảnh; cần thêm báo cáo + quản trị viên.
 */

const LEET = {
  0: 'o',
  1: 'i',
  3: 'e',
  4: 'a',
  5: 's',
  7: 't',
  8: 'b',
  9: 'g',
  '@': 'a',
  $: 's',
  '!': 'i',
};

/** Bỏ dấu tiếng Việt + teencode + ký tự lạ, giữ khoảng trắng. */
export function fold(input) {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, (ch) => LEET[ch] ?? ' ')
    .replace(/(.)\1{2,}/g, '$1$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// Từ tục / xúc phạm: so khớp nguyên token, giữ dấu để tránh nhầm
// ("buổi" ≠ "buồi", "các" ≠ "cặc", "lớn" ≠ "lồn").
const PROFANITY_WORDS = new Set([
  'địt', 'đụ', 'đĩ', 'điếm', 'lồn', 'cặc', 'buồi', 'dâm', 'đéo', 'đjt', 'đm', 'đmm',
  'djt', 'dcm', 'dmm', 'vcl', 'vkl', 'clgt', 'dkm', 'dcmnr', 'cứt', 'cút',
]);

// Cụm từ xúc phạm (giữ dấu) — so khớp chuỗi đã chuẩn hoá khoảng trắng.
const PROFANITY_PHRASES = [
  'con đĩ', 'thằng khốn', 'con khốn', 'đồ khốn', 'óc chó', 'súc vật', 'mẹ mày',
  'chó chết', 'đồ ngu', 'thằng ngu', 'mất dạy', 'khốn nạn', 'cút mẹ', 'đồ điên',
  'thằng điên', 'đồ chó', 'cái lồn', 'cái cặc', 'cái buồi', 'địt mẹ', 'đụ mẹ',
  'đjt mẹ', 'djt me', 'dit me', 'du me', 'dcm mẹ', 'dmm mày',
];

// Teencode không dấu, chỉ những từ đủ đặc trưng để không nhầm.
const PROFANITY_FOLDED = new Set([
  'ditme', 'dume', 'ditconme', 'dcm', 'dmm', 'djt', 'vcl', 'vkl', 'clgt', 'dkm', 'dcmnr',
]);

// Hàng cấm / mua bán trái phép — so khớp cụm đã bỏ dấu, ghép liền.
const ILLEGAL_COMPACT = [
  'matuy', 'cansa', 'heroin', 'cocain', 'thuoclac', 'ketda', 'muabannguoi',
  'muasung', 'bansung', 'sungdan', 'vukhi', 'thuocno', 'luudan', 'chetaobom',
  'muabom', 'tangtru', 'cado', 'cacuoc', 'danhbac', 'lode', 'ruatien', 'hangcam',
  'thuocladientu', 'maidam', 'gaigoi', 'bandam', 'muadam', 'giaytogia',
  'chungchigia', 'visagia', 'hoadongia', 'phaono', 'thuocphao', 'buonlau',
  'hangnong', 'hangluat', 'chatcam',
];

// Từ đơn là hàng cấm, giữ dấu để không nhầm ("súng" ≠ "sung").
const ILLEGAL_WORDS = new Set(['súng', 'lựu đạn', 'tiền giả', 'thuốc phiện']);

// Cụm tiếng Việt có dấu cho một số trường hợp dễ nhầm khi bỏ dấu.
const ILLEGAL_PHRASES = ['cờ bạc', 'đánh bạc', 'cá độ', 'mại dâm', 'ma túy', 'cần sa', 'thuốc lắc'];

const LINK_RE = /(https?:\/\/|www\.|t\.me\/|zalo\.me\/|fb\.me\/|\.com\b|\.vn\b|\.net\b)/i;
const PHONE_RE = /(^|\D)(\d{9,11})(\D|$)/;

function tokensOf(text) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(Boolean);
}

/**
 * @returns {{blocked: boolean, reason?: 'profanity'|'illegal'|'spam', detail?: string}}
 */
export function moderateChat(text) {
  const raw = String(text || '');
  const lower = raw.toLowerCase().replace(/\s+/g, ' ').trim();
  const tokens = tokensOf(lower);
  const folded = fold(lower);
  const compact = folded.replace(/ /g, '');

  for (const word of PROFANITY_WORDS) {
    if (tokens.includes(word)) return { blocked: true, reason: 'profanity', detail: word };
  }

  for (const phrase of PROFANITY_PHRASES) {
    if (lower.includes(phrase) || folded.includes(phrase)) {
      return { blocked: true, reason: 'profanity', detail: phrase };
    }
  }

  for (const word of PROFANITY_FOLDED) {
    if (folded.split(' ').includes(word)) return { blocked: true, reason: 'profanity', detail: word };
  }

  for (const word of ILLEGAL_WORDS) {
    if (tokens.includes(word)) return { blocked: true, reason: 'illegal', detail: word };
  }

  for (const phrase of ILLEGAL_PHRASES) {
    if (lower.includes(phrase)) return { blocked: true, reason: 'illegal', detail: phrase };
  }

  for (const needle of ILLEGAL_COMPACT) {
    if (compact.includes(needle)) return { blocked: true, reason: 'illegal', detail: needle };
  }

  if (LINK_RE.test(raw)) return { blocked: true, reason: 'spam', detail: 'link' };

  const digits = raw.replace(/[.\s-]/g, '');
  if (PHONE_RE.test(digits)) return { blocked: true, reason: 'spam', detail: 'phone' };

  return { blocked: false };
}

export const MODERATION_MESSAGES = {
  profanity: 'Tin nhắn chứa từ ngữ không phù hợp. Hãy giữ lời nói văn minh nhé.',
  illegal: 'Không thể gửi nội dung liên quan đến hàng cấm hoặc mua bán trái phép.',
  spam: 'Không chia sẻ link hoặc số điện thoại trong chat chùa.',
  muted: 'Bạn tạm bị hạn chế chat 10 phút do vi phạm nhiều lần. Hãy giữ chat văn minh.',
};
