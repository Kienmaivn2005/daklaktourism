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
  `${site}/wp-content/uploads/2025/06/Banner-website-daklaktourism-1200-x-600-px-.png`;

export const destinations: CatalogItem[] = [
  {
    id: 'mui-dien',
    title: 'Mũi Điện',
    image: `${site}/wp-content/uploads/2022/04/z6623781722221_320d389b397787220cb88fc3500910eb-1-1.jpg`,
    href: `${site}/location/diem-den/mui-dien/`,
    category: 'destination',
  },
  {
    id: 'da-lat',
    title: 'Đà Lạt',
    image: `${site}/wp-content/uploads/2022/04/z6623781667526_878264578ef691934a9711b88c1e7a5b-1-1.jpg`,
    href: `${site}/location/diem-den/da-lat/`,
    category: 'destination',
  },
  {
    id: 'ghenh-da-dia',
    title: 'Ghềnh Đá Đĩa',
    image: `${site}/wp-content/uploads/2022/04/z6623781583893_95a5da877c78d959229d773eadcec74f-1-1.jpg`,
    href: `${site}/location/diem-den/ghenh-da-dia/`,
    category: 'destination',
  },
  {
    id: 'mang-den',
    title: 'Măng Đen',
    image: `${site}/wp-content/uploads/2022/04/z6623781694568_4aa520aa9dbaa043c944e39198161583-1-1.jpg`,
    href: `${site}/location/diem-den/mang-den/`,
    category: 'destination',
  },
  {
    id: 'ta-dung',
    title: 'Tà Đùng',
    image: `${site}/wp-content/uploads/2022/04/z6623781613699_19fccabbe1490c82148ecd161f7fff70-1-1.jpg`,
    href: `${site}/location/diem-den/ta-dung/`,
    category: 'destination',
  },
  {
    id: 'thap-nghinh-phong',
    title: 'Tháp Nghinh Phong',
    image: `${site}/wp-content/uploads/2022/04/z6623781560308_7e6ec968c577bee73c95b6563801f78d-1-1.jpg`,
    href: `${site}/location/diem-den/thap-nghinh-phong/`,
    category: 'destination',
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
