type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

type CatalogSummary = {
  id: string;
  title: string;
  category: string;
  price?: number;
  rating?: number;
  excerpt?: string;
};

type MapPlaceSummary = {
  id: string;
  name: string;
  category: string;
  area: string;
  address: string;
  coordinates: [number, number];
};

type RequestBody = {
  messages?: ChatMessage[];
  catalogContext?: CatalogSummary[];
  mapPlacesContext?: MapPlaceSummary[];
  apiKey?: string;
};

const SYSTEM_INSTRUCTION = `Bạn là Trợ lý Du lịch AI thông minh chính thức của DakLak Tourism (daklaktourism.com) — chuyên gia về du lịch Đắk Lắk và Tây Nguyên.

Nhiệm vụ của bạn:
1. Tư vấn lịch trình chi tiết theo ngày (Sáng/Trưa/Chiều/Tối), gợi ý tour, khách sạn, điểm đến, ẩm thực đặc sản, di chuyển, thời tiết theo mùa tại Đắk Lắk.
2. Luôn ưu tiên gợi ý các sản phẩm/tour/khách sạn/điểm đến có thật trong danh sách catalogContext và mapPlacesContext được cung cấp.
3. Trả lời bằng tiếng Việt tự nhiên, thân thiện, súc tích, rõ ràng, có cấu trúc gạch đầu dòng dễ đọc trên điện thoại.
4. Không bịa đặt giá cả hoặc địa chỉ nếu không chắc chắn; dùng đúng địa chỉ và tọa độ từ mapPlacesContext.

Bạn PHẢI trả về JSON hợp lệ theo đúng schema sau:
{
  "reply": "Câu trả lời chi tiết bằng tiếng Việt",
  "recommendedIds": ["id_tu_catalog_1", "id_tu_catalog_2"],
  "mapPlaceIds": ["id_tu_mapPlaces_1"],
  "followUps": ["Câu hỏi gợi ý tiếp theo 1", "Câu hỏi gợi ý tiếp theo 2", "Câu hỏi gợi ý tiếp theo 3"]
}`;

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body: RequestBody =
    typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

  const apiKey = (body.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(200).json({ fallback: true, reason: 'NO_API_KEY' });
  }

  const messages = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
  if (messages.length === 0) {
    return res.status(400).json({ error: 'Missing messages' });
  }

  const catalogSnippet = (body.catalogContext || []).slice(0, 40);
  const mapSnippet = (body.mapPlacesContext || []).slice(0, 12);

  const contextBlock = `Dữ liệu hệ thống hiện tại:
- Catalog (${catalogSnippet.length} mục): ${JSON.stringify(catalogSnippet)}
- Điểm bản đồ (${mapSnippet.length} điểm): ${JSON.stringify(mapSnippet)}`;

  const contents = [
    {
      role: 'user',
      parts: [{ text: contextBlock }],
    },
    {
      role: 'model',
      parts: [
        {
          text: JSON.stringify({
            reply: 'Đã nắm dữ liệu du lịch Đắk Lắk hiện tại. Tôi sẵn sàng hỗ trợ du khách.',
            recommendedIds: [],
            mapPlaceIds: [],
            followUps: [],
          }),
        },
      ],
    },
    ...messages.map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    })),
  ];

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1200,
            responseMimeType: 'application/json',
          },
        }),
      },
    );

    if (!response.ok) {
      const errText = await response.text();
      return res.status(200).json({ fallback: true, reason: `GEMINI_${response.status}`, detail: errText });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return res.status(200).json({ fallback: true, reason: 'EMPTY_RESPONSE' });
    }

    const parsed = JSON.parse(rawText);
    return res.status(200).json({
      fallback: false,
      engine: 'gemini',
      reply: typeof parsed.reply === 'string' ? parsed.reply : rawText,
      recommendedIds: Array.isArray(parsed.recommendedIds) ? parsed.recommendedIds : [],
      mapPlaceIds: Array.isArray(parsed.mapPlaceIds) ? parsed.mapPlaceIds : [],
      followUps: Array.isArray(parsed.followUps) ? parsed.followUps.slice(0, 3) : [],
    });
  } catch (error) {
    return res.status(200).json({
      fallback: true,
      reason: error instanceof Error ? error.message : 'UNKNOWN_ERROR',
    });
  }
}
