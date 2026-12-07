import { Platform } from 'react-native';
import type { CatalogCategory, CatalogItem } from './catalog';

export type ChatRole = 'user' | 'assistant';

export type AIMapPlace = {
  id: string;
  name: string;
  category: 'Thiên nhiên' | 'Văn hóa';
  area: string;
  description: string;
  address: string;
  coordinates: [number, number];
  image?: string;
};

export type AIChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  recommendedItems?: CatalogItem[];
  recommendedMapPlaces?: AIMapPlace[];
  followUps?: string[];
  engine?: 'gemini' | 'smart-local';
};

export type AIResponse = {
  reply: string;
  recommendedItems: CatalogItem[];
  recommendedMapPlaces: AIMapPlace[];
  followUps: string[];
  engine: 'gemini' | 'smart-local';
};

function normalizeVi(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatVnd(price?: number): string {
  if (!price || price <= 0) return 'Liên hệ';
  return `${new Intl.NumberFormat('vi-VN').format(price)}đ`;
}

function scoreCatalogItem(item: CatalogItem, queryNorm: string, tokens: string[]): number {
  const titleNorm = normalizeVi(item.title);
  const excerptNorm = normalizeVi(item.excerpt || '');
  const facetsNorm = (item.facets || []).map((f) => normalizeVi(f.name)).join(' ');
  const combined = `${titleNorm} ${facetsNorm} ${excerptNorm}`;

  let score = 0;
  if (titleNorm.includes(queryNorm) && queryNorm.length > 2) score += 12;

  for (const token of tokens) {
    if (token.length < 2) continue;
    if (titleNorm.includes(token)) score += 5;
    else if (facetsNorm.includes(token)) score += 3;
    else if (excerptNorm.includes(token)) score += 1.5;
  }

  if (item.rating && item.rating >= 4.5) score += 1;
  if (item.category === 'tour' && /tour|lich trinh|dat tour|di choi/.test(queryNorm)) score += 4;
  if (item.category === 'hotel' && /khach san|hotel|resort|nghi|luu tru|homestay|phong/.test(queryNorm)) score += 5;
  if (item.category === 'destination' && /diem den|tham quan|check in|canh dep|thac|ho/.test(queryNorm)) score += 4;
  if (item.category === 'activity' && /hoat dong|trai nghiem|cheo|voi|ca phe|trekking/.test(queryNorm)) score += 4;
  if (item.category === 'service' && /dich vu|xe|thue xe|dua don|huong dan vien/.test(queryNorm)) score += 4;

  return combined.length > 0 ? score : 0;
}

function scoreMapPlace(place: AIMapPlace, queryNorm: string, tokens: string[]): number {
  const nameNorm = normalizeVi(place.name);
  const areaNorm = normalizeVi(`${place.area} ${place.address} ${place.category}`);
  let score = 0;

  if (nameNorm.includes(queryNorm) && queryNorm.length > 2) score += 15;
  for (const token of tokens) {
    if (token.length < 2) continue;
    if (nameNorm.includes(token)) score += 6;
    else if (areaNorm.includes(token)) score += 2.5;
  }
  return score;
}

function pickBestItems(
  items: CatalogItem[],
  queryNorm: string,
  preferredCategories?: CatalogCategory[],
  limit = 3,
): CatalogItem[] {
  const tokens = queryNorm.split(' ').filter((t) => t.length >= 2);
  const pool =
    preferredCategories && preferredCategories.length > 0
      ? items.filter((item) => preferredCategories.includes(item.category))
      : items;

  const scored = pool
    .map((item) => ({ item, score: scoreCatalogItem(item, queryNorm, tokens) }))
    .sort((a, b) => b.score - a.score);

  const positive = scored.filter((entry) => entry.score > 0).slice(0, limit).map((e) => e.item);
  if (positive.length > 0) return positive;
  return pool.slice(0, limit);
}

function pickBestMapPlaces(
  mapPlaces: AIMapPlace[],
  queryNorm: string,
  limit = 2,
): AIMapPlace[] {
  const tokens = queryNorm.split(' ').filter((t) => t.length >= 2);
  return mapPlaces
    .map((place) => ({ place, score: scoreMapPlace(place, queryNorm, tokens) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((e) => e.place);
}

function buildSmartLocalResponse(
  messages: { role: ChatRole; content: string }[],
  items: CatalogItem[],
  mapPlaces: AIMapPlace[],
): AIResponse {
  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const prevUserMsg = [...messages]
    .reverse()
    .filter((m) => m.role === 'user')[1]?.content || '';
  const queryNorm = normalizeVi(lastUserMsg);
  const contextNorm = normalizeVi(`${prevUserMsg} ${lastUserMsg}`);

  const matchedPlaces = pickBestMapPlaces(mapPlaces, queryNorm, 2);

  // 1. Lịch trình du lịch
  if (/(lich trinh|ke hoach|may ngay|1 ngay|2 ngay|2n1d|3 ngay|3n2d|4 ngay|tu tuc|di dau)/.test(queryNorm)) {
    const is3Days = /3 ngay|3n2d|4 ngay|4n3d/.test(queryNorm);
    const is1Day = /1 ngay|trong ngay|24h/.test(queryNorm);

    const tourMatches = pickBestItems(items, contextNorm, ['tour'], 2);
    const hotelMatches = pickBestItems(items, contextNorm, ['hotel'], 1);
    const recommendedItems = [...tourMatches, ...hotelMatches].slice(0, 3);

    if (is1Day) {
      return {
        engine: 'smart-local',
        reply: [
          'Gợi ý lịch trình **1 ngày khám phá Buôn Ma Thuột** tối ưu nhất:',
          '',
          '• **Sáng (07:30 – 11:30):** Thưởng thức bún đỏ/phở khô Ban Mê, check-in **Bảo tàng Thế giới Cà phê** và dạo **Làng Cà phê Trung Nguyên**.',
          '• **Trưa (12:00 – 13:30):** Nghỉ ngơi, ăn cơm lam gà nướng hoặc cá lăng Sêrêpốk.',
          '• **Chiều (14:00 – 17:00):** Di chuyển ~25 km đến **Thác Dray Nur** (Xã Ea Na, Krông Ana) ngắm thác hùng vĩ và cầu treo.',
          '• **Tối (18:30 – 21:00):** Dạo **Quảng trường 10/3**, đường sách cà phê Buôn Ma Thuột.',
          '',
          'Bạn có thể bấm vào thẻ bên dưới để xem chi tiết tour/địa điểm hoặc mở chỉ đường Google Maps.',
        ].join('\n'),
        recommendedItems,
        recommendedMapPlaces: [mapPlaces[4], mapPlaces[1]].filter(Boolean),
        followUps: [
          'Lịch trình 2 ngày 1 đêm thì sao?',
          'Gợi ý khách sạn gần trung tâm',
          'Ăn gì ngon ở Buôn Ma Thuột?',
        ],
      };
    }

    if (is3Days) {
      return {
        engine: 'smart-local',
        reply: [
          'Lịch trình **3 ngày 2 đêm (3N2Đ)** khám phá trọn vẹn Đắk Lắk:',
          '',
          '• **Ngày 1 – Trung tâm & Văn hóa Cà phê:**',
          '  Sáng check-in **Quảng trường 10/3** & **Bảo tàng Thế giới Cà phê**. Chiều tham quan Buôn Ako Dhông (buôn Ê Đê giữa lòng phố), tối thưởng thức cà phê Ban Mê.',
          '• **Ngày 2 – Buôn Đôn & Vườn quốc gia Yok Đôn:**',
          '  Đi hướng Tây Bắc (~42 km) tới **Cầu treo Buôn Đôn** (Buôn Trí A, Krông Na), thăm nhà sàn cổ, trải nghiệm văn hóa cồng chiêng và khám phá hệ sinh thái rừng khộp **Vườn quốc gia Yok Đôn**.',
          '• **Ngày 3 – Thác Dray Nur & Hồ Lắk:**',
          '  Sáng ngắm **Thác Dray Nur** (Krông Ana), chiều xuôi về **Hồ Lắk** (Liên Sơn, Lắk) chèo thuyền độc mộc ngắm hoàng hôn trên hồ tự nhiên lớn nhất Tây Nguyên.',
        ].join('\n'),
        recommendedItems,
        recommendedMapPlaces: [mapPlaces[1], mapPlaces[3]].filter(Boolean),
        followUps: [
          'Chi phí ước tính cho chuyến đi 3N2Đ?',
          'Tìm khách sạn/resort đẹp ở Đắk Lắk',
          'Đi tháng mấy mùa hoa cà phê nở?',
        ],
      };
    }

    return {
      engine: 'smart-local',
      reply: [
        'Lịch trình **2 ngày 1 đêm (2N1Đ)** được yêu thích nhất tại Đắk Lắk:',
        '',
        '• **Ngày 1: Buôn Ma Thuột – Thác Dray Nur**',
        '  - Sáng: Tham quan **Bảo tàng Thế giới Cà phê** & **Quảng trường 10/3**.',
        '  - Chiều: Chinh phục **Thác Dray Nur** (cách trung tâm ~25 km), chụp ảnh dòng Sêrêpốk.',
        '  - Tối: Ăn bún đỏ, nem nướng, uống cà phê tại trung tâm Buôn Ma Thuột.',
        '• **Ngày 2: Buôn Đôn – Hồ Lắk (chọn 1 trong 2 cung)**',
        '  - Cung Tây Bắc: **Buôn Đôn** & **Vườn quốc gia Yok Đôn** (văn hóa Ê Đê/M’Nông, cầu treo sông Sêrêpốk).',
        '  - Cung Đông Nam: **Hồ Lắk** (Liên Sơn) – chèo thuyền độc mộc, thăm Biệt điện Bảo Đại.',
      ].join('\n'),
      recommendedItems,
      recommendedMapPlaces: [mapPlaces[1], mapPlaces[2]].filter(Boolean),
      followUps: [
        'Lên lịch trình 3 ngày 2 đêm chi tiết',
        'Tìm khách sạn ở Buôn Ma Thuột',
        'Chỉ đường đến Thác Dray Nur',
      ],
    };
  }

  // 2. Địa chỉ / Chỉ đường / Tọa độ Google Maps
  if (matchedPlaces.length > 0 && /(dia chi|chi duong|o dau|toa do|ban do|google map|map|cach bao xa)/.test(queryNorm)) {
    const lines = matchedPlaces.map(
      (p) =>
        `• **${p.name}** (${p.category} · ${p.area})\n  📍 Địa chỉ: ${p.address}\n  🧭 Tọa độ: \`${p.coordinates[1].toFixed(4)}°N, ${p.coordinates[0].toFixed(4)}°E\`\n  ℹ️ ${p.description}`,
    );
    return {
      engine: 'smart-local',
      reply: `Thông tin vị trí Google Maps chính xác:\n\n${lines.join('\n\n')}\n\nBấm vào thẻ địa điểm bên dưới để mở chỉ đường Google Maps ngay.`,
      recommendedItems: pickBestItems(items, queryNorm, undefined, 2),
      recommendedMapPlaces: matchedPlaces,
      followUps: [
        'Gợi ý tour đi qua địa điểm này',
        'Lịch trình 2N1Đ kết hợp điểm này',
        'Ăn gì ngon gần khu vực này?',
      ],
    };
  }

  // 3. Ẩm thực & Cà phê
  if (/(an gi|dac san|am thuc|quan ngon|mon ngon|bun do|ga nuong|com lam|ca phe|coffee)/.test(queryNorm)) {
    return {
      engine: 'smart-local',
      reply: [
        'Đến Đắk Lắk nhất định phải thử **7 đặc sản trứ danh** sau:',
        '',
        '1. **Cà phê Buôn Ma Thuột:** Cà phê phin đậm vị, cà phê muối, kết hợp tham quan **Bảo tàng Thế giới Cà phê**.',
        '2. **Gà nướng cơm lam Bản Đôn:** Gà thả vườn ướp sả ớt nướng than hồng, ăn cùng cơm lam ống nứa và muối é.',
        '3. **Bún đỏ Ban Mê:** Món ăn sáng/chiều đặc trưng với nước dùng gạch cua, chả viên, trứng cút và rau cần.',
        '4. **Cá lăng sông Sêrêpốk:** Cá lăng nướng muối ớt hoặc nấu lẩu măng chua.',
        '5. **Lẩu lá rừng & gỏi cà đắng:** Hương vị núi rừng Tây Nguyên độc đáo.',
        '6. **Bò nhúng me & Bánh ướt thịt nướng:** Rất phổ biến quanh khu trung tâm Buôn Ma Thuột.',
      ].join('\n'),
      recommendedItems: pickBestItems(items, 'ca phe am thuc buôn ma thuot', ['tour', 'activity', 'article'], 3),
      recommendedMapPlaces: [mapPlaces[4], mapPlaces[3]].filter(Boolean),
      followUps: [
        'Chỉ đường Bảo tàng Thế giới Cà phê',
        'Lịch trình 2N1Đ ăn chơi Buôn Ma Thuột',
        'Tìm khách sạn trung tâm Buôn Ma Thuột',
      ],
    };
  }

  // 4. Thời tiết & mùa đẹp nhất
  if (/(thoi tiet|mua nao|thang may|hoa ca phe|mua mua|mua kho|le hoi|khi hau)/.test(queryNorm)) {
    return {
      engine: 'smart-local',
      reply: [
        'Thời điểm lý tưởng để du lịch Đắk Lắk theo từng mùa:',
        '',
        '• **Tháng 11 – Tháng 4 (Mùa khô – Đẹp nhất):** Trời nắng ráo, se lạnh về đêm (18–26°C), rất thuận tiện đi **Buôn Đôn**, **Hồ Lắk**, **Yok Đôn**.',
        '• **Cuối tháng 2 – Tháng 3:** Mùa **hoa cà phê nở trắng trời** và **Lễ hội Cà phê Buôn Ma Thuột**.',
        '• **Tháng 5 – Tháng 10 (Mùa mưa):** Thác **Dray Nur** nhiều nước, cực kỳ hùng vĩ; phù hợp nghỉ dưỡng và trải nghiệm văn hóa cà phê.',
      ].join('\n'),
      recommendedItems: pickBestItems(items, 'thac dray nur ho lak', ['tour', 'destination'], 3),
      recommendedMapPlaces: [mapPlaces[1], mapPlaces[2]].filter(Boolean),
      followUps: [
        'Lập lịch trình 3 ngày 2 đêm',
        'Chi phí du lịch Đắk Lắk khoảng bao nhiêu?',
        'Đặc sản nên mua làm quà?',
      ],
    };
  }

  // 4b. Chi phí / Ngân sách / Giá vé
  if (/(chi phi|ngan sach|het bao nhieu|gia ve|tiet kiem|du toan)/.test(queryNorm)) {
    return {
      engine: 'smart-local',
      reply: [
        'Dự toán **chi phí du lịch Đắk Lắk 2N1Đ – 3N2Đ** tham khảo (tính/người):',
        '',
        '• **Lưu trú:** 450.000đ – 1.400.000đ/đêm (khách sạn trung tâm Buôn Ma Thuột hoặc resort).',
        '• **Di chuyển nội tỉnh:** Thuê xe máy ~120.000–150.000đ/ngày hoặc thuê ô tô/tour ghép.',
        '• **Ăn uống & Cà phê:** ~250.000–400.000đ/ngày (bún đỏ, cơm lam gà nướng, cà phê Ban Mê).',
        '• **Vé tham quan tham khảo:** Thác Dray Nur ~30.000đ, Bảo tàng Thế giới Cà phê ~75.000–150.000đ, Cầu treo Buôn Đôn ~40.000đ.',
        '',
        '👉 Tổng chi phí tự túc 2N1Đ thường dao động **1.800.000đ – 3.200.000đ/người** (chưa gồm vé máy bay/xe khách đường dài).',
      ].join('\n'),
      recommendedItems: pickBestItems(items, 'tour khach san', ['tour', 'hotel'], 3),
      recommendedMapPlaces: [mapPlaces[4], mapPlaces[1]].filter(Boolean),
      followUps: [
        'Lịch trình 2N1Đ Buôn Ma Thuột',
        'Di chuyển đến Đắk Lắk bằng gì?',
        'Tìm khách sạn trung tâm',
      ],
    };
  }

  // 4c. Di chuyển / Sân bay / Thuê xe
  if (/(di chuyen|phuong tien|san bay|may bay|xe khach|thue xe|duong di)/.test(queryNorm)) {
    return {
      engine: 'smart-local',
      reply: [
        'Hướng dẫn **di chuyển đến và đi lại tại Đắk Lắk**:',
        '',
        '• **Đường hàng không:** Bay thẳng đến **Sân bay Buôn Ma Thuột (BMV)** từ TP.HCM (~1h), Hà Nội (~1h45), Đà Nẵng (~1h15). Sân bay cách trung tâm ~8 km.',
        '• **Xe khách giường nằm / Limousine:** Từ TP.HCM đi Quốc lộ 14 mất ~7–8 tiếng; từ Nha Trang qua Quốc lộ 26 mất ~3,5–4 tiếng.',
        '• **Đi lại tại Đắk Lắk:** Trung tâm Buôn Ma Thuột cách **Thác Dray Nur** ~25 km, **Vườn quốc gia Yok Đôn & Buôn Đôn** ~40–42 km, **Hồ Lắk** ~52 km.',
      ].join('\n'),
      recommendedItems: pickBestItems(items, 'xe dua don dich vu', ['service', 'tour'], 3),
      recommendedMapPlaces: [mapPlaces[0], mapPlaces[1]].filter(Boolean),
      followUps: [
        'Chi phí dự kiến cho chuyến đi?',
        'Lịch trình 3 ngày 2 đêm chi tiết',
        'Chỉ đường đến Bảo tàng Cà phê',
      ],
    };
  }

  // 4d. Văn hóa cồng chiêng / Ê Đê / M'Nông
  if (/(cong chieng|van hoa|e de|mnong|nha dai|ruou can|ban sac)/.test(queryNorm)) {
    return {
      engine: 'smart-local',
      reply: [
        'Trải nghiệm **Văn hóa Tây Nguyên đặc sắc** tại Đắk Lắk:',
        '',
        '• **Không gian văn hóa Cồng chiêng Tây Nguyên** (Di sản văn hóa phi vật thể UNESCO) kết hợp thưởng thức rượu cần và múa xoang.',
        '• **Buôn Đôn & Buôn Ako Dhông:** Tham quan nhà dài truyền thống của đồng bào Ê Đê, nhà sàn cổ của Vua săn voi.',
        '• **Bảo tàng Thế giới Cà phê:** Khám phá lịch sử cà phê toàn cầu và văn hóa cà phê Ban Mê.',
      ].join('\n'),
      recommendedItems: pickBestItems(items, 'cong chieng e de van hoa', ['activity', 'tour', 'destination'], 3),
      recommendedMapPlaces: [mapPlaces[3], mapPlaces[4]].filter(Boolean),
      followUps: [
        'Chỉ đường đến Buôn Đôn',
        'Lịch trình 2N1Đ văn hóa & thiên nhiên',
        'Ăn gì ngon ở Đắk Lắk?',
      ],
    };
  }

  // 5. Khách sạn / Lưu trú
  if (/(khach san|hotel|resort|homestay|nghi duong|luu tru|dat phong)/.test(queryNorm)) {
    const hotels = pickBestItems(items, queryNorm, ['hotel'], 3);
    const listText = hotels
      .map(
        (h, idx) =>
          `${idx + 1}. **${h.title}**${h.price ? ` — Từ ${formatVnd(h.price)}` : ''}${h.rating ? ` (★ ${h.rating})` : ''}`,
      )
      .join('\n');
    return {
      engine: 'smart-local',
      reply:
        hotels.length > 0
          ? `Dưới đây là các khách sạn / lưu trú nổi bật phù hợp cho bạn:\n\n${listText}\n\nBấm vào thẻ bên dưới để xem chi tiết, giá và liên hệ đặt phòng.`
          : 'Hiện tại bạn có thể chọn lưu trú quanh trung tâm Buôn Ma Thuột (gần Quảng trường 10/3) để tiện di chuyển đi Dray Nur, Buôn Đôn và Hồ Lắk.',
      recommendedItems: hotels,
      recommendedMapPlaces: [mapPlaces[0]].filter(Boolean),
      followUps: [
        'Lịch trình 2N1Đ từ trung tâm BMT',
        'Gợi ý tour tham quan trong ngày',
        'Ăn gì ngon gần trung tâm?',
      ],
    };
  }

  // 6. Tour / Hoạt động / Điểm đến / Tổng quát
  const bestItems = pickBestItems(items, queryNorm, undefined, 3);
  if (bestItems.length > 0 || matchedPlaces.length > 0) {
    const itemLines = bestItems
      .map(
        (item, idx) =>
          `${idx + 1}. **${item.title}**${item.price ? ` — ${formatVnd(item.price)}` : ''}`,
      )
      .join('\n');

    return {
      engine: 'smart-local',
      reply: [
        `Mình đã tìm thấy các gợi ý phù hợp nhất cho yêu cầu **"${lastUserMsg.trim()}"**:`,
        '',
        itemLines || 'Các điểm đến nổi bật tại Đắk Lắk đang sẵn sàng để bạn khám phá.',
        '',
        'Bạn có thể bấm trực tiếp vào thẻ bên dưới để xem thông tin chi tiết, đặt tour hoặc mở bản đồ Google Maps!',
      ].join('\n'),
      recommendedItems: bestItems,
      recommendedMapPlaces: matchedPlaces,
      followUps: [
        'Lập lịch trình 2 ngày 1 đêm',
        'Tìm khách sạn ở Buôn Ma Thuột',
        'Thời tiết Đắk Lắk mùa nào đẹp?',
      ],
    };
  }

  return {
    engine: 'smart-local',
    reply: [
      'Chào bạn! Mình là **Trợ lý Du lịch AI Đắk Lắk** 🌿☕',
      '',
      'Mình có thể giúp bạn:',
      '• Lên **lịch trình 1N / 2N1Đ / 3N2Đ** chi tiết theo sở thích.',
      '• Tìm **tour, khách sạn, điểm đến, dịch vụ xe** có sẵn trong hệ thống.',
      '• Tra cứu **địa chỉ & tọa độ Google Maps** chính xác (Thác Dray Nur, Hồ Lắk, Buôn Đôn, Bảo tàng Cà phê...).',
      '• Tư vấn **đặc sản, quán ngon và mùa du lịch đẹp nhất**.',
    ].join('\n'),
    recommendedItems: items.slice(0, 3),
    recommendedMapPlaces: mapPlaces.slice(0, 2),
    followUps: [
      'Lịch trình 2N1Đ Buôn Ma Thuột',
      'Gợi ý khách sạn đẹp',
      'Ăn gì ngon ở Đắk Lắk?',
    ],
  };
}

export async function askDakLakAI(params: {
  messages: { role: ChatRole; content: string }[];
  items: CatalogItem[];
  mapPlaces: AIMapPlace[];
  customApiKey?: string;
}): Promise<AIResponse> {
  const { messages, items, mapPlaces, customApiKey } = params;

  const catalogContext = items.slice(0, 40).map((item) => ({
    id: item.id,
    title: item.title,
    category: item.category,
    price: item.price,
    rating: item.rating,
    excerpt: item.excerpt?.slice(0, 120),
  }));

  const mapPlacesContext = mapPlaces.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    area: p.area,
    address: p.address,
    coordinates: p.coordinates,
  }));

  // 1. On Web, try Vercel serverless endpoint /api/chat first
  if (Platform.OS === 'web') {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages,
          catalogContext,
          mapPlacesContext,
          apiKey: customApiKey?.trim() || undefined,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (!data.fallback && typeof data.reply === 'string') {
          const idSet = new Set<string>(Array.isArray(data.recommendedIds) ? data.recommendedIds : []);
          const mapSet = new Set<string>(Array.isArray(data.mapPlaceIds) ? data.mapPlaceIds : []);
          return {
            engine: 'gemini',
            reply: data.reply,
            recommendedItems: items.filter((it) => idSet.has(it.id)).slice(0, 3),
            recommendedMapPlaces: mapPlaces.filter((mp) => mapSet.has(mp.id)).slice(0, 2),
            followUps: Array.isArray(data.followUps) ? data.followUps.slice(0, 3) : [],
          };
        }
      }
    } catch {
      // Fall through to direct key or smart-local engine
    }
  }

  // 2. If user provided custom Gemini key (e.g. on mobile or local dev), call Gemini directly
  if (customApiKey && customApiKey.trim().length > 10) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(customApiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [
                {
                  text: `Bạn là Trợ lý Du lịch AI Đắk Lắk. Dữ liệu catalog: ${JSON.stringify(catalogContext.slice(0, 25))}. Điểm bản đồ: ${JSON.stringify(mapPlacesContext)}. Trả về JSON: {"reply": "...", "recommendedIds": [...], "mapPlaceIds": [...], "followUps": ["..."]}.`,
                },
              ],
            },
            contents: messages.slice(-8).map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            })),
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 1000,
              responseMimeType: 'application/json',
            },
          }),
        },
      );

      if (response.ok) {
        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const parsed = JSON.parse(rawText);
          const idSet = new Set<string>(Array.isArray(parsed.recommendedIds) ? parsed.recommendedIds : []);
          const mapSet = new Set<string>(Array.isArray(parsed.mapPlaceIds) ? parsed.mapPlaceIds : []);
          return {
            engine: 'gemini',
            reply: typeof parsed.reply === 'string' ? parsed.reply : rawText,
            recommendedItems: items.filter((it) => idSet.has(it.id)).slice(0, 3),
            recommendedMapPlaces: mapPlaces.filter((mp) => mapSet.has(mp.id)).slice(0, 2),
            followUps: Array.isArray(parsed.followUps) ? parsed.followUps.slice(0, 3) : [],
          };
        }
      }
    } catch {
      // Fall through to smart-local engine
    }
  }

  // 3. Always-available Smart Local RAG & Itinerary Engine
  return buildSmartLocalResponse(messages, items, mapPlaces);
}
