const site = 'https://testweb.daklaktourism.com';

export type CatalogCategory =
  | 'destination'
  | 'hotel'
  | 'tour'
  | 'activity'
  | 'service'
  | 'article';

export type CatalogFacet = {
  id: number;
  taxonomy: string;
  group: string;
  slug: string;
  name: string;
};

export type CatalogItem = {
  id: string;
  title: string;
  image: string;
  href: string;
  category: CatalogCategory;
  excerpt?: string;
  address?: string;
  coordinates?: [number, number];
  facets?: CatalogFacet[];
  updatedAt?: string;
  publishedAt?: string;
  price?: number;
  rating?: number;
  stars?: number;
};

export type SiteLocation = {
  id: number;
  name: string;
  slug: string;
};

export const siteUrl = site;

export const heroImage =
  `${site}/wp-content/uploads/2022/05/snapedit_1753085288737-1-900x600.jpeg`;

export const destinations: CatalogItem[] = [
  {
    id: 'center',
    title: 'Quảng trường 10/3',
    image: 'https://cdn.tienphong.vn/images/vfxVTqNZg61oqW4AULbiy12yEX-BwiyFmGKDnuSdhfw0Y60ph-0BL_B5Bl8M_S7bSCxqvFvUYPwJVHHJKHszfQ/tp-9.jpg.webp',
    href: 'https://www.google.com/maps/dir/?api=1&destination=12.6829,108.0476&travelmode=driving',
    category: 'destination',
    address: 'Đường Trường Chinh, P. Thắng Lợi, TP. Buôn Ma Thuột, Tỉnh Đắk Lắk',
    coordinates: [108.0476, 12.6829],
    excerpt:
      'Văn hóa · Buôn Ma Thuột. Không gian sinh hoạt cộng đồng ở trung tâm Buôn Ma Thuột, thuận tiện để bắt đầu hành trình khám phá thành phố.',
  },
  {
    id: 'draynur',
    title: 'Thác Dray Nur',
    image: 'https://upload.wikimedia.org/wikipedia/commons/9/9b/Draynur_falls.jpg',
    href: 'https://www.google.com/maps/dir/?api=1&destination=12.5419,107.8897&travelmode=driving',
    category: 'destination',
    address: 'Thôn Kuốp, Xã Ea Na, Huyện Krông Ana, Tỉnh Đắk Lắk',
    coordinates: [107.8897, 12.5419],
    excerpt:
      'Thiên nhiên · Krông Ana. Thắng cảnh thác nước nổi bật trên dòng Sêrêpốk, với không gian thiên nhiên đặc trưng của Tây Nguyên.',
  },
  {
    id: 'lak',
    title: 'Hồ Lắk',
    image: 'https://upload.wikimedia.org/wikipedia/commons/9/9a/Lak_Lake.jpg',
    href: 'https://www.google.com/maps/dir/?api=1&destination=12.4225,108.18&travelmode=driving',
    category: 'destination',
    address: 'Thị trấn Liên Sơn, Huyện Lắk, Tỉnh Đắk Lắk',
    coordinates: [108.18, 12.4225],
    excerpt:
      'Thiên nhiên · Liên Sơn, Lắk. Hồ nước ngọt tự nhiên nổi tiếng, gắn với cảnh quan núi rừng và đời sống văn hóa của cộng đồng địa phương.',
  },
  {
    id: 'buondon',
    title: 'Buôn Đôn',
    image: 'https://upload.wikimedia.org/wikipedia/commons/1/1b/Srepok_Ban_Don.JPG',
    href: 'https://www.google.com/maps/dir/?api=1&destination=12.8802,107.7911&travelmode=driving',
    category: 'destination',
    address: 'Buôn Trí A, Xã Krông Na, Huyện Buôn Đôn, Tỉnh Đắk Lắk',
    coordinates: [107.7911, 12.8802],
    excerpt:
      'Văn hóa · Buôn Đôn. Vùng đất giàu bản sắc văn hóa các dân tộc Tây Nguyên, gắn với cảnh quan sông Sêrêpốk và du lịch cộng đồng.',
  },
  {
    id: 'coffeemuseum',
    title: 'Bảo tàng Thế giới Cà phê',
    image: 'https://baotangthegioicaphe.com/Data/Sites/1/media/home-ft-image.jpeg',
    href: 'https://www.google.com/maps/dir/?api=1&destination=12.691,108.0447&travelmode=driving',
    category: 'destination',
    address: 'Đường Nguyễn Đình Chiểu, P. Tân Lợi, TP. Buôn Ma Thuột, Tỉnh Đắk Lắk',
    coordinates: [108.0447, 12.691],
    excerpt:
      'Văn hóa · Buôn Ma Thuột. Không gian trưng bày và trải nghiệm văn hóa cà phê, một dấu ấn đặc trưng của Buôn Ma Thuột.',
  },
  {
    id: 'yokdon',
    title: 'Vườn quốc gia Yok Đôn',
    image: 'https://upload.wikimedia.org/wikipedia/commons/8/8b/Yokdon7.JPG',
    href: 'https://www.google.com/maps/dir/?api=1&destination=12.8038,107.6707&travelmode=driving',
    category: 'destination',
    address: 'Xã Krông Na, Huyện Buôn Đôn, Tỉnh Đắk Lắk',
    coordinates: [107.6707, 12.8038],
    excerpt:
      'Thiên nhiên · Buôn Đôn. Khu bảo tồn thiên nhiên có hệ sinh thái rừng khộp đặc trưng, phù hợp cho hoạt động tìm hiểu thiên nhiên.',
  },
];

export const hotels: CatalogItem[] = [
  {
    id: 'the-healing',
    title: 'Khách Sạn The Healing',
    image: `${site}/wp-content/uploads/2022/04/z6695827110210_70cc3388b1236eddf6866aacf8f8c229-900x600.jpg`,
    href: `${site}/hotel/khach-san-the-healing/`,
    category: 'hotel',
  },
  {
    id: 'muong-thanh',
    title: 'Khách sạn Mường Thanh',
    image: `${site}/wp-content/uploads/2022/04/z6695827167696_1436f83cb72302f6715973b61cf4db0f-900x600.jpg`,
    href: `${site}/hotel/khach-san-muong-thanh/`,
    category: 'hotel',
  },
  {
    id: 'sojo',
    title: 'Khách Sạn SOJO',
    image: `${site}/wp-content/uploads/2025/06/z6695827193935_cf4b2411acad651815b739c90e1d34d1-900x600.jpg`,
    href: `${site}/hotel/khach-san-sojo/`,
    category: 'hotel',
  },
  {
    id: 'bazan-xanh',
    title: 'Khách Sạn Bazan Xanh',
    image: `${site}/wp-content/uploads/2025/06/z6695827223972_1edf81db9b80ea86f62bb29cb982c9c7-900x600.jpg`,
    href: `${site}/hotel/khach-san-bazan-xanh/`,
    category: 'hotel',
  },
  {
    id: 'hai-ba-trung',
    title: 'Khách Sạn Hai Bà Trưng',
    image: `${site}/wp-content/uploads/2025/06/z6695827223972_1edf81db9b80ea86f62bb29cb982c9c7-1-900x600.jpg`,
    href: `${site}/hotel/khach-san-hai-ba-trung/`,
    category: 'hotel',
  },
  {
    id: 'elephants',
    title: 'Khách Sạn Elephants',
    image: `${site}/wp-content/uploads/2025/06/z6695827138465_6d3f8d261ac395fd772eb89c86b384a7-900x600.jpg`,
    href: `${site}/hotel/khach-san-elephants/`,
    category: 'hotel',
  },
];

export const tours: CatalogItem[] = [
  {
    id: 'tour-nghi-duong',
    title: 'BUÔN MA THUỘT 1 NGÀY 1 ĐÊM TOUR DU LỊCH NGHỈ DƯỠNG',
    image: `${site}/wp-content/uploads/2022/05/Tour-du-lich-bmt-daklaktourism89-900x600.jpg`,
    href: `${site}/tour/buon-ma-thuot-1ngay-1dem-tour-du-lich-nghi-duong/`,
    category: 'tour',
  },
  {
    id: 'tour-tham-quan',
    title: 'BUÔN MA THUỘT 1 NGÀY TOUR DU LỊCH THAM QUAN',
    image: `${site}/wp-content/uploads/2022/05/Tour-du-lich-daklaktourism-2-1-900x600.jpg`,
    href: `${site}/tour/buon-ma-thuot-1-ngay-tour-du-lich-tham-quan/`,
    category: 'tour',
  },
  {
    id: 'tour-cong-dong',
    title: 'BUÔN MA THUỘT 1 NGÀY TOUR DU LỊCH CỘNG ĐỒNG',
    image: `${site}/wp-content/uploads/2022/05/Tour-du-lich-daklaktourism-1-1-900x600.jpg`,
    href: `${site}/tour/buon-ma-thuot-1-ngay-tour-du-lich-cong-dong/`,
    category: 'tour',
  },
  {
    id: 'tour-nha-trang',
    title: 'BUÔN MA THUỘT – NHA TRANG 3N2Đ: DU LỊCH THAM QUAN VÀ HỘI NGHỊ',
    image: `${site}/wp-content/uploads/2022/05/Tour-du-lich-bmt-daklaktourism8907-900x600.jpg`,
    href: `${site}/tour/buon-ma-thuot-nha-trang-3n2d-du-lich-tham-quan-va-hoi-nghi/`,
    category: 'tour',
  },
  {
    id: 'tour-am-thuc',
    title: 'BUÔN MA THUỘT 1 NGÀY 1 ĐÊM TOUR DU LỊCH ẨM THỰC',
    image: `${site}/wp-content/uploads/2022/05/Tour-du-lich-daklaktourism-4-900x600.jpg`,
    href: `${site}/tour/buon-ma-thuot-1-ngay-1-dem-tour-du-lich-am-thuc/`,
    category: 'tour',
  },
];

export const activities: CatalogItem[] = [
  {
    id: 'trekking-yok-don',
    title: 'Trekking rừng quốc gia Yok Đôn',
    image: `${site}/wp-content/uploads/2022/05/snapedit_1753085288737-1-900x600.jpeg`,
    href: `${site}/activity/trekking-rung-quoc-gia-yok-don/`,
    category: 'activity',
  },
  {
    id: 'cong-chieng',
    title: 'Giao lưu văn hóa cồng chiêng & thưởng thức rượu cần',
    image: `${site}/wp-content/uploads/2022/05/ho-lak-900x600.jpg`,
    href: `${site}/activity/giao-luu-van-hoa-cong-chieng-thuong-thuc-ruou-can/`,
    category: 'activity',
  },
  {
    id: 'buon-lang-e-de',
    title: 'Khám phá buôn làng Ê Đê – Suối nguồn',
    image: `${site}/wp-content/uploads/2022/05/3.5.Co_Thon_-_buon_lang_trong_th-900x600.jpg`,
    href: `${site}/activity/kham-pha-buon-lang-e-de-suoi-nguon/`,
    category: 'activity',
  },
];

export const fallbackCatalog: CatalogItem[] = [
  ...destinations,
  ...hotels,
  ...tours,
  ...activities,
];
