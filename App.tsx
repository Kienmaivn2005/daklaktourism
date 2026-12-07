import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { useFonts } from 'expo-font';
import {
  Alert,
  ActivityIndicator,
  Image,
  ImageBackground,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import {
  activities,
  destinations,
  fallbackCatalog,
  heroImage,
  hotels,
  siteUrl,
  type CatalogCategory,
  type CatalogFacet,
  type CatalogItem,
  type SiteLocation,
} from './catalog';
import { fetchLiveCatalog } from './catalog-api';
import {
  askDakLakAI,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  getDestinationSmartInsight,
  haversineKm,
  type AIChatMessage,
  type AIMapPlace,
  type UserCoords,
} from './ai-assistant';

type Screen = 'home' | 'browse' | 'map' | 'search' | 'saved';
type BookingKind = 'tour';
type SortOrder = 'recommended' | 'recent' | 'name-asc' | 'price-asc' | 'price-desc';
type MaterialIconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type MapPlace = {
  id: string;
  name: string;
  category: 'Thiên nhiên' | 'Văn hóa';
  area: string;
  description: string;
  address: string;
  coordinates: [number, number];
  image?: string;
};

const VR360_MAP_URL = 'https://vr360.com.vn/projects/ban-do-so-du-lich-daklak/';

const mapPlaces: MapPlace[] = [
  {
    id: 'center',
    name: 'Quảng trường 10/3',
    category: 'Văn hóa',
    area: 'Buôn Ma Thuột',
    description:
      'Không gian sinh hoạt cộng đồng ở trung tâm Buôn Ma Thuột, thuận tiện để bắt đầu hành trình khám phá thành phố.',
    address: 'Đường Trường Chinh, P. Thắng Lợi, TP. Buôn Ma Thuột, Đắk Lắk',
    coordinates: [108.0476, 12.6829],
  },
  {
    id: 'draynur',
    name: 'Thác Dray Nur',
    category: 'Thiên nhiên',
    area: 'Krông Ana',
    description:
      'Thắng cảnh thác nước nổi bật trên dòng Sêrêpốk, với không gian thiên nhiên đặc trưng của Tây Nguyên.',
    address: 'Xã Ea Na, Huyện Krông Ana, Đắk Lắk',
    coordinates: [107.8897, 12.5419],
    image: 'https://upload.wikimedia.org/wikipedia/commons/9/9b/Draynur_falls.jpg',
  },
  {
    id: 'lak',
    name: 'Hồ Lắk',
    category: 'Thiên nhiên',
    area: 'Liên Sơn, Lắk',
    description:
      'Hồ nước ngọt tự nhiên nổi tiếng, gắn với cảnh quan núi rừng và đời sống văn hóa của cộng đồng địa phương.',
    address: 'Thị trấn Liên Sơn, Huyện Lắk, Đắk Lắk',
    coordinates: [108.18, 12.4225],
    image: 'https://upload.wikimedia.org/wikipedia/commons/9/9a/Lak_Lake.jpg',
  },
  {
    id: 'buondon',
    name: 'Buôn Đôn',
    category: 'Văn hóa',
    area: 'Buôn Đôn',
    description:
      'Vùng đất giàu bản sắc văn hóa các dân tộc Tây Nguyên, gắn với cảnh quan sông Sêrêpốk và du lịch cộng đồng.',
    address: 'Buôn Trí A, Xã Krông Na, Huyện Buôn Đôn, Đắk Lắk',
    coordinates: [107.7911, 12.8802],
  },
  {
    id: 'coffeemuseum',
    name: 'Bảo tàng Thế giới Cà phê',
    category: 'Văn hóa',
    area: 'Buôn Ma Thuột',
    description:
      'Không gian trưng bày và trải nghiệm văn hóa cà phê, một dấu ấn đặc trưng của Buôn Ma Thuột.',
    address: 'Đường Nguyễn Đình Chiểu, P. Tân Lợi, TP. Buôn Ma Thuột, Đắk Lắk',
    coordinates: [108.0447, 12.691],
  },
  {
    id: 'yokdon',
    name: 'Vườn quốc gia Yok Đôn',
    category: 'Thiên nhiên',
    area: 'Buôn Đôn',
    description:
      'Khu bảo tồn thiên nhiên có hệ sinh thái rừng khộp đặc trưng, phù hợp cho hoạt động tìm hiểu thiên nhiên.',
    address: 'Xã Krông Na, Huyện Buôn Đôn, Đắk Lắk',
    coordinates: [107.6707, 12.8038],
  },
];

const categoryLabels: Record<CatalogCategory, string> = {
  destination: 'Điểm đến',
  hotel: 'Khách sạn',
  tour: 'Tour',
  activity: 'Hoạt động',
  service: 'Dịch vụ',
  article: 'Bài viết',
};

const categoryIcons: Record<CatalogCategory, MaterialIconName> = {
  destination: 'map-marker-outline',
  hotel: 'bed-outline',
  tour: 'ticket-confirmation-outline',
  activity: 'hiking',
  service: 'car-outline',
  article: 'newspaper-variant-outline',
};

const experienceCategories: CatalogCategory[] = ['tour', 'activity', 'service'];

const browseCategories: Array<{
  category: CatalogCategory;
  title: string;
  subtitle: string;
}> = [
  {
    category: 'destination',
    title: 'Điểm đến',
    subtitle: 'Khám phá những miền đất đáng nhớ ở Tây Nguyên.',
  },
  {
    category: 'hotel',
    title: 'Khách sạn',
    subtitle: 'Tìm nơi nghỉ phù hợp cho hành trình của bạn.',
  },
  {
    category: 'tour',
    title: 'Tour khám phá',
    subtitle: 'Hành trình bản địa được thiết kế để bạn cảm nhận trọn vẹn Đắk Lắk.',
  },
  {
    category: 'activity',
    title: 'Hoạt động',
    subtitle: 'Trải nghiệm văn hóa, thiên nhiên và nhịp sống bản địa.',
  },
  {
    category: 'service',
    title: 'Dịch vụ du lịch',
    subtitle: 'Xe đưa đón, thuê xe và tiện ích đồng hành cùng chuyến đi.',
  },
  {
    category: 'article',
    title: 'Bài viết',
    subtitle: 'Cẩm nang, kinh nghiệm và câu chuyện khám phá từ website.',
  },
];

const bookingPaths: Record<BookingKind, string> = {
  tour: '/tours/',
};

const travelerServiceLinks: Array<{
  title: string;
  description: string;
  icon: MaterialIconName;
  href: string;
}> = [
  {
    title: 'Khách sạn',
    description: 'Tìm phòng và đặt chỗ',
    icon: 'bed-outline',
    href: `${siteUrl}/luu-tru/khach-san/`,
  },
  {
    title: 'Homestay',
    description: 'Khám phá nơi lưu trú',
    icon: 'home-city-outline',
    href: `${siteUrl}/luu-tru/homestay/`,
  },
  {
    title: 'Thuê xe',
    description: 'Ô tô và xe máy',
    icon: 'car-outline',
    href: `${siteUrl}/dich-vu/cho-thue-o-to-xe-may/`,
  },
  {
    title: 'Đưa đón',
    description: 'Đặt xe đưa đón',
    icon: 'car-arrow-right',
    href: `${siteUrl}/dich-vu/dua-don-du-khach/`,
  },
];

function imageSource(src: string | number) {
  return typeof src === 'string' ? { uri: src } : src;
}

function facetKey(facet: CatalogFacet): string {
  return `${facet.taxonomy}:${facet.slug}`;
}

function itemActionLabel(category: CatalogCategory): string {
  if (category === 'tour') return 'Xem lịch trình';
  if (category === 'service') return 'Xem dịch vụ';
  if (category === 'article') return 'Đọc bài viết';
  return 'Xem chi tiết';
}

function itemDetailActionLabel(category: CatalogCategory, href?: string): string {
  if (category === 'tour') return 'Xem lịch trình và đặt tour';
  if (category === 'service') return 'Xem dịch vụ trên website';
  if (category === 'article') return 'Đọc bài viết trên website';
  if (category === 'destination' && href?.includes('google.com/maps')) {
    return 'Mở chỉ đường Google Maps';
  }
  return 'Xem chi tiết trên website';
}

function renderAiRichText(content: string, isUser: boolean) {
  const parts = content.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <Text
          key={idx}
          style={[
            styles.aiBubbleText,
            isUser && styles.aiBubbleTextUser,
            styles.aiBubbleTextBold,
          ]}
        >
          {part.slice(2, -2)}
        </Text>
      );
    }
    return (
      <Text key={idx} style={[styles.aiBubbleText, isUser && styles.aiBubbleTextUser]}>
        {part}
      </Text>
    );
  });
}

function uniqueFacets(items: CatalogItem[]): CatalogFacet[] {
  const facets = new Map<string, CatalogFacet>();
  for (const item of items) {
    for (const facet of item.facets ?? []) {
      facets.set(facetKey(facet), facet);
    }
  }
  return [...facets.values()].sort((a, b) =>
    a.group.localeCompare(b.group, 'vi') || a.name.localeCompare(b.name, 'vi'),
  );
}

function parseDate(value: string): { day: string; month: string; year: string } | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;

  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return null;
  }

  return { day: day.padStart(2, '0'), month: month.padStart(2, '0'), year };
}

function websiteDate(value: string): string | null {
  const date = parseDate(value);
  return date ? `${date.month}/${date.day}/${date.year}` : null;
}

function websiteDateRange(value: string): string | null {
  const date = parseDate(value);
  return date ? `${date.day}/${date.month}/${date.year} 07:00 am` : null;
}

function dateInputValue(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${date.getFullYear()}`;
}

function dateFieldValue(date: Date): string {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function buildBookingUrl(input: {
  kind: BookingKind;
  locationName: string;
  locationId: number | null;
  startDate: string;
  adults: number;
  facet: CatalogFacet | null;
}): string {
  const params = new URLSearchParams();
  const start = websiteDate(input.startDate);
  const startRange = websiteDateRange(input.startDate);

  if (input.locationName.trim()) {
    params.set('location_name', input.locationName.trim());
  }
  if (input.locationId !== null) {
    params.set('location_id', String(input.locationId));
  }
  if (input.facet) {
    params.set(`taxonomy[${input.facet.taxonomy}]`, String(input.facet.id));
  }
  if (start) params.set('start', start);
  if (startRange) params.set('date', `${startRange}-${startRange}`);
  params.set('adult_number', String(input.adults));

  const query = params.toString();
  return `${siteUrl}${bookingPaths[input.kind]}${query ? `?${query}` : ''}`;
}

export default function App() {
  useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    PlayfairDisplay_700Bold,
  });
  const { width } = useWindowDimensions();
  const isWide = width >= 960;
  const isCompactHeader = width < 400;
  const cardWidth = width >= 1200 ? '23.8%' : width >= 760 ? '31.7%' : '48.3%';
  const [items, setItems] = useState<CatalogItem[]>(fallbackCatalog);
  const [locations, setLocations] = useState<SiteLocation[]>([]);
  const [isLive, setIsLive] = useState(false);
  const [initialSyncComplete, setInitialSyncComplete] = useState(false);

  const [screen, setScreen] = useState<Screen>('home');
  const [category, setCategory] = useState<CatalogCategory>('hotel');
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('daklak_favorites_v1');
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
      } catch {
        return [];
      }
    }
    return [];
  });
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedFacets, setSelectedFacets] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState<SortOrder>('recommended');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minStars, setMinStars] = useState(0);
  const [mapEmbedOpen, setMapEmbedOpen] = useState(false);
  const [mapEmbedError, setMapEmbedError] = useState(false);
  const [mapCategoryFilter, setMapCategoryFilter] = useState<'Tất cả' | 'Thiên nhiên' | 'Văn hóa'>('Tất cả');
  const [selectedMapPlaceId, setSelectedMapPlaceId] = useState<string>('draynur');
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [aiApiKey, setAiApiKey] = useState('');
  const [userCoords, setUserCoords] = useState<UserCoords | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'ready' | 'error'>('idle');
  const [aiMessages, setAiMessages] = useState<AIChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      engine: 'smart-local',
      content:
        'Xin chào! Mình là **Trợ lý AI Du lịch Đắk Lắk**.\nBạn muốn lên lịch trình, tìm tour, khách sạn, đặc sản hay chỉ đường Google Maps đến địa điểm nào?',
      followUps: [
        'Lịch trình 2N1Đ Buôn Ma Thuột',
        'Tìm khách sạn trung tâm',
        'Chỉ đường Thác Dray Nur',
        'Ăn gì ngon ở Đắk Lắk?',
      ],
    },
  ]);
  const aiScrollRef = useRef<ScrollViewInstance>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const lastSyncErrorRef = useRef<string | null>(null);

  useEffect(() => {
    if (width > 720) {
      setInitialSyncComplete(true);
      return;
    }

    let active = true;
    let loading = false;

    const syncCatalog = async () => {
      if (loading) return;
      loading = true;
      try {
        const catalog = await fetchLiveCatalog();
        const syncError = [
          catalog.catalogSyncError,
          catalog.articleSyncError,
        ]
          .filter((error): error is string => error !== null)
          .join('; ') || null;
        if (active && syncError !== lastSyncErrorRef.current) {
          if (syncError) {
            console.error('Không thể đồng bộ đầy đủ catalog WordPress.', syncError);
          }
          lastSyncErrorRef.current = syncError;
        }

        if (active) {
          const articles = catalog.items.filter((item) => item.category === 'article');
          setItems((currentItems) => {
            const currentArticles = currentItems.filter((item) => item.category === 'article');
            const latestArticles = catalog.articleSyncError ? currentArticles : articles;

            if (catalog.catalogSyncError) {
              return [
                ...currentItems.filter((item) => item.category !== 'article'),
                ...latestArticles,
              ];
            }

            return [
              ...destinations,
              ...catalog.items.filter(
                (item) => item.category !== 'article' && item.category !== 'destination',
              ),
              ...latestArticles,
            ];
          });
          if (!catalog.catalogSyncError) {
            setLocations(catalog.locations);
            setIsLive(true);
          }
        }
      } catch (error) {
        if (active) {
          console.error('Không thể tải dữ liệu live từ WordPress.', error);
        }
      } finally {
        loading = false;
        if (active) {
          setInitialSyncComplete(true);
        }
      }
    };

    void syncCatalog();
    const interval = setInterval(() => void syncCatalog(), 5 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [width]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [category, screen]);

  const allFacets = useMemo(() => uniqueFacets(items), [items]);
  const filteredItems = useMemo(() => {
    const source =
      screen === 'saved'
        ? items.filter((item) => favorites.includes(item.id))
        : screen === 'browse'
          ? items.filter((item) => item.category === category)
          : items;
    const normalizedQuery = query.trim().toLocaleLowerCase('vi');
    const selected = new Set(selectedFacets);
    const selectedGroups = [...new Set(
      selectedFacets.map((value) => value.slice(0, value.indexOf(':'))),
    )];
    const min = minPrice.trim() ? Number(minPrice) : null;
    const max = maxPrice.trim() ? Number(maxPrice) : null;

    const result = source.filter((item) => {
      if (normalizedQuery) {
        const searchable = [
          item.title,
          item.excerpt ?? '',
          ...(item.facets ?? []).map((facet) => facet.name),
        ]
          .join(' ')
          .toLocaleLowerCase('vi');
        if (!searchable.includes(normalizedQuery)) return false;
      }

      const facets = item.facets ?? [];
      if (
        !selectedGroups.every((group) =>
          facets.some(
            (facet) =>
              facet.taxonomy === group && selected.has(facetKey(facet)),
          ),
        )
      ) {
        return false;
      }
      if (min !== null && (!Number.isFinite(min) || item.price === undefined || item.price < min)) {
        return false;
      }
      if (max !== null && (!Number.isFinite(max) || item.price === undefined || item.price > max)) {
        return false;
      }
      if (minStars > 0 && (item.stars ?? 0) < minStars) return false;
      return true;
    });

    return result.sort((a, b) => {
      if (sortOrder === 'name-asc') return a.title.localeCompare(b.title, 'vi');
      if (sortOrder === 'price-asc') return (a.price ?? Infinity) - (b.price ?? Infinity);
      if (sortOrder === 'price-desc') return (b.price ?? -Infinity) - (a.price ?? -Infinity);
      if (sortOrder === 'recent') {
        return Date.parse(b.updatedAt ?? '') - Date.parse(a.updatedAt ?? '');
      }
      return 0;
    });
  }, [
    category,
    favorites,
    items,
    maxPrice,
    minPrice,
    minStars,
    query,
    screen,
    selectedFacets,
    sortOrder,
  ]);

  const filterCount =
    selectedFacets.length +
    Number(Boolean(minPrice.trim())) +
    Number(Boolean(maxPrice.trim())) +
    Number(minStars > 0);

  const openCategory = (nextCategory: CatalogCategory) => {
    setCategory(nextCategory);
    setScreen('browse');
    setQuery('');
    clearFilters();
  };

  const clearFilters = () => {
    setSelectedFacets([]);
    setMinPrice('');
    setMaxPrice('');
    setMinStars(0);
    setSortOrder('recommended');
  };

  const toggleFacet = (facet: CatalogFacet) => {
    const key = facetKey(facet);
    setSelectedFacets((current) =>
      current.includes(key)
        ? current.filter((value) => value !== key)
        : [...current, key],
    );
  };

  const toggleFavorite = (itemId: string) => {
    setFavorites((current) => {
      const next = current.includes(itemId)
        ? current.filter((id) => id !== itemId)
        : [...current, itemId];
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('daklak_favorites_v1', JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
      }
      return next;
    });
  };

  const openWebsite = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Không mở được liên kết', 'Hãy kiểm tra kết nối mạng rồi thử lại.');
    }
  };

  const requestUserLocation = (onReady?: (coords: UserCoords) => void) => {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || !('geolocation' in nav)) {
      setGpsStatus('error');
      return;
    }
    setGpsStatus('locating');
    nav.geolocation.getCurrentPosition(
      (pos) => {
        const coords: UserCoords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setUserCoords(coords);
        setGpsStatus('ready');
        onReady?.(coords);
      },
      () => {
        setGpsStatus('error');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const openDirectionsTo = (destLat: number, destLng: number) => {
    if (userCoords) {
      void openWebsite(buildGoogleMapsDirectionsUrl(destLat, destLng, userCoords));
      return;
    }
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (nav && 'geolocation' in nav) {
      setGpsStatus('locating');
      nav.geolocation.getCurrentPosition(
        (pos) => {
          const coords: UserCoords = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          };
          setUserCoords(coords);
          setGpsStatus('ready');
          void openWebsite(buildGoogleMapsDirectionsUrl(destLat, destLng, coords));
        },
        () => {
          setGpsStatus('error');
          void openWebsite(buildGoogleMapsDirectionsUrl(destLat, destLng, null));
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 },
      );
      return;
    }
    void openWebsite(buildGoogleMapsDirectionsUrl(destLat, destLng, null));
  };

  useEffect(() => {
    if (
      gpsStatus === 'idle' &&
      (selectedItem?.category === 'destination' ||
        screen === 'map' ||
        (screen === 'browse' && category === 'destination'))
    ) {
      requestUserLocation();
    }
  }, [selectedItem, screen, category, gpsStatus]);

  const sendAiMessage = async (textOverride?: string) => {
    const text = (textOverride ?? aiInput).trim();
    if (!text || aiLoading) return;

    const userMsg: AIChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
    };

    const nextHistory = [...aiMessages, userMsg];
    setAiMessages(nextHistory);
    if (!textOverride) setAiInput('');
    setAiLoading(true);

    setTimeout(() => {
      aiScrollRef.current?.scrollToEnd({ animated: true });
    }, 60);

    try {
      const result = await askDakLakAI({
        messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        items,
        mapPlaces: mapPlaces as AIMapPlace[],
        customApiKey: aiApiKey,
      });

      const assistantMsg: AIChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: result.reply,
        recommendedItems: result.recommendedItems,
        recommendedMapPlaces: result.recommendedMapPlaces,
        followUps: result.followUps,
        engine: result.engine,
      };
      setAiMessages((prev) => [...prev, assistantMsg]);
    } finally {
      setAiLoading(false);
      setTimeout(() => {
        aiScrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const renderCards = (
    list: CatalogItem[],
    compact = false,
    emptyMessage?: string,
  ) => {
    if (list.length === 0) {
      if (!initialSyncComplete) {
        return (
          <View style={styles.loadingState}>
            <ActivityIndicator size="small" color="#315e49" />
            <Text style={styles.loadingText}>Đang tải nội dung từ website...</Text>
          </View>
        );
      }

      return (
        <EmptyState
          title="Chưa có nội dung phù hợp"
          message={
            emptyMessage ??
            (screen === 'browse' && category === 'article'
              ? 'Chưa có bài viết công khai trên WordPress.'
              : isLive
                ? 'Thử đổi từ khóa hoặc bỏ bớt bộ lọc để xem thêm kết quả.'
                : 'Danh sách sẽ được đồng bộ từ website sau khi bật API WordPress.')
          }
          onClear={clearFilters}
        />
      );
    }

    if (compact) {
      return (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalCards}
        >
          {list.map((item) => (
            <CatalogCard
              key={item.id}
              item={item}
              width={Math.min(width * 0.84, 360)}
              isSaved={favorites.includes(item.id)}
              onPress={() => setSelectedItem(item)}
              onToggleSaved={() => toggleFavorite(item.id)}
              onBook={() => void openWebsite(item.href)}
            />
          ))}
        </ScrollView>
      );
    }

    return (
      <View style={styles.grid}>
        {list.map((item) => (
          <CatalogCard
            key={item.id}
            item={item}
            width={item.category === 'tour' ? '100%' : cardWidth}
            isSaved={favorites.includes(item.id)}
            onPress={() => setSelectedItem(item)}
            onToggleSaved={() => toggleFavorite(item.id)}
            onBook={() => void openWebsite(item.href)}
          />
        ))}
      </View>
    );
  };

  const serviceItems = items
    .filter((item) => item.category === 'service')
    .slice(0, 8);
  const articleItems = items
    .filter((item) => item.category === 'article')
    .slice(0, 8);

  const renderHome = () => (
    <>
      <ImageBackground
        source={{ uri: heroImage }}
        style={[styles.hero, { height: width >= 600 ? 410 : 360 }]}
        imageStyle={styles.heroImage}
        resizeMode="cover"
      >
        <View style={[styles.heroShade, width < 760 && styles.heroShadeMobile]}>
          <View style={[styles.heroCopy, width < 760 && styles.heroCopyMobile]}>
            <Text style={styles.heroEyebrow}>BUÔN MA THUỘT · ĐẮK LẮK</Text>
            <Text
              style={[
                styles.heroTitle,
                width < 400 && styles.heroTitleCompact,
                isWide && styles.heroTitleWide,
              ]}
            >
              Chạm vào{"\n"}đại ngàn.
            </Text>
            <Text style={styles.heroSubtitle}>
              Cà phê thơm, rừng xanh và những hành trình mang chất Tây Nguyên.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => openCategory('tour')}
              style={({ pressed }) => [styles.heroButton, pressed && styles.pressed]}
            >
              <Text style={styles.heroButtonText}>Chọn tour của bạn</Text>
              <Text style={styles.heroButtonArrow}>→</Text>
            </Pressable>
          </View>
          {width >= 760 && (
            <View style={styles.heroStamp}>
              <Text style={styles.heroStampTop}>ĐẮK LẮK</Text>
              <Text style={styles.heroStampBottom}>Đại ngàn Tây Nguyên</Text>
            </View>
          )}
        </View>
      </ImageBackground>

      <View style={styles.bookingWrap}>
        <BookingSearch
          locations={locations}
          facets={allFacets.filter((facet) =>
            items.some(
              (item) =>
                item.category === 'tour' &&
                (item.facets ?? []).some((value) => facetKey(value) === facetKey(facet)),
            ),
          )}
          fallbackLocations={destinations.map((item) => ({
            id: 0,
            name: item.title,
            slug: item.id,
          }))}
          onSearch={(url) => void openWebsite(url)}
        />
        <TravelerServiceLinks onOpen={(url) => void openWebsite(url)} />
      </View>

      <View style={styles.trustRow}>
        <View style={styles.trustItem}>
          <Text style={styles.trustIcon}>✦</Text>
          <Text style={styles.trustText}>Tour bản địa</Text>
        </View>
        <View style={styles.trustItem}>
          <Text style={styles.trustIcon}>✓</Text>
          <Text style={styles.trustText}>Đặt chính thức</Text>
        </View>
        <View style={styles.trustItem}>
          <Text style={styles.trustIcon}>☎</Text>
          <Text style={styles.trustText}>Tư vấn nhanh</Text>
        </View>
      </View>

      <SectionHeading
        title="Tour được yêu thích"
        subtitle="Hành trình thật, đặt chỗ trực tiếp trên website chính thức."
        action="Tất cả tour"
        onAction={() => openCategory('tour')}
      />
      {renderCards(items.filter((item) => item.category === 'tour').slice(0, 8), true)}

      <View style={styles.discoverBlock}>
        <Text style={styles.discoverEyebrow}>ĐI THEO CÁCH CỦA BẠN</Text>
        <Text style={styles.discoverTitle}>Khám phá thêm</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryChips}
        >
          {browseCategories.map((entry) => (
            <CategoryChip
              key={entry.category}
              icon={categoryIcons[entry.category]}
              title={entry.category === 'activity' ? 'Trải nghiệm' : entry.title}
              count={items.filter((item) => item.category === entry.category).length}
              onPress={() => openCategory(entry.category)}
            />
          ))}
        </ScrollView>
      </View>

      <SectionHeading
        title="Điểm đến nổi bật"
        subtitle="Bắt đầu từ những nơi làm nên nét riêng của vùng đất này."
        action="Xem tất cả"
        onAction={() => openCategory('destination')}
      />
      {renderCards(items.filter((item) => item.category === 'destination').slice(0, 8), true)}

      <SectionHeading
        title="Trải nghiệm bản địa"
        subtitle="Văn hóa, thiên nhiên và nhịp sống Tây Nguyên."
        action="Xem trải nghiệm"
        onAction={() => openCategory('activity')}
      />
      {renderCards(items.filter((item) => item.category === 'activity').slice(0, 8), true)}

      {serviceItems.length > 0 ? (
        <>
          <SectionHeading
            title="Dịch vụ đồng hành"
            subtitle="Xe, lưu trú và tiện ích cho chuyến đi trọn vẹn."
            action="Xem dịch vụ"
            onAction={() => openCategory('service')}
          />
          {renderCards(serviceItems, true)}
        </>
      ) : (
        <>
          <SectionHeading
            title="Cẩm nang & bài viết"
            subtitle="Kinh nghiệm, điểm đến và câu chuyện mới nhất."
            action="Tất cả bài viết"
            onAction={() => openCategory('article')}
          />
          {renderCards(articleItems, true)}
        </>
      )}

      <SectionHeading
        title="Nghỉ ngơi thật trọn vẹn"
        subtitle="Chọn nơi lưu trú phù hợp cho chuyến đi."
        action="Tất cả khách sạn"
        onAction={() => openCategory('hotel')}
      />
      {renderCards(items.filter((item) => item.category === 'hotel').slice(0, 8), true)}

      {serviceItems.length > 0 &&
        (isLive || articleItems.length > 0) && (
          <>
            <SectionHeading
              title="Cẩm nang & bài viết"
              subtitle="Kinh nghiệm, điểm đến và câu chuyện mới nhất."
              action="Tất cả bài viết"
              onAction={() => openCategory('article')}
            />
            {renderCards(articleItems, true)}
          </>
        )}
    </>
  );

  const renderListing = () => {
    const heading =
      screen === 'saved'
        ? { title: 'Đã lưu', subtitle: 'Danh sách hành trình bạn muốn xem lại.' }
        : screen === 'search'
          ? {
              title: query.trim() ? `Kết quả “${query.trim()}”` : 'Khám phá',
              subtitle: 'Tìm trong điểm đến, khách sạn, tour và hoạt động.',
            }
          : browseCategories.find((entry) => entry.category === category) ?? {
              title: 'Khám phá',
              subtitle: '',
            };

    return (
      <>
        <View style={styles.listingHeader}>
          <Text style={styles.eyebrow}>LÊN LỊCH TRÌNH</Text>
          <Text style={styles.pageTitle}>{heading.title}</Text>
          <Text style={styles.pageSubtitle}>{heading.subtitle}</Text>
        </View>

        {screen === 'browse' && experienceCategories.includes(category) && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.experienceTabs}
          >
            {experienceCategories.map((entryCategory) => {
              const entry = browseCategories.find(
                (value) => value.category === entryCategory,
              );
              if (!entry) return null;

              return (
                <Pressable
                  key={entryCategory}
                  accessibilityRole="button"
                  accessibilityState={{ selected: category === entryCategory }}
                  onPress={() => openCategory(entryCategory)}
                  style={[
                    styles.experienceTab,
                    category === entryCategory && styles.experienceTabActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.experienceTabText,
                      category === entryCategory && styles.experienceTabTextActive,
                    ]}
                  >
                    {entry.title}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.listingTools}>
          <SearchInput
            value={query}
            onChangeText={setQuery}
            placeholder={
              screen === 'browse' && category === 'service'
                ? 'Tìm xe, đưa đón, dịch vụ du lịch...'
                : screen === 'browse' && category === 'tour'
                  ? 'Tìm tour, hành trình, điểm khởi hành...'
                  : screen === 'browse' && category === 'article'
                    ? 'Tìm bài viết, cẩm nang du lịch...'
                  : 'Tìm tên địa điểm, khách sạn, tour...'
            }
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mở bộ lọc"
            onPress={() => setFilterOpen(true)}
            style={({ pressed }) => [styles.filterButton, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons
              name="tune-variant"
              size={18}
              color="#315e49"
              style={styles.filterButtonIcon}
            />
            <Text style={styles.filterButtonText}>Lọc & sắp xếp</Text>
            {filterCount > 0 && (
              <View style={styles.filterCount}>
                <Text style={styles.filterCountText}>{filterCount}</Text>
              </View>
            )}
          </Pressable>
        </View>

        <View style={styles.resultMeta}>
          <Text style={styles.resultCount}>
            {filteredItems.length} kết quả
          </Text>
          <Text style={styles.resultSort}>
            {sortLabel(sortOrder)}
          </Text>
        </View>

        {screen === 'browse' && category === 'destination' && (() => {
          const destsWithCoords = filteredItems.filter((it) => it.coordinates);
          const nearest =
            userCoords && destsWithCoords.length > 0
              ? [...destsWithCoords].sort(
                  (a, b) =>
                    haversineKm(
                      userCoords.latitude,
                      userCoords.longitude,
                      a.coordinates![1],
                      a.coordinates![0],
                    ) -
                    haversineKm(
                      userCoords.latitude,
                      userCoords.longitude,
                      b.coordinates![1],
                      b.coordinates![0],
                    ),
                )[0]
              : destsWithCoords[0];
          const nearestInsight = nearest
            ? getDestinationSmartInsight(nearest.id, nearest.coordinates, userCoords)
            : null;

          return (
            <View style={styles.destInlineBanner}>
              <View style={styles.destInlineTop}>
                <View style={styles.destInlineBadge}>
                  <MaterialCommunityIcons name="creation" size={14} color="#082c3a" />
                  <Text style={styles.destInlineBadgeText}>TRỢ LÝ AI DẪN ĐƯỜNG TRỰC TIẾP</Text>
                </View>
                {gpsStatus === 'locating' ? (
                  <Text style={styles.destInlineStatus}>Đang định vị GPS...</Text>
                ) : userCoords ? (
                  <Text style={styles.destInlineStatus}>GPS đã sẵn sàng</Text>
                ) : (
                  <Pressable onPress={() => requestUserLocation()}>
                    <Text style={styles.destInlineGpsBtn}>Bật GPS của tôi →</Text>
                  </Pressable>
                )}
              </View>

              {nearest && (
                <Text style={styles.destInlineSummary}>
                  {nearestInsight?.distanceText
                    ? `Gần bạn nhất: ${nearest.title} (${nearestInsight.distanceText} · ~${nearestInsight.etaText})`
                    : `Chọn bất kỳ điểm đến bên dưới để xem bản đồ dẫn đường trực tiếp và tư vấn AI.`}
                </Text>
              )}

              <View style={styles.destInlineActions}>
                {nearest && (
                  <Pressable
                    onPress={() => setSelectedItem(nearest)}
                    style={({ pressed }) => [styles.destInlinePrimaryBtn, pressed && styles.pressed]}
                  >
                    <MaterialCommunityIcons name="map-marker-path" size={15} color="#ffffff" />
                    <Text style={styles.destInlinePrimaryText}>
                      {userCoords ? `Xem đường tới ${nearest.title}` : 'Mở bản đồ trực tiếp'}
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => {
                    setAiOpen(true);
                    void sendAiMessage('Gợi ý lộ trình đi qua các điểm đến Đắk Lắk tối ưu nhất');
                  }}
                  style={({ pressed }) => [styles.destInlineAiBtn, pressed && styles.pressed]}
                >
                  <MaterialCommunityIcons name="creation" size={15} color="#082c3a" />
                  <Text style={styles.destInlineAiText}>Hỏi AI lộ trình</Text>
                </Pressable>
              </View>
            </View>
          );
        })()}

        {renderCards(filteredItems)}
      </>
    );
  };

  const openInteractiveMap = () => {
    if (Platform.OS === 'web') {
      setMapEmbedError(false);
      setMapEmbedOpen(true);
      return;
    }
    void openWebsite(VR360_MAP_URL);
  };

  const renderMap = () => {
    const filteredMapPlaces =
      mapCategoryFilter === 'Tất cả'
        ? mapPlaces
        : mapPlaces.filter((place) => place.category === mapCategoryFilter);
    const activePlace =
      filteredMapPlaces.find((place) => place.id === selectedMapPlaceId) ??
      filteredMapPlaces[0] ??
      mapPlaces[0];

    return (
      <View style={styles.mapScreenWrap}>
        <View style={styles.mapWelcomeCard}>
          <View style={styles.mapWelcomeGlowTop} />
          <View style={styles.mapWelcomeGlowBottom} />

          <View style={styles.mapWelcomeTopbar}>
            <Text style={styles.mapWelcomeBrand}>DAKLAK TOURISM</Text>
            <Text style={styles.mapWelcomeTag}>EXPLORE · EXPERIENCE · CONNECT</Text>
          </View>

          <View style={styles.mapEyebrowRow}>
            <View style={styles.mapEyebrowLine} />
            <Text style={styles.mapEyebrowText}>HÀNH TRÌNH KHÁM PHÁ TÂY NGUYÊN</Text>
          </View>

          <Text style={styles.mapWelcomeTitle}>
            Chạm vào vẻ đẹp{'\n'}
            <Text style={styles.mapWelcomeTitleAccent}>Đắk Lắk</Text>
          </Text>

          <Text style={styles.mapWelcomeCopy}>
            Khám phá những điểm đến thiên nhiên, văn hóa và dấu ấn đặc trưng của vùng đất Tây Nguyên qua bản đồ du lịch tương tác.
          </Text>

          <View style={styles.mapVisualStage}>
            <View style={styles.mapOrbitOuter} />
            <View style={styles.mapOrbitInner} />
            <View style={styles.mapGlobe}>
              <View style={styles.mapGlobeContinentOne} />
              <View style={styles.mapGlobeContinentTwo} />
              <View style={styles.mapGlobeHighlight} />
            </View>

            <View style={[styles.mapFloatingCard, styles.mapFloatingCardTop]}>
              <Image
                source={{ uri: mapPlaces[1].image }}
                style={styles.mapFloatingThumb}
                resizeMode="cover"
              />
              <View style={styles.mapFloatingCopy}>
                <Text style={styles.mapFloatingLabel}>THIÊN NHIÊN</Text>
                <Text style={styles.mapFloatingTitle}>Thác Dray Nur</Text>
              </View>
            </View>

            <View style={[styles.mapFloatingCard, styles.mapFloatingCardBottom]}>
              <Image
                source={{ uri: mapPlaces[2].image }}
                style={styles.mapFloatingThumb}
                resizeMode="cover"
              />
              <View style={styles.mapFloatingCopy}>
                <Text style={styles.mapFloatingLabel}>KHÁM PHÁ</Text>
                <Text style={styles.mapFloatingTitle}>Hồ Lắk</Text>
              </View>
            </View>

            <Text style={styles.mapCoordinateStamp}>
              12°40&apos;00&quot;N{'\n'}108°02&apos;00&quot;E
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Khám phá ngay bản đồ 3D Đắk Lắk"
            onPress={openInteractiveMap}
            style={({ pressed }) => [styles.mapStartButton, pressed && styles.pressed]}
          >
            <Text style={styles.mapStartButtonText}>Khám phá ngay</Text>
            <View style={styles.mapStartButtonArrow}>
              <Text style={styles.mapStartButtonArrowText}>→</Text>
            </View>
          </Pressable>

          <View style={styles.mapMetaRow}>
            <Text style={styles.mapMetaText}>06 ĐIỂM ĐẾN GỢI Ý</Text>
            <View style={styles.mapMetaLine} />
            <Text style={styles.mapMetaText}>BẢN ĐỒ TƯƠNG TÁC 3D</Text>
          </View>
        </View>

        <View style={styles.mapExplorerCard}>
          <View style={styles.mapExplorerHeader}>
            <View>
              <Text style={styles.mapExplorerKicker}>BẢN ĐỒ SỐ DU LỊCH</Text>
              <Text style={styles.mapExplorerTitle}>Điểm đến gợi ý tại Đắk Lắk</Text>
            </View>
            <Pressable
              accessibilityRole="link"
              onPress={() => void openWebsite(VR360_MAP_URL)}
              style={({ pressed }) => [styles.mapExternalChip, pressed && styles.pressed]}
            >
              <Text style={styles.mapExternalChipText}>VR360 ↗</Text>
            </Pressable>
          </View>

          <View style={styles.mapFilterRow}>
            {(['Tất cả', 'Thiên nhiên', 'Văn hóa'] as const).map((filterLabel) => {
              const active = mapCategoryFilter === filterLabel;
              return (
                <Pressable
                  key={filterLabel}
                  accessibilityRole="button"
                  onPress={() => setMapCategoryFilter(filterLabel)}
                  style={[styles.mapFilterPill, active && styles.mapFilterPillActive]}
                >
                  <Text
                    style={[
                      styles.mapFilterPillText,
                      active && styles.mapFilterPillTextActive,
                    ]}
                  >
                    {filterLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.mapPlaceList}>
            {filteredMapPlaces.map((place, index) => {
              const active = activePlace.id === place.id;
              return (
                <Pressable
                  key={place.id}
                  accessibilityRole="button"
                  onPress={() => setSelectedMapPlaceId(place.id)}
                  style={({ pressed }) => [
                    styles.mapPlaceRow,
                    active && styles.mapPlaceRowActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[
                      styles.mapPlaceIndex,
                      active && styles.mapPlaceIndexActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.mapPlaceIndexText,
                        active && styles.mapPlaceIndexTextActive,
                      ]}
                    >
                      0{index + 1}
                    </Text>
                  </View>
                  <View style={styles.mapPlaceCopy}>
                    <Text style={styles.mapPlaceMeta}>
                      {place.category.toUpperCase()} · {place.area.toUpperCase()}
                    </Text>
                    <Text style={styles.mapPlaceName}>{place.name}</Text>
                  </View>
                  <Text style={styles.mapPlaceArrow}>{active ? '●' : '›'}</Text>
                </Pressable>
              );
            })}
          </View>

          {activePlace && (
            <View style={styles.mapSelectedCard}>
              <View style={styles.mapSelectedTop}>
                <Text style={styles.mapSelectedBadge}>
                  {activePlace.category} · {activePlace.area}
                </Text>
                <Text style={styles.mapSelectedCoords}>
                  {activePlace.coordinates[1].toFixed(4)}°N,{' '}
                  {activePlace.coordinates[0].toFixed(4)}°E
                </Text>
              </View>
              <Text style={styles.mapSelectedName}>{activePlace.name}</Text>
              <Text style={styles.mapSelectedAddress}>{activePlace.address}</Text>
              <Text style={styles.mapSelectedDesc}>{activePlace.description}</Text>

              <View style={styles.mapSelectedActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={openInteractiveMap}
                  style={({ pressed }) => [styles.mapActionPrimary, pressed && styles.pressed]}
                >
                  <MaterialCommunityIcons name="cube-scan" size={16} color="#082c3a" />
                  <Text style={styles.mapActionPrimaryText}>Mở bản đồ 3D VR360</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="link"
                  onPress={() =>
                    openDirectionsTo(
                      activePlace.coordinates[1],
                      activePlace.coordinates[0],
                    )
                  }
                  style={({ pressed }) => [styles.mapActionSecondary, pressed && styles.pressed]}
                >
                  <MaterialCommunityIcons name="navigation-variant-outline" size={16} color="#176f68" />
                  <Text style={styles.mapActionSecondaryText}>Dẫn đường Maps ↗</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </View>
    );
  };

  if (width > 720) {
    return (
      <SafeAreaView style={styles.mobileOnlyScreen}>
        <StatusBar barStyle="dark-content" />
        <Image
          source={require('./assets/brand-logo.png')}
          style={styles.mobileOnlyLogo}
          resizeMode="contain"
        />
        <Text style={styles.mobileOnlyIcon}>✦</Text>
        <Text style={styles.mobileOnlyTitle}>Đắk Lắk trong tầm tay</Text>
        <Text style={styles.mobileOnlyCopy}>
          Ứng dụng được thiết kế dành riêng cho điện thoại. Hãy mở trang này trên iPhone
          hoặc Android để khám phá và đặt tour.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.appFrame}>
        <View style={[styles.header, isCompactHeader && styles.headerCompact]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Về trang chủ"
            onPress={() => setScreen('home')}
            style={[styles.brand, isCompactHeader && styles.brandCompact]}
          >
            <Image
              source={require('./assets/brand-logo.png')}
              style={[styles.logo, isCompactHeader && styles.logoCompact]}
              resizeMode="contain"
            />
          </Pressable>

          {isWide && (
            <View style={styles.desktopNav}>
              <HeaderLink label="Trang chủ" active={screen === 'home'} onPress={() => setScreen('home')} />
              <HeaderLink label="Điểm đến" active={screen === 'browse' && category === 'destination'} onPress={() => openCategory('destination')} />
              <HeaderLink label="Bản đồ số" active={screen === 'map'} onPress={() => setScreen('map')} />
              <HeaderLink label="Lưu trú" active={screen === 'browse' && category === 'hotel'} onPress={() => openCategory('hotel')} />
              <HeaderLink label="Tours" active={screen === 'browse' && category === 'tour'} onPress={() => openCategory('tour')} />
              <HeaderLink label="Dịch vụ" active={screen === 'browse' && category === 'service'} onPress={() => openCategory('service')} />
              <HeaderLink label="Bài viết" active={screen === 'browse' && category === 'article'} onPress={() => openCategory('article')} />
            </View>
          )}

          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Gọi hotline Đắk Lắk Tourism"
            onPress={() => void openWebsite('tel:+84819006081')}
            style={[styles.hotline, isCompactHeader && styles.hotlineCompact]}
          >
            <MaterialCommunityIcons name="phone-outline" size={16} color="#99412f" />
            <Text style={[styles.hotlineText, isCompactHeader && styles.hotlineTextCompact]}>
              081 900 6081
            </Text>
          </Pressable>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            isWide && styles.scrollContentWide,
            !isWide && styles.scrollContentMobile,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {screen === 'home' ? renderHome() : screen === 'map' ? renderMap() : renderListing()}
          <View style={styles.footer}>
            <Image
              source={{
                uri: `${siteUrl}/wp-content/uploads/2025/06/thequocte.gif`,
              }}
              style={styles.footerPaymentLogos}
              resizeMode="contain"
              accessible
              accessibilityLabel="Các phương thức thanh toán được chấp nhận"
            />
            <Text style={styles.footerBrand}>DAKLAK TOURISM</Text>
            <Text style={styles.footerText}>
              03 Lê Duẩn, phường Buôn Ma Thuột, tỉnh Đắk Lắk
            </Text>
            <Text style={styles.footerText}>
              ĐT: 08 1900 6081 – Fax: 08 1900 6081.
            </Text>
            <Text style={[styles.footerText, styles.footerLegal]}>
              Số đăng ký kinh doanh: 6001687474 do Sở tài chính tỉnh Đắk Lắk
              cấp/thay đổi lần thứ 2, ngày 16/09/2026
            </Text>
            <Text style={styles.footerText}>
              Giấy phép kinh doanh Dịch vụ Lữ hành Quốc tế: Đang cập nhật…
            </Text>
            <Text style={[styles.footerText, styles.footerCopyright]}>
              ® Ghi rõ nguồn “
              <Text style={styles.footerSource}>DAKLAKTOURISM.COM</Text>
              ” khi sử dụng lại thông tin từ website này.
            </Text>
          </View>
        </ScrollView>

        {!isWide && (
          <View style={styles.bottomNavigation}>
            <NavigationButton
              icon={screen === 'home' ? 'compass' : 'compass-outline'}
              label="Khám phá"
              active={screen === 'home'}
              onPress={() => setScreen('home')}
            />
            <NavigationButton
              icon={screen === 'browse' && category === 'tour' ? 'ticket-confirmation' : 'ticket-confirmation-outline'}
              label="Đặt tour"
              active={screen === 'browse' && category === 'tour'}
              onPress={() => openCategory('tour')}
            />
            <NavigationButton
              icon={screen === 'browse' && category === 'destination' ? 'map-marker' : 'map-marker-outline'}
              label="Điểm đến"
              active={screen === 'browse' && category === 'destination'}
              onPress={() => openCategory('destination')}
            />
            <NavigationButton
              icon={screen === 'map' ? 'map' : 'map-outline'}
              label="Bản đồ số"
              active={screen === 'map'}
              onPress={() => setScreen('map')}
            />
            <NavigationButton
              icon={screen === 'saved' ? 'heart' : 'heart-outline'}
              label="Đã lưu"
              active={screen === 'saved'}
              onPress={() => setScreen('saved')}
            />
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mở Trợ lý AI Du lịch Đắk Lắk"
          onPress={() => setAiOpen(true)}
          style={({ pressed }) => [
            styles.aiFab,
            isWide && styles.aiFabWide,
            pressed && styles.pressed,
          ]}
        >
          <MaterialCommunityIcons name="creation" size={18} color="#082c3a" />
          <Text style={styles.aiFabText}>Hỏi AI</Text>
        </Pressable>
      </View>

      <Modal
        visible={aiOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAiOpen(false)}
      >
        <View style={styles.aiModalOverlay}>
          <View style={[styles.aiModalSheet, isWide && styles.aiModalSheetWide]}>
            <View style={styles.aiHeader}>
              <View style={styles.aiHeaderLeft}>
                <View style={styles.aiAvatar}>
                  <MaterialCommunityIcons name="creation" size={18} color="#082c3a" />
                </View>
                <View>
                  <Text style={styles.aiHeaderTitle}>Trợ lý AI Đắk Lắk</Text>
                  <Text style={styles.aiHeaderSub}>
                    {aiMessages[aiMessages.length - 1]?.engine === 'gemini' || aiApiKey.trim()
                      ? 'Powered by Gemini AI · Dữ liệu trực tiếp'
                      : 'DakLak Smart AI · Dữ liệu trực tiếp'}
                  </Text>
                </View>
              </View>
              <View style={styles.aiHeaderActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Làm mới hội thoại AI"
                  onPress={() =>
                    setAiMessages((prev) => (prev.length > 0 ? [prev[0]] : prev))
                  }
                  style={({ pressed }) => [styles.aiIconBtn, pressed && styles.pressed]}
                >
                  <MaterialCommunityIcons name="refresh" size={18} color="#d6f0eb" />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cài đặt API Key"
                  onPress={() => setAiSettingsOpen((prev) => !prev)}
                  style={({ pressed }) => [styles.aiIconBtn, pressed && styles.pressed]}
                >
                  <MaterialCommunityIcons name="cog-outline" size={18} color="#d6f0eb" />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Đóng trợ lý AI"
                  onPress={() => setAiOpen(false)}
                  style={({ pressed }) => [styles.aiIconBtn, pressed && styles.pressed]}
                >
                  <MaterialCommunityIcons name="close" size={18} color="#d6f0eb" />
                </Pressable>
              </View>
            </View>

            {aiSettingsOpen && (
              <View style={styles.aiSettingsBox}>
                <Text style={styles.aiSettingsLabel}>
                  Gemini API Key (tùy chọn — nếu Vercel chưa gắn biến GEMINI_API_KEY):
                </Text>
                <TextInput
                  value={aiApiKey}
                  onChangeText={setAiApiKey}
                  placeholder="AIza..."
                  placeholderTextColor="#789299"
                  secureTextEntry
                  style={styles.aiSettingsInput}
                />
              </View>
            )}

            <ScrollView
              ref={aiScrollRef}
              style={styles.aiMessagesScroll}
              contentContainerStyle={styles.aiMessagesContent}
            >
              {aiMessages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <View key={msg.id} style={styles.aiMessageGroup}>
                    <View style={[styles.aiBubble, isUser ? styles.aiBubbleUser : styles.aiBubbleBot]}>
                      <Text style={[styles.aiBubbleText, isUser && styles.aiBubbleTextUser]}>
                        {renderAiRichText(msg.content, isUser)}
                      </Text>
                    </View>

                    {!isUser && msg.recommendedItems && msg.recommendedItems.length > 0 && (
                      <View style={styles.aiRecList}>
                        {msg.recommendedItems.map((item) => (
                          <Pressable
                            key={item.id}
                            onPress={() => {
                              setAiOpen(false);
                              setSelectedItem(item);
                            }}
                            style={({ pressed }) => [styles.aiRecCard, pressed && styles.pressed]}
                          >
                            <Image source={imageSource(item.image)} style={styles.aiRecImage} />
                            <View style={styles.aiRecCopy}>
                              <Text style={styles.aiRecCat}>
                                {categoryLabels[item.category].toUpperCase()}
                              </Text>
                              <Text style={styles.aiRecTitle} numberOfLines={2}>
                                {item.title}
                              </Text>
                              {item.price ? (
                                <Text style={styles.aiRecPrice}>{formatPrice(item.price)}</Text>
                              ) : null}
                            </View>
                            <MaterialCommunityIcons name="chevron-right" size={18} color="#176f68" />
                          </Pressable>
                        ))}
                      </View>
                    )}

                    {!isUser && msg.recommendedMapPlaces && msg.recommendedMapPlaces.length > 0 && (
                      <View style={styles.aiRecList}>
                        {msg.recommendedMapPlaces.map((mp) => (
                          <Pressable
                            key={mp.id}
                            onPress={() => {
                              setSelectedMapPlaceId(mp.id);
                              setScreen('map');
                              setAiOpen(false);
                            }}
                            style={({ pressed }) => [styles.aiMapCard, pressed && styles.pressed]}
                          >
                            <MaterialCommunityIcons name="map-marker-radius" size={20} color="#176f68" />
                            <View style={styles.aiRecCopy}>
                              <Text style={styles.aiRecTitle}>{mp.name}</Text>
                              <Text style={styles.aiMapAddr} numberOfLines={2}>
                                {mp.address}
                              </Text>
                            </View>
                            <Pressable
                              onPress={() =>
                                openDirectionsTo(mp.coordinates[1], mp.coordinates[0])
                              }
                              style={styles.aiMapGpsBtn}
                            >
                              <Text style={styles.aiMapGpsText}>Dẫn đường ↗</Text>
                            </Pressable>
                          </Pressable>
                        ))}
                      </View>
                    )}

                    {!isUser && msg.followUps && msg.followUps.length > 0 && (
                      <View style={styles.aiFollowUpRow}>
                        {msg.followUps.map((chip) => (
                          <Pressable
                            key={chip}
                            onPress={() => void sendAiMessage(chip)}
                            style={({ pressed }) => [styles.aiFollowUpChip, pressed && styles.pressed]}
                          >
                            <Text style={styles.aiFollowUpText}>{chip}</Text>
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}

              {aiLoading && (
                <View style={[styles.aiBubble, styles.aiBubbleBot, styles.aiTypingBubble]}>
                  <ActivityIndicator size="small" color="#176f68" />
                  <Text style={styles.aiTypingText}>AI đang phân tích dữ liệu Đắk Lắk...</Text>
                </View>
              )}
            </ScrollView>

            <View style={styles.aiInputBar}>
              <TextInput
                value={aiInput}
                onChangeText={setAiInput}
                placeholder="Hỏi lịch trình, tour, khách sạn, ăn uống..."
                placeholderTextColor="#7b8f94"
                onSubmitEditing={() => void sendAiMessage()}
                returnKeyType="send"
                style={styles.aiTextInput}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Gửi câu hỏi cho AI"
                disabled={aiLoading || !aiInput.trim()}
                onPress={() => void sendAiMessage()}
                style={({ pressed }) => [
                  styles.aiSendBtn,
                  (!aiInput.trim() || aiLoading) && styles.aiSendBtnDisabled,
                  pressed && styles.pressed,
                ]}
              >
                <MaterialCommunityIcons name="send" size={18} color="#ffffff" />
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <FilterModal
        visible={filterOpen}
        wide={isWide}
        category={screen === 'browse' ? category : null}
        facets={
          screen === 'browse'
            ? allFacets.filter((facet) =>
                items.some(
                  (item) =>
                    item.category === category &&
                    (item.facets ?? []).some((value) => facetKey(value) === facetKey(facet)),
                ),
              )
            : allFacets
        }
        selectedFacets={selectedFacets}
        onToggleFacet={toggleFacet}
        sortOrder={sortOrder}
        onSortChange={setSortOrder}
        minPrice={minPrice}
        maxPrice={maxPrice}
        minStars={minStars}
        onMinPriceChange={setMinPrice}
        onMaxPriceChange={setMaxPrice}
        onMinStarsChange={setMinStars}
        onClear={clearFilters}
        onClose={() => setFilterOpen(false)}
      />

      <Modal
        visible={selectedItem !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            accessibilityLabel="Đóng chi tiết"
            onPress={() => setSelectedItem(null)}
            style={StyleSheet.absoluteFill}
          />
          {selectedItem && (
            <View style={[styles.detailSheet, isWide && styles.detailSheetWide]}>
              <ScrollView
                style={styles.detailScroll}
                contentContainerStyle={styles.detailScrollContent}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.sheetHandle} />
                <Image
                  source={imageSource(selectedItem.image)}
                  style={styles.detailImage}
                  resizeMode="cover"
                />
                <View style={styles.detailContent}>
                  <View style={styles.detailHeadingRow}>
                    <Text style={styles.detailCategory}>
                      {categoryLabels[selectedItem.category]}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Đóng chi tiết"
                      onPress={() => setSelectedItem(null)}
                      hitSlop={8}
                      style={styles.closeButton}
                    >
                      <Text style={styles.closeButtonText}>×</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.detailTitle}>{selectedItem.title}</Text>
                  {selectedItem.price !== undefined && selectedItem.price > 0 && (
                    <Text style={styles.detailPrice}>
                      {formatPrice(selectedItem.price)}
                      {selectedItem.category === 'tour' ? ' / khách' : ''}
                    </Text>
                  )}
                  <Text style={styles.detailDescription}>
                    {selectedItem.excerpt ||
                      'Xem thông tin mới nhất, giá và tình trạng đặt chỗ trên website.'}
                  </Text>
                  {selectedItem.category === 'destination' && (() => {
                    const fallbackPlace = mapPlaces.find((p) => p.id === selectedItem.id);
                    const coords = selectedItem.coordinates ?? fallbackPlace?.coordinates;
                    const addr = selectedItem.address ?? fallbackPlace?.address;
                    const insight = getDestinationSmartInsight(
                      selectedItem.id,
                      coords,
                      userCoords,
                    );
                    return (
                      <View style={styles.destAiCard}>
                        {addr && (
                          <View style={styles.destAddressRow}>
                            <MaterialCommunityIcons name="map-marker-check" size={18} color="#176f68" />
                            <View style={styles.destAddressCopy}>
                              <Text style={styles.destAddressLabel}>ĐỊA CHỈ CHÍNH XÁC GOOGLE MAPS</Text>
                              <Text style={styles.destAddressValue}>{addr}</Text>
                              {coords && (
                                <Text style={styles.destCoordsValue}>
                                  Tọa độ: {coords[1].toFixed(4)}°N, {coords[0].toFixed(4)}°E
                                </Text>
                              )}
                            </View>
                          </View>
                        )}

                        <View style={styles.destGpsBar}>
                          <MaterialCommunityIcons
                            name={userCoords ? 'crosshairs-gps' : 'crosshairs'}
                            size={16}
                            color="#087e78"
                          />
                          {gpsStatus === 'locating' ? (
                            <Text style={styles.destGpsText}>Đang định vị GPS vị trí của bạn...</Text>
                          ) : insight.distanceText && insight.etaText ? (
                            <Text style={styles.destGpsText}>
                              Từ vị trí của bạn: <Text style={styles.destGpsStrong}>{insight.distanceText}</Text> (~{insight.etaText})
                            </Text>
                          ) : (
                            <Pressable onPress={() => requestUserLocation()}>
                              <Text style={styles.destGpsAction}>
                                Bật định vị GPS để tính khoảng cách chính xác →
                              </Text>
                            </Pressable>
                          )}
                        </View>

                        {Platform.OS === 'web' && coords && (
                          <View style={styles.destMapFrameWrap}>
                            <iframe
                              title={`Bản đồ dẫn đường tới ${selectedItem.title}`}
                              src={buildGoogleMapsEmbedUrl(coords[1], coords[0], userCoords)}
                              loading="lazy"
                              referrerPolicy="no-referrer-when-downgrade"
                              style={{
                                width: '100%',
                                height: 220,
                                border: 0,
                                display: 'block',
                                borderRadius: 12,
                              }}
                            />
                          </View>
                        )}

                        <View style={styles.destAiBox}>
                          <View style={styles.destAiHeader}>
                            <MaterialCommunityIcons name="creation" size={15} color="#082c3a" />
                            <Text style={styles.destAiTitle}>Trợ lý AI Dẫn đường & Tư vấn</Text>
                          </View>
                          <Text style={styles.destAiLine}>
                            <Text style={styles.destAiLineStrong}>Giờ đẹp nhất: </Text>
                            {insight.bestTime}
                          </Text>
                          <Text style={styles.destAiLine}>
                            <Text style={styles.destAiLineStrong}>Chi phí: </Text>
                            {insight.ticketInfo}
                          </Text>
                          <Text style={styles.destAiLine}>
                            <Text style={styles.destAiLineStrong}>Mẹo AI: </Text>
                            {insight.aiTip}
                          </Text>
                          <Pressable
                            onPress={() => {
                              const targetTitle = selectedItem.title;
                              setSelectedItem(null);
                              setAiOpen(true);
                              void sendAiMessage(
                                `Tư vấn chi tiết lịch trình, đường đi và quán ngon gần ${targetTitle}`,
                              );
                            }}
                            style={({ pressed }) => [styles.destAskAiBtn, pressed && styles.pressed]}
                          >
                            <MaterialCommunityIcons name="chat-processing-outline" size={15} color="#082c3a" />
                            <Text style={styles.destAskAiText}>Hỏi AI lịch trình & quán ngon quanh đây</Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })()}
                  <View style={styles.detailTags}>
                    {(selectedItem.facets ?? []).slice(0, 5).map((facet) => (
                      <View key={facetKey(facet)} style={styles.detailTag}>
                        <Text style={styles.detailTagText}>{facet.name}</Text>
                      </View>
                    ))}
                  </View>
                  {selectedItem.category === 'tour' && (
                    <View style={styles.bookingNotice}>
                      <Text style={styles.bookingNoticeIcon}>✓</Text>
                      <Text style={styles.bookingNoticeText}>
                        Xem lịch trình đầy đủ, ngày khởi hành và hoàn tất đặt chỗ trên trang tour chính thức.
                      </Text>
                    </View>
                  )}
                </View>
              </ScrollView>
              <View style={styles.detailStickyActions}>
                {selectedItem.category === 'tour' && (
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="Gọi tư vấn đặt tour"
                    onPress={() => void openWebsite('tel:+84819006081')}
                    style={({ pressed }) => [styles.detailCallButton, pressed && styles.pressed]}
                  >
                    <MaterialCommunityIcons name="phone-outline" size={19} color="#285e41" />
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="link"
                  onPress={() => {
                    if (selectedItem.category === 'destination') {
                      const fallbackPlace = mapPlaces.find((p) => p.id === selectedItem.id);
                      const coords = selectedItem.coordinates ?? fallbackPlace?.coordinates;
                      if (coords) {
                        openDirectionsTo(coords[1], coords[0]);
                        return;
                      }
                    }
                    void openWebsite(selectedItem.href);
                  }}
                  style={({ pressed }) => [styles.bookButton, pressed && styles.pressed]}
                >
                  <Text style={styles.bookButtonText}>
                    {selectedItem.category === 'tour'
                      ? 'Đặt tour'
                      : selectedItem.category === 'destination'
                        ? 'Dẫn đường từ vị trí của tôi'
                        : itemDetailActionLabel(selectedItem.category, selectedItem.href)}
                  </Text>
                  <Text style={styles.bookButtonArrow}>→</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>

      <Modal
        visible={mapEmbedOpen && Platform.OS === 'web'}
        animationType="fade"
        transparent={false}
        onRequestClose={() => setMapEmbedOpen(false)}
      >
        <View style={styles.vr360EmbedScreen}>
          {Platform.OS === 'web' && (
            <iframe
              src={VR360_MAP_URL}
              title="Bản đồ số du lịch tỉnh Đắk Lắk - VR360"
              allow="fullscreen; geolocation; accelerometer; gyroscope; magnetometer"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              onError={() => setMapEmbedError(true)}
              style={{
                width: '100%',
                height: '100%',
                border: 0,
                display: 'block',
                backgroundColor: '#071d2c',
              }}
            />
          )}

          <View style={styles.vr360TopControls}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setMapEmbedOpen(false)}
              style={({ pressed }) => [styles.vr360ReturnButton, pressed && styles.pressed]}
            >
              <Text style={styles.vr360ReturnButtonText}>← Quay lại</Text>
            </Pressable>

            <Pressable
              accessibilityRole="link"
              onPress={() => void openWebsite(VR360_MAP_URL)}
              style={({ pressed }) => [styles.vr360ExternalButton, pressed && styles.pressed]}
            >
              <Text style={styles.vr360ExternalButtonText}>Mở tab mới ↗</Text>
            </Pressable>
          </View>

          {mapEmbedError && (
            <View style={styles.vr360FallbackCard}>
              <Text style={styles.vr360FallbackTitle}>
                Không thể nhúng trực tiếp website VR360.
              </Text>
              <Text style={styles.vr360FallbackCopy}>
                Website mẫu có thể đang giới hạn hiển thị trong iframe. Mở trải nghiệm gốc trong tab mới để xem đầy đủ.
              </Text>
              <Pressable
                accessibilityRole="link"
                onPress={() => void openWebsite(VR360_MAP_URL)}
                style={({ pressed }) => [styles.vr360FallbackAction, pressed && styles.pressed]}
              >
                <Text style={styles.vr360FallbackActionText}>Mở bản đồ VR360 ↗</Text>
              </Pressable>
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function SearchInput({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}) {
  return (
    <View style={styles.searchInputWrap}>
      <MaterialCommunityIcons name="magnify" size={21} color="#698174" style={styles.searchIcon} />
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8c9792"
        returnKeyType="search"
        style={styles.searchInput}
      />
      {!!value && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Xóa nội dung tìm kiếm"
          onPress={() => onChangeText('')}
          hitSlop={8}
        >
          <MaterialCommunityIcons name="close" size={18} color="#758178" />
        </Pressable>
      )}
    </View>
  );
}

function TravelerServiceLinks({ onOpen }: { onOpen: (url: string) => void }) {
  return (
    <View style={styles.bookingServiceShortcuts}>
      <Text style={styles.bookingServiceEyebrow}>ĐẶT THÊM DỊCH VỤ</Text>
      <View style={styles.bookingServiceGrid}>
        {travelerServiceLinks.map((service) => (
          <Pressable
            key={service.title}
            accessibilityRole="link"
            accessibilityLabel={`${service.title}: ${service.description}`}
            onPress={() => onOpen(service.href)}
            style={({ pressed }) => [
              styles.bookingServiceLink,
              pressed && styles.pressed,
            ]}
          >
            <MaterialCommunityIcons name={service.icon} size={20} color="#477253" />
            <View style={styles.bookingServiceLinkText}>
              <Text style={styles.bookingServiceLinkTitle}>{service.title}</Text>
              <Text style={styles.bookingServiceLinkDescription}>
                {service.description}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={18} color="#879188" />
          </Pressable>
        ))}
      </View>
      <Text style={styles.bookingServiceNote}>
        Vé xe và vé máy bay sẽ mở khi website có trang đặt vé Traveler tương ứng.
      </Text>
    </View>
  );
}

function BookingSearch({
  locations,
  facets,
  fallbackLocations,
  onSearch,
}: {
  locations: SiteLocation[];
  facets: CatalogFacet[];
  fallbackLocations: SiteLocation[];
  onSearch: (url: string) => void;
}) {
  const [locationName, setLocationName] = useState('');
  const [locationId, setLocationId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [adults, setAdults] = useState(1);
  const [selectedFacet, setSelectedFacet] = useState<CatalogFacet | null>(null);
  const [locationFocused, setLocationFocused] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const locationOptions = locations.length > 0 ? locations : fallbackLocations;
  const locationMatches = locationOptions
    .filter((location) =>
      location.name.toLocaleLowerCase('vi').includes(locationName.trim().toLocaleLowerCase('vi')),
    )
    .slice(0, 5);
  const showLocationSuggestions = locationFocused && locationMatches.length > 0;
  const submit = () => {
    onSearch(
      buildBookingUrl({
        kind: 'tour',
        locationName,
        locationId,
        startDate: startDate ? dateInputValue(startDate) : '',
        adults,
        facet: selectedFacet,
      }),
    );
  };

  return (
    <>
      <View style={styles.bookingCard}>
      <View style={styles.bookingTop}>
        <View>
          <Text style={styles.bookingEyebrow}>BẮT ĐẦU HÀNH TRÌNH</Text>
          <Text style={styles.bookingTitle}>Tìm tour phù hợp</Text>
        </View>
        <View style={styles.bookingHintBadge}>
          <MaterialCommunityIcons name="shield-check-outline" size={14} color="#477253" />
          <Text style={styles.bookingHint}>Đặt chỗ chính thức</Text>
        </View>
      </View>

      <View style={styles.bookingFields}>
        <View
          style={[
            styles.bookingField,
            styles.locationField,
            locationFocused && styles.bookingFieldFocused,
          ]}
        >
          <Text style={styles.fieldLabel}>BẠN MUỐN ĐI ĐÂU?</Text>
          <TextInput
            accessibilityLabel="Bạn muốn đi đâu?"
            value={locationName}
            onChangeText={(value) => {
              setLocationName(value);
              setLocationId(null);
            }}
            onFocus={() => setLocationFocused(true)}
            onBlur={() => setTimeout(() => setLocationFocused(false), 120)}
            placeholder="Bạn muốn đi đâu?"
            placeholderTextColor="#8c9792"
            returnKeyType="done"
            onSubmitEditing={() => setLocationFocused(false)}
            style={styles.bookingInput}
          />
        </View>

        {showLocationSuggestions && (
          <View style={styles.suggestions}>
            {locationMatches.map((location) => (
              <Pressable
                key={`${location.id}:${location.slug}`}
                accessibilityRole="button"
                onPress={() => {
                  setLocationName(location.name);
                  setLocationId(location.id > 0 ? location.id : null);
                  setLocationFocused(false);
                }}
                style={styles.suggestion}
              >
                <MaterialCommunityIcons name="map-marker-outline" size={18} color="#b84b3e" />
                <Text style={styles.suggestionText}>{location.name}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {!showLocationSuggestions && (
          <View style={styles.bookingSecondaryFields}>
            <BookingDateField
              label="NGÀY KHỞI HÀNH"
              value={startDate ? dateFieldValue(startDate) : ''}
              placeholder="Chọn ngày"
              onPress={() => setDatePickerOpen(true)}
            />
            <GuestCounter label="SỐ KHÁCH" value={adults} min={1} onChange={setAdults} />
          </View>
        )}
      </View>

      {!showLocationSuggestions && facets.length > 0 && (
        <View style={styles.bookingFacetBlock}>
          <Text style={styles.fieldLabel}>CHỌN KIỂU HÀNH TRÌNH</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.facetChips}>
            {facets.slice(0, 8).map((facet) => {
              const active = selectedFacet !== null && facetKey(selectedFacet) === facetKey(facet);
              return (
                <Pressable
                  key={facetKey(facet)}
                  accessibilityRole="button"
                  onPress={() => setSelectedFacet(active ? null : facet)}
                  style={[styles.facetChip, active && styles.facetChipActive]}
                >
                  <Text style={[styles.facetChipText, active && styles.facetChipTextActive]}>
                    {facet.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {!showLocationSuggestions && (
        <Pressable
          accessibilityRole="button"
          onPress={submit}
          style={({ pressed }) => [styles.bookingSubmit, pressed && styles.pressed]}
        >
          <Text style={styles.bookingSubmitText}>Tìm tour phù hợp</Text>
          <MaterialCommunityIcons name="arrow-right" size={19} color="#ffffff" />
        </Pressable>
      )}
      </View>
      <DatePickerModal
        visible={datePickerOpen}
        selectedDate={startDate}
        onClose={() => setDatePickerOpen(false)}
        onSelect={(date) => {
          setStartDate(date);
          setDatePickerOpen(false);
        }}
      />
    </>
  );
}

function BookingDateField({
  label,
  value,
  placeholder,
  onPress,
}: {
  label: string;
  value: string;
  placeholder: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value || placeholder}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.bookingField,
        styles.bookingDateField,
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.bookingDateValueRow}>
        <Text style={value ? styles.bookingDateValue : styles.bookingDatePlaceholder}>
          {value || placeholder}
        </Text>
        <MaterialCommunityIcons name="calendar-month-outline" size={19} color="#4d7359" />
      </View>
    </Pressable>
  );
}

function DatePickerModal({
  visible,
  selectedDate,
  onClose,
  onSelect,
}: {
  visible: boolean;
  selectedDate: Date | null;
  onClose: () => void;
  onSelect: (date: Date) => void;
}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [draftDate, setDraftDate] = useState<Date | null>(selectedDate);

  useEffect(() => {
    if (!visible) return;
    const focusDate = selectedDate ?? new Date();
    setVisibleMonth(new Date(focusDate.getFullYear(), focusDate.getMonth(), 1));
    setDraftDate(selectedDate);
  }, [selectedDate, visible]);

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length: 42 }, (_, index) => {
    const day = index - firstDayOffset + 1;
    return day > 0 && day <= daysInMonth ? new Date(year, month, day) : null;
  });
  const currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const isPreviousMonthDisabled = visibleMonth.getTime() <= currentMonth.getTime();
  const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.calendarBackdrop}>
        <Pressable
          accessibilityLabel="Đóng lịch"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.calendarSheet}>
          <View style={styles.calendarHandle} />
          <View style={styles.calendarHeader}>
            <View>
              <Text style={styles.calendarEyebrow}>LỊCH TRÌNH CỦA BẠN</Text>
              <Text style={styles.calendarTitle}>Chọn ngày khởi hành</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng lịch"
              onPress={onClose}
              style={styles.calendarClose}
            >
              <MaterialCommunityIcons name="close" size={20} color="#59665b" />
            </Pressable>
          </View>

          <View style={styles.calendarMonthRow}>
            <Text style={styles.calendarMonth}>
              {new Intl.DateTimeFormat('vi-VN', {
                month: 'long',
                year: 'numeric',
              }).format(visibleMonth)}
            </Text>
            <View style={styles.calendarMonthControls}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tháng trước"
                disabled={isPreviousMonthDisabled}
                onPress={() =>
                  setVisibleMonth((value) =>
                    new Date(value.getFullYear(), value.getMonth() - 1, 1),
                  )
                }
                style={[
                  styles.calendarArrowButton,
                  isPreviousMonthDisabled && styles.calendarArrowButtonDisabled,
                ]}
              >
                <MaterialCommunityIcons name="chevron-left" size={21} color="#355d42" />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tháng sau"
                onPress={() =>
                  setVisibleMonth((value) =>
                    new Date(value.getFullYear(), value.getMonth() + 1, 1),
                  )
                }
                style={styles.calendarArrowButton}
              >
                <MaterialCommunityIcons name="chevron-right" size={21} color="#355d42" />
              </Pressable>
            </View>
          </View>

          <View style={styles.calendarWeekdays}>
            {weekdays.map((weekday) => (
              <View key={weekday} style={styles.calendarCell}>
                <Text style={styles.calendarWeekday}>{weekday}</Text>
              </View>
            ))}
          </View>
          <View style={styles.calendarGrid}>
            {days.map((date, index) => {
              if (!date) {
                return <View key={`empty-${index}`} style={styles.calendarCell} />;
              }

              const isSelected =
                draftDate !== null &&
                draftDate.getFullYear() === date.getFullYear() &&
                draftDate.getMonth() === date.getMonth() &&
                draftDate.getDate() === date.getDate();
              const isToday =
                today.getFullYear() === date.getFullYear() &&
                today.getMonth() === date.getMonth() &&
                today.getDate() === date.getDate();
              const isPast = date.getTime() < today.getTime();

              return (
                <View key={dateInputValue(date)} style={styles.calendarCell}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={dateFieldValue(date)}
                    accessibilityState={{ selected: isSelected, disabled: isPast }}
                    disabled={isPast}
                    onPress={() => setDraftDate(date)}
                    style={[
                      styles.calendarDay,
                      isToday && styles.calendarDayToday,
                      isSelected && styles.calendarDaySelected,
                      isPast && styles.calendarDayDisabled,
                    ]}
                  >
                    <Text
                      style={[
                        styles.calendarDayText,
                        isToday && styles.calendarDayTodayText,
                        isSelected && styles.calendarDaySelectedText,
                        isPast && styles.calendarDayDisabledText,
                      ]}
                    >
                      {date.getDate()}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
          <Text style={styles.calendarHint}>Ngày khởi hành theo giờ địa phương</Text>
          <Pressable
            accessibilityRole="button"
            disabled={!draftDate}
            onPress={() => {
              if (draftDate) onSelect(draftDate);
            }}
            style={({ pressed }) => [
              styles.calendarConfirm,
              !draftDate && styles.calendarConfirmDisabled,
              pressed && draftDate && styles.pressed,
            ]}
          >
            <Text style={styles.calendarConfirmText}>
              {draftDate ? `Chọn ${dateFieldValue(draftDate)}` : 'Chọn ngày khởi hành'}
            </Text>
            <MaterialCommunityIcons name="arrow-right" size={19} color="#ffffff" />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function GuestCounter({
  label,
  value,
  min,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  onChange: (value: number) => void;
}) {
  return (
    <View style={styles.guestCounter}>
      <Text style={styles.fieldLabel}>{label.toUpperCase()}</Text>
      <View style={styles.counterControls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Giảm ${label}`}
          onPress={() => onChange(Math.max(min, value - 1))}
          style={styles.counterButton}
        >
          <MaterialCommunityIcons name="minus" size={16} color="#365e43" />
        </Pressable>
        <Text style={styles.counterValue}>{value}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Tăng ${label}`}
          onPress={() => onChange(value + 1)}
          style={styles.counterButton}
        >
          <MaterialCommunityIcons name="plus" size={16} color="#365e43" />
        </Pressable>
      </View>
    </View>
  );
}

function CategoryChip({
  icon,
  title,
  count,
  onPress,
}: {
  icon: MaterialIconName;
  title: string;
  count: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.categoryChip, pressed && styles.pressed]}
    >
      <View style={styles.categoryChipIconWrap}>
        <MaterialCommunityIcons name={icon} size={19} color="#315f42" />
      </View>
      <Text style={styles.categoryChipTitle}>{title}</Text>
      <Text style={styles.categoryChipCount}>{count}</Text>
    </Pressable>
  );
}

function SectionHeading({
  title,
  subtitle,
  action,
  onAction,
}: {
  title: string;
  subtitle: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionCopy}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
        <Text style={styles.sectionAction}>{action} →</Text>
      </Pressable>
    </View>
  );
}

function CatalogCard({
  item,
  width,
  isSaved,
  onPress,
  onToggleSaved,
  onBook,
}: {
  item: CatalogItem;
  width: number | string;
  isSaved: boolean;
  onPress: () => void;
  onToggleSaved: () => void;
  onBook: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const publishedDate =
    item.category === 'article' && item.publishedAt
      ? formatPublishedAt(item.publishedAt)
      : null;
  return (
    <View style={[styles.card, { width }]}>
      <View style={styles.cardImageFrame}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Xem ${item.title}`}
          onPress={onPress}
          style={styles.cardImagePressable}
        >
          {imageFailed ? (
            <View style={styles.cardImageFallback}>
              <MaterialCommunityIcons
                name={categoryIcons[item.category]}
                size={32}
                color="#54735c"
                style={styles.cardImageFallbackIcon}
              />
              <Text style={styles.cardImageFallbackLabel}>Đắk Lắk Tourism</Text>
            </View>
          ) : (
            <Image
              source={imageSource(item.image)}
              style={styles.cardImage}
              resizeMode="cover"
              onError={() => setImageFailed(true)}
            />
          )}
          <View style={styles.cardImageShade} />
          <View style={styles.cardCategoryBadge}>
            <Text style={styles.cardCategoryBadgeText}>{categoryLabels[item.category]}</Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isSaved ? 'Bỏ lưu' : 'Lưu mục này'}
          onPress={onToggleSaved}
          hitSlop={8}
          style={styles.favoriteButton}
        >
          <Text style={[styles.favoriteIcon, isSaved && styles.favoriteIconActive]}>
            {isSaved ? '♥' : '♡'}
          </Text>
        </Pressable>
      </View>
      <View style={styles.cardInfo}>
        <Pressable accessibilityRole="button" onPress={onPress}>
          <Text numberOfLines={2} style={styles.cardTitle}>{item.title}</Text>
        </Pressable>
        {!!item.excerpt && (
          <Text numberOfLines={2} style={styles.cardExcerpt}>{item.excerpt}</Text>
        )}
        {publishedDate && <Text style={styles.articleDate}>{publishedDate}</Text>}
        <View style={styles.cardFooter}>
          {item.price !== undefined && item.price > 0 ? (
            <View>
              <Text style={styles.priceCaption}>GIÁ TỪ / KHÁCH</Text>
              <Text style={styles.cardPrice}>{formatPrice(item.price)}</Text>
            </View>
          ) : (
            <Text style={styles.cardLink}>{itemActionLabel(item.category)}</Text>
          )}
          {item.rating !== undefined && item.rating > 0 && (
            <Text style={styles.cardRating}>★ {item.rating.toFixed(1)}</Text>
          )}
        </View>
        {item.category === 'tour' && (
          <Pressable
            accessibilityRole="link"
            onPress={onBook}
            style={({ pressed }) => [styles.cardBookButton, pressed && styles.pressed]}
          >
            <Text style={styles.cardBookButtonText}>Đặt tour này</Text>
            <Text style={styles.cardBookButtonArrow}>→</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function FilterModal({
  visible,
  wide,
  category,
  facets,
  selectedFacets,
  onToggleFacet,
  sortOrder,
  onSortChange,
  minPrice,
  maxPrice,
  minStars,
  onMinPriceChange,
  onMaxPriceChange,
  onMinStarsChange,
  onClear,
  onClose,
}: {
  visible: boolean;
  wide: boolean;
  category: CatalogCategory | null;
  facets: CatalogFacet[];
  selectedFacets: string[];
  onToggleFacet: (facet: CatalogFacet) => void;
  sortOrder: SortOrder;
  onSortChange: (sort: SortOrder) => void;
  minPrice: string;
  maxPrice: string;
  minStars: number;
  onMinPriceChange: (value: string) => void;
  onMaxPriceChange: (value: string) => void;
  onMinStarsChange: (value: number) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const groups = new Map<string, { label: string; facets: CatalogFacet[] }>();
  for (const facet of facets) {
    const group = groups.get(facet.taxonomy) ?? { label: facet.group, facets: [] };
    group.facets.push(facet);
    groups.set(facet.taxonomy, group);
  }
  const sortOptions: Array<[SortOrder, string]> = [
    ['recommended', 'Nổi bật'],
    ['recent', 'Mới cập nhật'],
    ['name-asc', 'Tên A–Z'],
    ...(category === 'article'
      ? []
      : ([
          ['price-asc', 'Giá thấp trước'],
          ['price-desc', 'Giá cao trước'],
        ] as Array<[SortOrder, string]>)),
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable accessibilityLabel="Đóng bộ lọc" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={[styles.filterSheet, wide && styles.filterSheetWide]}>
          <View style={styles.sheetHandle} />
          <View style={styles.filterHeader}>
            <View>
              <Text style={styles.filterTitle}>Lọc kết quả</Text>
              <Text style={styles.filterSubtitle}>
                {category ? categoryLabels[category] : 'Tất cả danh mục'}
              </Text>
            </View>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>×</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.filterScroll}
            contentContainerStyle={styles.filterScrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <FilterGroup title="Sắp xếp theo">
              <View style={styles.filterChoices}>
                {sortOptions.map(([value, label]) => (
                  <FilterPill
                    key={value}
                    label={label}
                    active={sortOrder === value}
                    onPress={() => onSortChange(value)}
                  />
                ))}
              </View>
            </FilterGroup>

            {category === 'hotel' && (
              <FilterGroup title="Hạng sao">
                <View style={styles.filterChoices}>
                  {[0, 3, 4, 5].map((stars) => (
                    <FilterPill
                      key={stars}
                      label={stars === 0 ? 'Tất cả' : `${stars} sao trở lên`}
                      active={minStars === stars}
                      onPress={() => onMinStarsChange(stars)}
                    />
                  ))}
                </View>
              </FilterGroup>
            )}

            {(minPrice !== '' || maxPrice !== '' || facets.length > 0) && (
              <>
                {category !== 'article' && (
                  <FilterGroup title="Khoảng giá (đ)">
                    <View style={styles.priceFields}>
                      <TextInput
                        accessibilityLabel="Giá thấp nhất"
                        keyboardType="number-pad"
                        value={minPrice}
                        onChangeText={onMinPriceChange}
                        placeholder="Từ"
                        placeholderTextColor="#8c9792"
                        style={styles.priceInput}
                      />
                      <Text style={styles.priceDash}>—</Text>
                      <TextInput
                        accessibilityLabel="Giá cao nhất"
                        keyboardType="number-pad"
                        value={maxPrice}
                        onChangeText={onMaxPriceChange}
                        placeholder="Đến"
                        placeholderTextColor="#8c9792"
                        style={styles.priceInput}
                      />
                    </View>
                  </FilterGroup>
                )}

                {[...groups.entries()].map(([taxonomy, group]) => (
                  <FilterGroup key={taxonomy} title={group.label}>
                    <View style={styles.filterChoices}>
                      {group.facets.map((facet) => (
                        <FilterPill
                          key={facetKey(facet)}
                          label={facet.name}
                          active={selectedFacets.includes(facetKey(facet))}
                          onPress={() => onToggleFacet(facet)}
                        />
                      ))}
                    </View>
                  </FilterGroup>
                ))}
              </>
            )}
          </ScrollView>

          <View style={styles.filterActions}>
            <Pressable accessibilityRole="button" onPress={onClear} style={styles.clearFiltersButton}>
              <Text style={styles.clearFiltersText}>Xóa bộ lọc</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.applyFiltersButton, pressed && styles.pressed]}
            >
              <Text style={styles.applyFiltersText}>Xem kết quả</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.filterGroup}>
      <Text style={styles.filterGroupTitle}>{title}</Text>
      {children}
    </View>
  );
}

function FilterPill({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.filterPill, active && styles.filterPillActive]}
    >
      <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function HeaderLink({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.headerLink, active && styles.headerLinkActive]}
    >
      <Text style={[styles.headerLinkText, active && styles.headerLinkTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function NavigationButton({
  icon,
  label,
  active,
  onPress,
}: {
  icon: MaterialIconName;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={styles.navigationButton}
    >
      <View style={[styles.navigationIconWrap, active && styles.navigationIconWrapActive]}>
        <MaterialCommunityIcons
          name={icon}
          size={21}
          color={active ? '#245b40' : '#858e85'}
        />
      </View>
      <Text style={[styles.navigationLabel, active && styles.navigationLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function EmptyState({
  title,
  message,
  onClear,
}: {
  title: string;
  message: string;
  onClear: () => void;
}) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>⌕</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{message}</Text>
      <Pressable accessibilityRole="button" onPress={onClear} style={styles.emptyButton}>
        <Text style={styles.emptyButtonText}>Xóa bộ lọc</Text>
      </Pressable>
    </View>
  );
}

function sortLabel(sort: SortOrder): string {
  if (sort === 'recent') return 'Mới cập nhật';
  if (sort === 'name-asc') return 'Tên A–Z';
  if (sort === 'price-asc') return 'Giá thấp trước';
  if (sort === 'price-desc') return 'Giá cao trước';
  return 'Nổi bật';
}

function formatPrice(price: number): string {
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(price)} ₫`;
}

function formatPublishedAt(value: string): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f4ed',
  },
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: '#f5f4ed',
  },
  header: {
    minHeight: 66,
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#fdfcf8',
    zIndex: 2,
  },
  headerCompact: {
    paddingHorizontal: 17,
    gap: 10,
  },
  brand: {
    width: 150,
    height: 54,
    justifyContent: 'center',
  },
  brandCompact: {
    width: 136,
  },
  logo: {
    width: 146,
    height: 48,
  },
  logoCompact: {
    width: 136,
    height: 46,
  },
  desktopNav: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  headerLink: {
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 22,
  },
  headerLinkActive: {
    backgroundColor: '#edf3ee',
  },
  headerLinkText: {
    color: '#66726b',
    fontSize: 13,
    fontWeight: '600',
  },
  headerLinkTextActive: {
    color: '#1b573b',
  },
  hotline: {
    minHeight: 40,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 24,
    backgroundColor: '#f8ece5',
  },
  hotlineCompact: {
    minHeight: 38,
    paddingHorizontal: 9,
    gap: 5,
  },
  hotlineIcon: {
    color: '#b44d36',
    fontSize: 15,
  },
  hotlineText: {
    color: '#99412f',
    fontSize: 16,
    fontWeight: '800',
  },
  hotlineTextCompact: {
    fontSize: 10,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    width: '100%',
    paddingBottom: 42,
  },
  scrollContentWide: {
    paddingHorizontal: 30,
  },
  scrollContentMobile: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  hero: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: 26,
    backgroundColor: '#345945',
  },
  heroImage: {
    borderRadius: 26,
  },
  heroShade: {
    flex: 1,
    paddingHorizontal: 30,
    paddingVertical: 28,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(10, 28, 19, 0.42)',
  },
  heroShadeMobile: {
    paddingHorizontal: 22,
    paddingVertical: 23,
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
  },
  heroCopy: {
    maxWidth: 650,
    paddingBottom: 8,
  },
  heroCopyMobile: {
    width: '100%',
  },
  heroEyebrow: {
    color: '#f0d7a1',
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  heroTitle: {
    marginTop: 12,
    color: '#ffffff',
    fontFamily: 'PlayfairDisplay_700Bold',
    fontSize: 42,
    fontWeight: '700',
    letterSpacing: -0.8,
    lineHeight: 48,
  },
  heroTitleWide: {
    fontSize: 56,
    lineHeight: 62,
  },
  heroTitleCompact: {
    fontSize: 38,
    lineHeight: 44,
  },
  heroSubtitle: {
    maxWidth: 300,
    marginTop: 9,
    color: '#f7f2e7',
    fontFamily: 'Manrope_400Regular',
    fontSize: 14,
    lineHeight: 22,
  },
  heroButton: {
    minHeight: 49,
    alignSelf: 'flex-start',
    marginTop: 19,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderRadius: 16,
    backgroundColor: '#c8473a',
  },
  heroButtonText: {
    color: '#ffffff',
    fontFamily: 'Manrope_700Bold',
    fontSize: 13,
    fontWeight: '800',
  },
  heroButtonArrow: {
    color: '#ffffff',
    fontSize: 18,
  },
  heroStamp: {
    display: 'flex',
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    borderRadius: 13,
    backgroundColor: 'rgba(12, 35, 23, 0.38)',
  },
  heroStampTop: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  heroStampBottom: {
    marginTop: 3,
    color: '#e8e4d8',
    fontSize: 10,
  },
  bookingWrap: {
    zIndex: 1,
    marginTop: 14,
    paddingHorizontal: 10,
  },
  bookingServiceShortcuts: {
    marginTop: 12,
    paddingHorizontal: 4,
  },
  bookingServiceEyebrow: {
    color: '#ad573d',
    fontFamily: 'Manrope_700Bold',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  bookingServiceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  bookingServiceLink: {
    width: '48%',
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#e5e9df',
    borderRadius: 14,
    backgroundColor: '#fffefa',
  },
  bookingServiceLinkText: {
    flex: 1,
  },
  bookingServiceLinkTitle: {
    color: '#26392d',
    fontFamily: 'Manrope_700Bold',
    fontSize: 12,
    fontWeight: '700',
  },
  bookingServiceLinkDescription: {
    marginTop: 1,
    color: '#788078',
    fontFamily: 'Manrope_500Medium',
    fontSize: 9,
  },
  bookingServiceNote: {
    marginTop: 7,
    color: '#747c73',
    fontFamily: 'Manrope_400Regular',
    fontSize: 10,
    lineHeight: 15,
  },
  bookingCard: {
    paddingHorizontal: 17,
    paddingTop: 18,
    paddingBottom: 17,
    borderWidth: 1,
    borderColor: '#e5e9df',
    borderRadius: 24,
    backgroundColor: '#fffefa',
    shadowColor: '#302a1d',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.11,
    shadowRadius: 20,
    elevation: 5,
  },
  bookingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  bookingEyebrow: {
    color: '#b04d37',
    fontFamily: 'Manrope_700Bold',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  bookingTitle: {
    marginTop: 4,
    color: '#1e3025',
    fontFamily: 'PlayfairDisplay_700Bold',
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
  },
  bookingHintBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 16,
    backgroundColor: '#eef4ed',
  },
  bookingHint: {
    color: '#456b50',
    fontFamily: 'Manrope_700Bold',
    fontSize: 10,
    fontWeight: '700',
  },
  bookingFields: {
    marginTop: 16,
    flexDirection: 'column',
    gap: 9,
  },
  bookingField: {
    flex: 1,
    minWidth: 0,
    minHeight: 68,
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e3e8df',
    borderRadius: 16,
    backgroundColor: '#fcfdf9',
  },
  bookingFieldFocused: {
    borderColor: '#6d9777',
    backgroundColor: '#ffffff',
  },
  bookingDateField: {
    flexDirection: 'column',
    alignItems: 'stretch',
    justifyContent: 'center',
  },
  bookingDateValueRow: {
    marginTop: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
  bookingDateValue: {
    color: '#25372b',
    fontFamily: 'Manrope_700Bold',
    fontSize: 16,
    fontWeight: '700',
  },
  bookingDatePlaceholder: {
    color: '#8c9792',
    fontFamily: 'Manrope_500Medium',
    fontSize: 16,
    fontWeight: '500',
  },
  locationField: {
    position: 'relative',
    width: '100%',
    zIndex: 3,
  },
  bookingSecondaryFields: {
    flexDirection: 'row',
    gap: 8,
  },
  fieldLabel: {
    color: '#737f75',
    fontFamily: 'Manrope_700Bold',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.65,
  },
  bookingInput: {
    minWidth: 0,
    padding: 0,
    marginTop: 5,
    color: '#25372b',
    fontFamily: 'Manrope_500Medium',
    fontSize: 16,
    fontWeight: '500',
  },
  suggestions: {
    marginTop: -2,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#e4e1d6',
    borderRadius: 14,
    backgroundColor: '#fffefa',
    shadowColor: '#292419',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.13,
    shadowRadius: 12,
    elevation: 5,
  },
  suggestion: {
    minHeight: 40,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  suggestionText: {
    color: '#26372c',
    fontFamily: 'Manrope_500Medium',
    fontSize: 14,
  },
  guestCounter: {
    flex: 1,
    minWidth: 0,
    minHeight: 68,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#e3e8df',
    borderRadius: 16,
    backgroundColor: '#fcfdf9',
  },
  counterControls: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counterButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#f0f4ed',
  },
  counterValue: {
    color: '#26372c',
    fontFamily: 'Manrope_700Bold',
    fontSize: 16,
    fontWeight: '700',
  },
  bookingFacetBlock: {
    marginTop: 14,
  },
  facetChips: {
    paddingTop: 8,
    gap: 7,
  },
  facetChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#e1e7df',
    borderRadius: 18,
    backgroundColor: '#f8faf7',
  },
  facetChipActive: {
    borderColor: '#c8473a',
    backgroundColor: '#fff1ed',
  },
  facetChipText: {
    color: '#59685e',
    fontFamily: 'Manrope_600SemiBold',
    fontSize: 11,
    fontWeight: '600',
  },
  facetChipTextActive: {
    color: '#a63f35',
    fontFamily: 'Manrope_700Bold',
    fontWeight: '800',
  },
  bookingSubmit: {
    minHeight: 52,
    marginTop: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 16,
    backgroundColor: '#315e49',
    shadowColor: '#234430',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
  },
  bookingSubmitText: {
    color: '#ffffff',
    fontFamily: 'Manrope_700Bold',
    fontSize: 14,
    fontWeight: '800',
  },
  trustRow: {
    marginTop: 15,
    marginHorizontal: 3,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  trustItem: {
    flex: 1,
    minHeight: 35,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  trustIcon: {
    color: '#a94b35',
    fontSize: 12,
    fontWeight: '900',
  },
  trustText: {
    color: '#6f776e',
    fontFamily: 'Manrope_600SemiBold',
    fontSize: 10,
    fontWeight: '600',
  },
  discoverBlock: {
    marginTop: 27,
  },
  discoverEyebrow: {
    paddingHorizontal: 5,
    color: '#ad573d',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  discoverTitle: {
    marginTop: 3,
    paddingHorizontal: 5,
    color: '#203128',
    fontFamily: 'PlayfairDisplay_700Bold',
    fontSize: 23,
    fontWeight: '700',
  },
  categoryChips: {
    paddingHorizontal: 4,
    paddingTop: 13,
    paddingBottom: 3,
    gap: 9,
  },
  categoryChip: {
    minWidth: 100,
    minHeight: 91,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e9e5d9',
    borderRadius: 17,
    backgroundColor: '#fffefa',
  },
  categoryChipIconWrap: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#edf2e8',
  },
  categoryChipTitle: {
    marginTop: 6,
    color: '#304235',
    fontSize: 10,
    fontWeight: '800',
  },
  categoryChipCount: {
    marginTop: 1,
    color: '#98998c',
    fontSize: 9,
  },
  sectionHeading: {
    marginTop: 28,
    marginBottom: 12,
    paddingHorizontal: 5,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionCopy: {
    flex: 1,
  },
  sectionTitle: {
    color: '#203128',
    fontFamily: 'PlayfairDisplay_700Bold',
    fontSize: 23,
    fontWeight: '700',
    letterSpacing: -0.3,
    lineHeight: 30,
  },
  sectionSubtitle: {
    marginTop: 3,
    color: '#7c8177',
    fontFamily: 'Manrope_400Regular',
    fontSize: 12,
    lineHeight: 19,
  },
  sectionAction: {
    paddingBottom: 2,
    color: '#ad5038',
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    fontWeight: '700',
  },
  horizontalCards: {
    paddingHorizontal: 2,
    paddingBottom: 5,
    gap: 12,
  },
  grid: {
    paddingHorizontal: 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  card: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e9e5d9',
    borderRadius: 20,
    backgroundColor: '#fffefa',
  },
  cardImagePressable: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#dce4dc',
  },
  cardImageFrame: {
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: 192,
    backgroundColor: '#dce4dc',
  },
  cardImageFallback: {
    height: 192,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e5eee6',
  },
  cardImageFallbackIcon: {
    color: '#54735c',
    fontSize: 32,
  },
  cardImageFallbackLabel: {
    marginTop: 5,
    color: '#728478',
    fontSize: 10,
    fontWeight: '700',
  },
  cardImageShade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8, 24, 15, 0.08)',
  },
  cardCategoryBadge: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(255,254,250,0.96)',
  },
  cardCategoryBadgeText: {
    color: '#365c42',
    fontSize: 9,
    fontWeight: '800',
  },
  favoriteButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(255,254,250,0.97)',
  },
  favoriteIcon: {
    color: '#536158',
    fontSize: 19,
  },
  favoriteIconActive: {
    color: '#c8473a',
  },
  cardInfo: {
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  cardTitle: {
    minHeight: 40,
    color: '#24352a',
    fontFamily: 'Manrope_700Bold',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 21,
  },
  cardExcerpt: {
    marginTop: 6,
    color: '#737c73',
    fontFamily: 'Manrope_400Regular',
    fontSize: 11,
    lineHeight: 16,
  },
  articleDate: {
    marginTop: 7,
    color: '#8a6c58',
    fontSize: 10,
    fontWeight: '700',
  },
  cardFooter: {
    minHeight: 34,
    marginTop: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardPrice: {
    marginTop: 2,
    color: '#ad4d37',
    fontSize: 15,
    fontWeight: '900',
  },
  priceCaption: {
    color: '#929084',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  cardBookButton: {
    alignSelf: 'flex-start',
    minHeight: 40,
    marginTop: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 13,
    backgroundColor: '#c8473a',
  },
  cardBookButtonText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '900',
  },
  cardBookButtonArrow: {
    color: '#ffffff',
    fontSize: 16,
  },
  cardLink: {
    color: '#53735e',
    fontSize: 13.5,
    fontWeight: '800',
  },
  cardRating: {
    color: '#a77724',
    fontSize: 10,
    fontWeight: '800',
  },
  listingHeader: {
    paddingHorizontal: 5,
    paddingTop: 27,
    paddingBottom: 13,
  },
  experienceTabs: {
    paddingHorizontal: 4,
    paddingBottom: 12,
    gap: 8,
  },
  experienceTab: {
    minHeight: 36,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: '#e9eee8',
  },
  experienceTabActive: {
    backgroundColor: '#c8473a',
  },
  experienceTabText: {
    color: '#526b59',
    fontSize: 12,
    fontWeight: '700',
  },
  experienceTabTextActive: {
    color: '#ffffff',
  },
  eyebrow: {
    color: '#a44a39',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  pageTitle: {
    marginTop: 6,
    color: '#1f3025',
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -0.7,
  },
  pageSubtitle: {
    marginTop: 5,
    color: '#758178',
    fontSize: 13,
    lineHeight: 20,
  },
  listingTools: {
    paddingHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInputWrap: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderColor: '#e2e8e1',
    borderRadius: 11,
    backgroundColor: '#ffffff',
  },
  searchIcon: {
    width: 22,
    height: 22,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 8,
    color: '#24352a',
    fontFamily: 'Manrope_500Medium',
    fontSize: 16,
  },
  clearSearch: {
    color: '#758178',
    fontSize: 20,
  },
  filterButton: {
    minHeight: 52,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderWidth: 1,
    borderColor: '#dfe6de',
    borderRadius: 11,
    backgroundColor: '#ffffff',
  },
  filterButtonIcon: {
    width: 18,
    height: 18,
  },
  filterButtonText: {
    color: '#a63f35',
    fontSize: 11,
    fontWeight: '800',
  },
  filterCount: {
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: '#c8473a',
  },
  filterCountText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
  },
  resultMeta: {
    marginTop: 15,
    marginBottom: 9,
    paddingHorizontal: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultCount: {
    color: '#42564a',
    fontSize: 12,
    fontWeight: '800',
  },
  resultSort: {
    color: '#89938c',
    fontSize: 10,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(13, 27, 18, 0.48)',
  },
  calendarBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(18, 30, 22, 0.48)',
  },
  calendarSheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '94%',
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingBottom: 22,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: '#fffefa',
  },
  calendarHandle: {
    width: 38,
    height: 4,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 17,
    borderRadius: 2,
    backgroundColor: '#d9ded5',
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calendarEyebrow: {
    color: '#af573d',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  calendarTitle: {
    marginTop: 3,
    color: '#203128',
    fontSize: 19,
    fontWeight: '900',
  },
  calendarClose: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    backgroundColor: '#f0f2eb',
  },
  calendarMonthRow: {
    minHeight: 56,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calendarMonth: {
    color: '#2a3b2e',
    fontSize: 16,
    fontWeight: '900',
    textTransform: 'capitalize',
  },
  calendarMonthControls: {
    flexDirection: 'row',
    gap: 8,
  },
  calendarArrowButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e5e9df',
    borderRadius: 19,
    backgroundColor: '#ffffff',
  },
  calendarArrowButtonDisabled: {
    opacity: 0.38,
  },
  calendarWeekdays: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#eef0e9',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingTop: 5,
  },
  calendarCell: {
    width: '14.2857%',
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarWeekday: {
    color: '#9a9d91',
    fontSize: 10,
    fontWeight: '800',
  },
  calendarDay: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 18,
  },
  calendarDayToday: {
    borderColor: '#719277',
  },
  calendarDaySelected: {
    borderColor: '#c8473a',
    backgroundColor: '#c8473a',
  },
  calendarDayDisabled: {
    opacity: 0.35,
  },
  calendarDayText: {
    color: '#334337',
    fontSize: 14,
    fontWeight: '600',
  },
  calendarDayTodayText: {
    color: '#b33f35',
    fontWeight: '900',
  },
  calendarDaySelectedText: {
    color: '#ffffff',
    fontWeight: '900',
  },
  calendarDayDisabledText: {
    color: '#8a9088',
  },
  calendarHint: {
    marginTop: 5,
    color: '#81897e',
    fontSize: 11,
    textAlign: 'center',
  },
  calendarConfirm: {
    minHeight: 52,
    marginTop: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 15,
    backgroundColor: '#c8473a',
  },
  calendarConfirmDisabled: {
    opacity: 0.55,
  },
  calendarConfirmText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
  },
  filterSheet: {
    maxHeight: '90%',
    paddingBottom: 18,
    overflow: 'hidden',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: '#ffffff',
  },
  filterSheetWide: {
    width: '100%',
    maxWidth: 680,
    maxHeight: '82%',
    alignSelf: 'center',
    marginBottom: 35,
    borderRadius: 22,
  },
  sheetHandle: {
    width: 39,
    height: 4,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 12,
    borderRadius: 3,
    backgroundColor: '#d8dfd8',
  },
  filterHeader: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#edf0ec',
  },
  filterTitle: {
    color: '#203128',
    fontFamily: 'PlayfairDisplay_700Bold',
    fontSize: 22,
    fontWeight: '700',
  },
  filterSubtitle: {
    marginTop: 3,
    color: '#849087',
    fontFamily: 'Manrope_400Regular',
    fontSize: 11,
  },
  filterScroll: {
    flexShrink: 1,
  },
  filterScrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 15,
  },
  filterGroup: {
    marginTop: 19,
  },
  filterGroupTitle: {
    marginBottom: 10,
    color: '#2b3f32',
    fontFamily: 'Manrope_700Bold',
    fontSize: 13,
    fontWeight: '700',
  },
  filterChoices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#e4e9e3',
    borderRadius: 18,
    backgroundColor: '#f8faf7',
  },
  filterPillActive: {
    borderColor: '#c8473a',
    backgroundColor: '#fff1ed',
  },
  filterPillText: {
    color: '#5e6c63',
    fontSize: 11,
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: '#a63f35',
    fontWeight: '800',
  },
  priceFields: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priceInput: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e1e8e0',
    borderRadius: 10,
    color: '#23352a',
    fontFamily: 'Manrope_500Medium',
    fontSize: 14,
  },
  priceDash: {
    color: '#87928a',
  },
  filterActions: {
    paddingHorizontal: 18,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#edf0ec',
  },
  clearFiltersButton: {
    minHeight: 46,
    minWidth: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearFiltersText: {
    color: '#66756b',
    fontSize: 12,
    fontWeight: '700',
  },
  applyFiltersButton: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#28593d',
  },
  applyFiltersText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  detailSheet: {
    width: '100%',
    maxHeight: '94%',
    alignSelf: 'center',
    overflow: 'hidden',
    borderTopLeftRadius: 27,
    borderTopRightRadius: 27,
    backgroundColor: '#fffefa',
  },
  detailSheetWide: {
    width: '100%',
    maxWidth: 760,
    marginBottom: 30,
    borderRadius: 22,
  },
  detailImage: {
    width: '100%',
    height: 238,
    backgroundColor: '#e5eee6',
  },
  detailScroll: {
    flexShrink: 1,
  },
  detailScrollContent: {
    paddingBottom: 12,
  },
  detailContent: {
    paddingHorizontal: 19,
    paddingTop: 13,
  },
  detailHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailCategory: {
    color: '#a94e37',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  closeButton: {
    width: 33,
    height: 33,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: '#f1f4f0',
  },
  closeButtonText: {
    marginTop: -2,
    color: '#516057',
    fontSize: 22,
    lineHeight: 26,
  },
  detailTitle: {
    marginTop: 6,
    color: '#203128',
    fontFamily: 'PlayfairDisplay_700Bold',
    fontSize: 25,
    fontWeight: '700',
    lineHeight: 32,
  },
  detailPrice: {
    marginTop: 8,
    color: '#ad4d37',
    fontSize: 19,
    fontWeight: '900',
  },
  detailDescription: {
    marginTop: 9,
    color: '#657168',
    fontSize: 13,
    lineHeight: 21,
  },
  detailTags: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  detailTag: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: '#edf4ee',
  },
  detailTagText: {
    color: '#3e684b',
    fontSize: 10,
    fontWeight: '700',
  },
  bookingNotice: {
    marginTop: 16,
    paddingHorizontal: 13,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    borderRadius: 14,
    backgroundColor: '#edf3e9',
  },
  bookingNoticeIcon: {
    color: '#2c6946',
    fontSize: 14,
    fontWeight: '900',
  },
  bookingNoticeText: {
    flex: 1,
    color: '#4d6554',
    fontSize: 11,
    lineHeight: 17,
  },
  detailStickyActions: {
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderTopWidth: 1,
    borderTopColor: '#eeece3',
    backgroundColor: '#fffefa',
  },
  detailCallButton: {
    width: 49,
    height: 49,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#dce7dc',
    borderRadius: 14,
    backgroundColor: '#f1f5ed',
  },
  detailCallIcon: {
    color: '#285e41',
    fontSize: 18,
  },
  bookButton: {
    flex: 1,
    minHeight: 50,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    backgroundColor: '#c8473a',
  },
  bookButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  bookButtonArrow: {
    color: '#ffffff',
    fontSize: 19,
  },
  emptyState: {
    minHeight: 240,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
    borderWidth: 1,
    borderColor: '#e5ebe3',
    borderRadius: 16,
    backgroundColor: '#ffffff',
  },
  loadingState: {
    minHeight: 104,
    marginHorizontal: 4,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#e5e9e4',
    borderRadius: 14,
    backgroundColor: '#ffffff',
  },
  loadingText: {
    color: '#66766b',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyIcon: {
    color: '#608169',
    fontSize: 32,
  },
  emptyTitle: {
    marginTop: 8,
    color: '#293d30',
    fontSize: 16,
    fontWeight: '800',
  },
  emptyText: {
    maxWidth: 360,
    marginTop: 5,
    color: '#78837b',
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: 13,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#edf4ee',
  },
  emptyButtonText: {
    color: '#315e49',
    fontSize: 11,
    fontWeight: '800',
  },
  footer: {
    marginTop: 16,
    paddingTop: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#e9e5d9',
  },
  footerPaymentLogos: {
    width: '100%',
    height: 30,
    marginBottom: 6,
  },
  footerBrand: {
    color: '#27342c',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  footerText: {
    marginTop: 4,
    color: '#4f5b53',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  footerLegal: {
    marginTop: 6,
  },
  footerCopyright: {
    marginTop: 6,
    marginBottom: 0,
  },
  footerSource: {
    fontWeight: '800',
  },
  bottomNavigation: {
    minHeight: 74,
    paddingTop: 7,
    paddingBottom: 7,
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#e9e5d9',
    backgroundColor: '#fffefa',
    shadowColor: '#293222',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 10,
  },
  navigationButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  navigationIconWrap: {
    minWidth: 46,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  navigationIconWrapActive: {
    backgroundColor: '#fff1ed',
  },
  navigationLabel: {
    color: '#88928b',
    fontSize: 10,
  },
  navigationLabelActive: {
    color: '#b33f35',
    fontWeight: '800',
  },
  mobileOnlyScreen: {
    flex: 1,
    paddingHorizontal: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f4ed',
  },
  mobileOnlyLogo: {
    width: 185,
    height: 68,
    marginBottom: 30,
  },
  mobileOnlyIcon: {
    color: '#b04d37',
    fontSize: 26,
  },
  mobileOnlyTitle: {
    marginTop: 12,
    color: '#203128',
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
  },
  mobileOnlyCopy: {
    maxWidth: 350,
    marginTop: 9,
    color: '#6f7a70',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.82,
  },
  mapScreenWrap: {
    gap: 16,
    paddingTop: 4,
    paddingBottom: 8,
  },
  mapWelcomeCard: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 20,
    padding: 20,
    backgroundColor: '#071f36',
    borderWidth: 1,
    borderColor: 'rgba(155, 227, 215, 0.2)',
    shadowColor: '#04121f',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 8,
  },
  mapWelcomeGlowTop: {
    position: 'absolute',
    top: -60,
    right: -40,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(23, 108, 131, 0.55)',
  },
  mapWelcomeGlowBottom: {
    position: 'absolute',
    bottom: -70,
    left: -50,
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(10, 145, 160, 0.24)',
  },
  mapWelcomeTopbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    marginBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.14)',
  },
  mapWelcomeBrand: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  mapWelcomeTag: {
    color: '#b2d2d9',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  mapEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  mapEyebrowLine: {
    width: 22,
    height: 1.5,
    backgroundColor: '#9be3d7',
  },
  mapEyebrowText: {
    color: '#9be3d7',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
  },
  mapWelcomeTitle: {
    color: '#ffffff',
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginBottom: 12,
  },
  mapWelcomeTitleAccent: {
    color: '#9be3d7',
    fontFamily: 'PlayfairDisplay_700Bold',
    fontStyle: 'italic',
  },
  mapWelcomeCopy: {
    color: '#c1d8de',
    fontSize: 13.5,
    lineHeight: 22,
    marginBottom: 20,
  },
  mapVisualStage: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    position: 'relative',
  },
  mapOrbitOuter: {
    position: 'absolute',
    width: 260,
    height: 98,
    borderRadius: 130,
    borderWidth: 1,
    borderColor: 'rgba(168, 232, 220, 0.34)',
    transform: [{ rotate: '-22deg' }],
  },
  mapOrbitInner: {
    position: 'absolute',
    width: 230,
    height: 145,
    borderRadius: 115,
    borderWidth: 1,
    borderColor: 'rgba(168, 232, 220, 0.18)',
    transform: [{ rotate: '52deg' }],
  },
  mapGlobe: {
    width: 158,
    height: 158,
    borderRadius: 79,
    backgroundColor: '#146078',
    borderWidth: 1,
    borderColor: 'rgba(212, 255, 241, 0.28)',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#58c4bd',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
  },
  mapGlobeContinentOne: {
    position: 'absolute',
    top: 24,
    left: 24,
    width: 58,
    height: 46,
    borderRadius: 24,
    backgroundColor: 'rgba(168, 200, 140, 0.52)',
    transform: [{ rotate: '-18deg' }],
  },
  mapGlobeContinentTwo: {
    position: 'absolute',
    bottom: 26,
    right: 22,
    width: 66,
    height: 54,
    borderRadius: 28,
    backgroundColor: 'rgba(210, 214, 155, 0.44)',
    transform: [{ rotate: '14deg' }],
  },
  mapGlobeHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 79,
    borderWidth: 14,
    borderColor: 'rgba(9, 45, 77, 0.35)',
  },
  mapFloatingCard: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#f5f7f1',
    shadowColor: '#001421',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 6,
  },
  mapFloatingCardTop: {
    top: 10,
    right: 0,
    transform: [{ rotate: '4deg' }],
  },
  mapFloatingCardBottom: {
    bottom: 12,
    left: 0,
    transform: [{ rotate: '-4deg' }],
  },
  mapFloatingThumb: {
    width: 44,
    height: 40,
    borderRadius: 5,
    backgroundColor: '#cfe0da',
  },
  mapFloatingCopy: {
    paddingRight: 4,
  },
  mapFloatingLabel: {
    color: '#52847f',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  mapFloatingTitle: {
    marginTop: 2,
    color: '#163c4a',
    fontFamily: 'PlayfairDisplay_700Bold',
    fontSize: 12,
  },
  mapCoordinateStamp: {
    position: 'absolute',
    right: 4,
    bottom: 6,
    color: '#a8d8d2',
    fontSize: 8,
    lineHeight: 13,
    letterSpacing: 0.9,
    textAlign: 'right',
  },
  mapStartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
    paddingLeft: 20,
    paddingRight: 8,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#82dcca',
    borderWidth: 1,
    borderColor: 'rgba(190, 255, 240, 0.72)',
    shadowColor: '#47beab',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 16,
    elevation: 5,
  },
  mapStartButtonText: {
    color: '#082c3a',
    fontSize: 14,
    fontWeight: '800',
  },
  mapStartButtonArrow: {
    width: 38,
    height: 38,
    borderRadius: 7,
    backgroundColor: '#0b4050',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapStartButtonArrowText: {
    color: '#d7fff4',
    fontSize: 19,
    fontWeight: '700',
  },
  mapMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
  },
  mapMetaText: {
    color: '#83aeb9',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  mapMetaLine: {
    width: 20,
    height: 1,
    backgroundColor: '#527b89',
  },
  mapExplorerCard: {
    borderRadius: 18,
    padding: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e4ebe6',
    gap: 12,
  },
  mapExplorerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  mapExplorerKicker: {
    color: '#187c70',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  mapExplorerTitle: {
    marginTop: 2,
    color: '#173b49',
    fontSize: 18,
    fontWeight: '800',
  },
  mapExternalChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#eaf2ed',
  },
  mapExternalChipText: {
    color: '#176f68',
    fontSize: 11,
    fontWeight: '800',
  },
  mapFilterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  mapFilterPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#f2f6f3',
    borderWidth: 1,
    borderColor: '#dde7e1',
  },
  mapFilterPillActive: {
    backgroundColor: '#176f68',
    borderColor: '#176f68',
  },
  mapFilterPillText: {
    color: '#46615d',
    fontSize: 12,
    fontWeight: '700',
  },
  mapFilterPillTextActive: {
    color: '#ffffff',
  },
  mapPlaceList: {
    gap: 8,
  },
  mapPlaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#f7faf8',
    borderWidth: 1,
    borderColor: '#e6eeea',
  },
  mapPlaceRowActive: {
    backgroundColor: '#edf6f3',
    borderColor: '#178477',
  },
  mapPlaceIndex: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#e6f1ec',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapPlaceIndexActive: {
    backgroundColor: '#176f68',
  },
  mapPlaceIndexText: {
    color: '#357e73',
    fontSize: 10,
    fontWeight: '800',
  },
  mapPlaceIndexTextActive: {
    color: '#ffffff',
  },
  mapPlaceCopy: {
    flex: 1,
    minWidth: 0,
  },
  mapPlaceMeta: {
    color: '#6d8b87',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  mapPlaceName: {
    marginTop: 2,
    color: '#173b49',
    fontSize: 13.5,
    fontWeight: '700',
  },
  mapPlaceArrow: {
    color: '#178477',
    fontSize: 16,
    fontWeight: '700',
  },
  mapSelectedCard: {
    marginTop: 4,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#f4f8f6',
    borderWidth: 1,
    borderColor: '#d7e6df',
  },
  mapSelectedTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mapSelectedBadge: {
    color: '#187c70',
    fontSize: 11,
    fontWeight: '700',
  },
  mapSelectedCoords: {
    color: '#6d8b87',
    fontSize: 10,
    fontWeight: '600',
  },
  mapSelectedName: {
    marginTop: 6,
    color: '#173b49',
    fontSize: 17,
    fontWeight: '800',
  },
  mapSelectedAddress: {
    marginTop: 4,
    color: '#187c70',
    fontSize: 12,
    fontWeight: '600',
  },
  mapSelectedDesc: {
    marginTop: 6,
    color: '#576f73',
    fontSize: 12.5,
    lineHeight: 19,
  },
  mapSelectedActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  mapActionPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: '#82dcca',
  },
  mapActionPrimaryText: {
    color: '#082c3a',
    fontSize: 12,
    fontWeight: '800',
  },
  mapActionSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cde0d8',
  },
  mapActionSecondaryText: {
    color: '#176f68',
    fontSize: 12,
    fontWeight: '700',
  },
  vr360EmbedScreen: {
    flex: 1,
    backgroundColor: '#071d2c',
    position: 'relative',
  },
  vr360TopControls: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  vr360ReturnButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(8, 44, 61, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  vr360ReturnButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  vr360ExternalButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(8, 44, 61, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(155, 227, 215, 0.45)',
  },
  vr360ExternalButtonText: {
    color: '#9be3d7',
    fontSize: 12,
    fontWeight: '700',
  },
  vr360FallbackCard: {
    position: 'absolute',
    left: 20,
    right: 20,
    top: '35%',
    padding: 22,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
  },
  vr360FallbackTitle: {
    color: '#183847',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  vr360FallbackCopy: {
    color: '#60747c',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  vr360FallbackAction: {
    marginTop: 4,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: '#087e78',
  },
  vr360FallbackActionText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  aiFab: {
    position: 'absolute',
    right: 16,
    bottom: 84,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: '#82dcca',
    borderWidth: 1,
    borderColor: '#54bfa9',
    shadowColor: '#082c3a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 6,
  },
  aiFabWide: {
    bottom: 24,
    right: 24,
  },
  aiFabText: {
    color: '#082c3a',
    fontSize: 13,
    fontWeight: '800',
  },
  aiModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(8, 28, 36, 0.56)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  aiModalSheet: {
    width: '100%',
    height: '88%',
    backgroundColor: '#f7faf9',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  aiModalSheetWide: {
    width: 480,
    maxHeight: '85%',
    marginBottom: 24,
    borderRadius: 22,
  },
  aiHeader: {
    backgroundColor: '#082c3a',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aiHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  aiAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#82dcca',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiHeaderTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  aiHeaderSub: {
    color: '#9fd8cd',
    fontSize: 11,
    fontWeight: '600',
  },
  aiHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiSettingsBox: {
    backgroundColor: '#eaf3f0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#d2e4de',
  },
  aiSettingsLabel: {
    color: '#173b49',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
  },
  aiSettingsInput: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#c5dcd5',
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
    color: '#173b49',
  },
  aiMessagesScroll: {
    flex: 1,
  },
  aiMessagesContent: {
    padding: 14,
    gap: 14,
  },
  aiMessageGroup: {
    gap: 8,
  },
  aiBubble: {
    maxWidth: '88%',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
  },
  aiBubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: '#087e78',
    borderBottomRightRadius: 4,
  },
  aiBubbleBot: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dceae5',
    borderBottomLeftRadius: 4,
  },
  aiBubbleText: {
    color: '#173b49',
    fontSize: 13.5,
    lineHeight: 20,
  },
  aiBubbleTextUser: {
    color: '#ffffff',
  },
  aiBubbleTextBold: {
    fontWeight: '800',
  },
  destAiCard: {
    marginTop: 14,
    gap: 10,
  },
  destAddressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f2f8f6',
    borderWidth: 1,
    borderColor: '#d1e6df',
  },
  destAddressCopy: {
    flex: 1,
    gap: 2,
  },
  destAddressLabel: {
    color: '#176f68',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  destAddressValue: {
    color: '#173b49',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19,
  },
  destCoordsValue: {
    color: '#5c7a7e',
    fontSize: 11,
    fontWeight: '600',
  },
  destGpsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#e7f5f1',
    borderWidth: 1,
    borderColor: '#bfe0d6',
  },
  destGpsText: {
    flex: 1,
    color: '#135f59',
    fontSize: 12,
    fontWeight: '600',
  },
  destGpsStrong: {
    fontWeight: '800',
    color: '#082c3a',
  },
  destGpsAction: {
    color: '#087e78',
    fontSize: 12,
    fontWeight: '800',
  },
  destAiBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f7fbfa',
    borderWidth: 1,
    borderColor: '#cde4dc',
    gap: 6,
  },
  destAiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  destAiTitle: {
    color: '#082c3a',
    fontSize: 13,
    fontWeight: '800',
  },
  destAiLine: {
    color: '#34535c',
    fontSize: 12,
    lineHeight: 18,
  },
  destAiLineStrong: {
    fontWeight: '800',
    color: '#173b49',
  },
  destAskAiBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: '#82dcca',
  },
  destAskAiText: {
    color: '#082c3a',
    fontSize: 12,
    fontWeight: '800',
  },
  destMapFrameWrap: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#cde4dc',
    backgroundColor: '#e8f1ee',
  },
  destInlineBanner: {
    marginBottom: 14,
    padding: 13,
    borderRadius: 14,
    backgroundColor: '#eef8f5',
    borderWidth: 1,
    borderColor: '#c3e4da',
    gap: 8,
  },
  destInlineTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  destInlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  destInlineBadgeText: {
    color: '#082c3a',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  destInlineStatus: {
    color: '#176f68',
    fontSize: 11,
    fontWeight: '700',
  },
  destInlineGpsBtn: {
    color: '#087e78',
    fontSize: 11.5,
    fontWeight: '800',
  },
  destInlineSummary: {
    color: '#254a54',
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  destInlineActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  destInlinePrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: '#087e78',
  },
  destInlinePrimaryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  destInlineAiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: '#82dcca',
  },
  destInlineAiText: {
    color: '#082c3a',
    fontSize: 12,
    fontWeight: '800',
  },
  aiTypingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiTypingText: {
    color: '#4e6b73',
    fontSize: 12.5,
    fontWeight: '600',
  },
  aiRecList: {
    gap: 8,
  },
  aiRecCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d7e6df',
  },
  aiRecImage: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: '#e4efec',
  },
  aiRecCopy: {
    flex: 1,
    gap: 2,
  },
  aiRecCat: {
    color: '#187c70',
    fontSize: 10,
    fontWeight: '800',
  },
  aiRecTitle: {
    color: '#173b49',
    fontSize: 13,
    fontWeight: '700',
  },
  aiRecPrice: {
    color: '#b7422f',
    fontSize: 12,
    fontWeight: '700',
  },
  aiMapCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#eef7f4',
    borderWidth: 1,
    borderColor: '#cde4dc',
  },
  aiMapAddr: {
    color: '#4d6a70',
    fontSize: 11.5,
  },
  aiMapGpsBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#b9dcd2',
  },
  aiMapGpsText: {
    color: '#176f68',
    fontSize: 11.5,
    fontWeight: '800',
  },
  aiFollowUpRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  aiFollowUpChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#e6f4f0',
    borderWidth: 1,
    borderColor: '#bfe0d6',
  },
  aiFollowUpText: {
    color: '#135f59',
    fontSize: 11.5,
    fontWeight: '700',
  },
  aiInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#dce9e4',
  },
  aiTextInput: {
    flex: 1,
    backgroundColor: '#f3f8f6',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#d0e2dc',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#173b49',
  },
  aiSendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#087e78',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiSendBtnDisabled: {
    backgroundColor: '#9abbb6',
  },
});
