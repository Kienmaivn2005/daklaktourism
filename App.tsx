import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Image,
  ImageBackground,
  Linking,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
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

type Screen = 'home' | 'browse' | 'search' | 'saved';
type BookingKind = 'hotel' | 'tour' | 'activity' | 'service' | 'car';
type SortOrder = 'recommended' | 'recent' | 'name-asc' | 'price-asc' | 'price-desc';

const categoryLabels: Record<CatalogCategory, string> = {
  destination: 'Điểm đến',
  hotel: 'Khách sạn',
  tour: 'Tour',
  activity: 'Hoạt động',
  service: 'Dịch vụ',
  article: 'Bài viết',
};

const categoryIcons: Record<CatalogCategory, string> = {
  destination: '⌖',
  hotel: '⌂',
  tour: '✦',
  activity: '◉',
  service: '↗',
  article: '▤',
};

const bookingTabs: Array<{ kind: BookingKind; label: string; icon: string }> = [
  { kind: 'hotel', label: 'Khách sạn', icon: '⌂' },
  { kind: 'tour', label: 'Tour', icon: '✦' },
  { kind: 'activity', label: 'Hoạt động', icon: '◉' },
  { kind: 'service', label: 'Dịch vụ', icon: '◇' },
  { kind: 'car', label: 'Thuê xe', icon: '↗' },
];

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
  hotel: '/luu-tru/khach-san/',
  tour: '/tours/',
  activity: '/hoat-dong/hoat-dong-du-lich/',
  service: '/dich-vu/dich-vu-du-lich/',
  car: '/',
};

const bookingTaxonomies: Record<BookingKind, RegExp> = {
  hotel: /hotel.?theme/i,
  tour: /tour.?type/i,
  activity: /duration/i,
  service: /amenit/i,
  car: /category.?cars/i,
};

function facetKey(facet: CatalogFacet): string {
  return `${facet.taxonomy}:${facet.slug}`;
}

function itemActionLabel(category: CatalogCategory): string {
  if (category === 'tour') return 'Xem lịch trình';
  if (category === 'service') return 'Xem dịch vụ';
  if (category === 'article') return 'Đọc bài viết';
  return 'Xem chi tiết';
}

function itemDetailActionLabel(category: CatalogCategory): string {
  if (category === 'tour') return 'Xem lịch trình và đặt tour';
  if (category === 'service') return 'Xem dịch vụ trên website';
  if (category === 'article') return 'Đọc bài viết trên website';
  return 'Xem chi tiết trên website';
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

function buildBookingUrl(input: {
  kind: BookingKind;
  locationName: string;
  locationId: number | null;
  startDate: string;
  endDate: string;
  rooms: number;
  adults: number;
  children: number;
  pickupTime: string;
  dropoffTime: string;
  facet: CatalogFacet | null;
}): string {
  const params = new URLSearchParams();
  const start = websiteDate(input.startDate);
  const end = websiteDate(input.endDate);
  const startRange = websiteDateRange(input.startDate);
  const endRange = websiteDateRange(input.endDate);

  if (input.locationName.trim()) {
    params.set('location_name', input.locationName.trim());
  }
  if (input.locationId !== null) {
    params.set('location_id', String(input.locationId));
  }
  if (input.facet) {
    params.set(`taxonomy[${input.facet.taxonomy}]`, String(input.facet.id));
  }

  if (input.kind === 'car') {
    if (start) params.set('pick-up-date', start);
    if (end) params.set('drop-off-date', end);
    params.set('pick-up-time', input.pickupTime);
    params.set('drop-off-time', input.dropoffTime);
  } else {
    if (start) params.set('start', start);
    if (end) params.set('end', end);
    if (startRange && endRange) {
      params.set('date', `${startRange}-${endRange}`);
    }
    if (input.kind === 'hotel') {
      params.set('room_num_search', String(input.rooms));
      params.set('adult_number', String(input.adults));
      params.set('child_number', String(input.children));
    }
    if (input.kind === 'service') {
      params.set('adult_number', String(input.adults));
      params.set('child_number', String(input.children));
    }
  }

  const query = params.toString();
  return `${siteUrl}${bookingPaths[input.kind]}${query ? `?${query}` : ''}`;
}

export default function App() {
  const { width } = useWindowDimensions();
  const isWide = width >= 960;
  const isCompactHeader = width < 400;
  const cardWidth = width >= 1200 ? '23.8%' : width >= 760 ? '31.7%' : '48.3%';
  const [items, setItems] = useState<CatalogItem[]>(fallbackCatalog);
  const [locations, setLocations] = useState<SiteLocation[]>([]);
  const [isLive, setIsLive] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [initialSyncComplete, setInitialSyncComplete] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [screen, setScreen] = useState<Screen>('home');
  const [category, setCategory] = useState<CatalogCategory>('hotel');
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedFacets, setSelectedFacets] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState<SortOrder>('recommended');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minStars, setMinStars] = useState(0);

  useEffect(() => {
    let active = true;
    let loading = false;

    const syncCatalog = async () => {
      if (loading) return;
      loading = true;
      setSyncing(true);
      try {
        const catalog = await fetchLiveCatalog();
        if (active) {
          setItems(catalog.items);
          setLocations(catalog.locations);
          setIsLive(true);
          setSyncError('');
          setLastUpdated(catalog.updatedAt ?? new Date().toISOString());
        }
      } catch {
        if (active) {
          setSyncError('Không thể tải dữ liệu live. Kiểm tra API WordPress và kết nối mạng.');
        }
      } finally {
        loading = false;
        if (active) {
          setSyncing(false);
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
  }, [refreshKey]);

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
    setFavorites((current) =>
      current.includes(itemId)
        ? current.filter((id) => id !== itemId)
        : [...current, itemId],
    );
  };

  const openWebsite = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Không mở được liên kết', 'Hãy kiểm tra kết nối mạng rồi thử lại.');
    }
  };

  const syncBanner = (
    <SyncBanner
      isLive={isLive}
      syncing={syncing}
      lastUpdated={lastUpdated}
      error={syncError}
      onRefresh={() => setRefreshKey((current) => current + 1)}
    />
  );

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
            (isLive && screen === 'browse' && category === 'article'
              ? 'Cập nhật plugin WordPress lên phiên bản 1.1 để đồng bộ bài viết.'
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
              width={width >= 960 ? 286 : Math.min(width * 0.74, 310)}
              isSaved={favorites.includes(item.id)}
              onPress={() => setSelectedItem(item)}
              onToggleSaved={() => toggleFavorite(item.id)}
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
            width={cardWidth}
            isSaved={favorites.includes(item.id)}
            onPress={() => setSelectedItem(item)}
            onToggleSaved={() => toggleFavorite(item.id)}
          />
        ))}
      </View>
    );
  };

  const renderHome = () => (
    <>
      <ImageBackground
        source={{ uri: heroImage }}
        style={[styles.hero, { height: width >= 960 ? 410 : width >= 600 ? 330 : 270 }]}
        imageStyle={styles.heroImage}
        resizeMode="cover"
      >
        <View style={[styles.heroShade, width < 760 && styles.heroShadeMobile]}>
          <View style={[styles.heroCopy, width < 760 && styles.heroCopyMobile]}>
            <Text style={styles.heroEyebrow}>ĐẮK LẮK · TÂY NGUYÊN</Text>
            <Text
              style={[
                styles.heroTitle,
                width < 400 && styles.heroTitleCompact,
                isWide && styles.heroTitleWide,
              ]}
            >
              Chạm vào đại ngàn
            </Text>
            <Text style={styles.heroSubtitle}>
              Tour bản địa, trải nghiệm thật và dịch vụ trọn hành trình.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => openCategory('tour')}
              style={({ pressed }) => [styles.heroButton, pressed && styles.pressed]}
            >
              <Text style={styles.heroButtonText}>Khám phá tour</Text>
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
          facets={allFacets}
          fallbackLocations={destinations.map((item) => ({
            id: 0,
            name: item.title,
            slug: item.id,
          }))}
          onSearch={(url) => void openWebsite(url)}
        />
      </View>

      {syncBanner}

      <View style={styles.quickCategories}>
        {browseCategories.map((entry) => (
          <QuickCategory
            key={entry.category}
            icon={categoryIcons[entry.category]}
            title={entry.title}
            count={items.filter((item) => item.category === entry.category).length}
            onPress={() => openCategory(entry.category)}
          />
        ))}
      </View>

      <SectionHeading
        title="Tour khám phá Đắk Lắk"
        subtitle="Chọn hành trình phù hợp, bắt đầu chuyến đi đáng nhớ."
        action="Tất cả tour"
        onAction={() => openCategory('tour')}
      />
      {renderCards(items.filter((item) => item.category === 'tour').slice(0, 8), true)}

      <SectionHeading
        title="Dịch vụ du lịch"
        subtitle="Mọi tiện ích cần thiết, sẵn sàng đồng hành cùng bạn."
        action="Xem dịch vụ"
        onAction={() => openCategory('service')}
      />
      {renderCards(items.filter((item) => item.category === 'service').slice(0, 8), true)}

      <SectionHeading
        title="Trải nghiệm bản địa"
        subtitle="Văn hóa, thiên nhiên và nhịp sống Tây Nguyên."
        action="Xem trải nghiệm"
        onAction={() => openCategory('activity')}
      />
      {renderCards(items.filter((item) => item.category === 'activity').slice(0, 8), true)}

      {(isLive || items.some((item) => item.category === 'article')) && (
        <>
          <SectionHeading
            title="Cẩm nang & bài viết"
            subtitle="Kinh nghiệm, điểm đến và câu chuyện du lịch mới nhất."
            action="Tất cả bài viết"
            onAction={() => openCategory('article')}
          />
          {renderCards(
            items.filter((item) => item.category === 'article').slice(0, 8),
            true,
            isLive
              ? 'Cập nhật plugin WordPress lên phiên bản 1.1 để đồng bộ bài viết.'
              : undefined,
          )}
        </>
      )}

      <SectionHeading
        title="Điểm đến được yêu thích"
        subtitle="Những nơi đáng để bắt đầu hành trình."
        action="Xem tất cả"
        onAction={() => openCategory('destination')}
      />
      {renderCards(items.filter((item) => item.category === 'destination').slice(0, 8), true)}

      <SectionHeading
        title="Nghỉ ngơi thật trọn vẹn"
        subtitle="Chọn nơi lưu trú phù hợp cho chuyến đi."
        action="Tất cả khách sạn"
        onAction={() => openCategory('hotel')}
      />
      {renderCards(items.filter((item) => item.category === 'hotel').slice(0, 8), true)}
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
            <Text style={styles.filterButtonIcon}>☷</Text>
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

        {screen !== 'saved' && syncBanner}
        {renderCards(filteredItems)}
      </>
    );
  };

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
            <Text style={styles.hotlineIcon}>☎</Text>
            <Text style={[styles.hotlineText, isCompactHeader && styles.hotlineTextCompact]}>
              081 900 6081
            </Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            isWide && styles.scrollContentWide,
            !isWide && styles.scrollContentMobile,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {screen === 'home' ? renderHome() : renderListing()}
          <View style={styles.footer}>
            <Text style={styles.footerBrand}>ĐẮK LẮK TOURISM</Text>
            <Text style={styles.footerText}>
              Nội dung và hình ảnh từ website chính thức.
            </Text>
          </View>
        </ScrollView>

        {!isWide && (
          <View style={styles.bottomNavigation}>
            <NavigationButton
              icon="⌂"
              label="Trang chủ"
              active={screen === 'home'}
              onPress={() => setScreen('home')}
            />
            <NavigationButton
              icon="⌖"
              label="Điểm đến"
              active={screen === 'browse' && category === 'destination'}
              onPress={() => openCategory('destination')}
            />
            <NavigationButton
              icon="▣"
              label="Lưu trú"
              active={screen === 'browse' && category === 'hotel'}
              onPress={() => openCategory('hotel')}
            />
            <NavigationButton
              icon="✦"
              label="Trải nghiệm"
              active={screen === 'browse' && ['tour', 'activity', 'service'].includes(category)}
              onPress={() => openCategory('tour')}
            />
            <NavigationButton
              icon="♡"
              label="Đã lưu"
              active={screen === 'saved'}
              onPress={() => setScreen('saved')}
            />
          </View>
        )}
      </View>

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
              <View style={styles.sheetHandle} />
              <Image
                source={{ uri: selectedItem.image }}
                style={[styles.detailImage, { height: width >= 960 ? 340 : 230 }]}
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
                  <Text style={styles.detailPrice}>{formatPrice(selectedItem.price)}</Text>
                )}
                <Text style={styles.detailDescription}>
                  {selectedItem.excerpt ||
                    'Xem thông tin mới nhất, giá và tình trạng đặt chỗ trên website.'}
                </Text>
                <View style={styles.detailTags}>
                  {(selectedItem.facets ?? []).slice(0, 5).map((facet) => (
                    <View key={facetKey(facet)} style={styles.detailTag}>
                      <Text style={styles.detailTagText}>{facet.name}</Text>
                    </View>
                  ))}
                </View>
                <Pressable
                  accessibilityRole="link"
                  onPress={() => void openWebsite(selectedItem.href)}
                  style={({ pressed }) => [styles.bookButton, pressed && styles.pressed]}
                >
                  <Text style={styles.bookButtonText}>
                    {itemDetailActionLabel(selectedItem.category)}
                  </Text>
                  <Text style={styles.bookButtonArrow}>→</Text>
                </Pressable>
              </View>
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
      <Text style={styles.searchIcon}>⌕</Text>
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
          <Text style={styles.clearSearch}>×</Text>
        </Pressable>
      )}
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
  const [kind, setKind] = useState<BookingKind>('tour');
  const [locationName, setLocationName] = useState('');
  const [locationId, setLocationId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [rooms, setRooms] = useState(1);
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [pickupTime, setPickupTime] = useState('07:00 AM');
  const [dropoffTime, setDropoffTime] = useState('07:00 AM');
  const [selectedFacet, setSelectedFacet] = useState<CatalogFacet | null>(null);
  const [locationFocused, setLocationFocused] = useState(false);

  const locationOptions = locations.length > 0 ? locations : fallbackLocations;
  const locationMatches = locationOptions
    .filter((location) =>
      location.name.toLocaleLowerCase('vi').includes(locationName.trim().toLocaleLowerCase('vi')),
    )
    .slice(0, 5);
  const filterOptions = facets.filter((facet) =>
    bookingTaxonomies[kind].test(facet.taxonomy),
  );

  const selectKind = (nextKind: BookingKind) => {
    setKind(nextKind);
    setSelectedFacet(null);
  };

  const submit = () => {
    onSearch(
      buildBookingUrl({
        kind,
        locationName,
        locationId,
        startDate,
        endDate,
        rooms,
        adults,
        children,
        pickupTime,
        dropoffTime,
        facet: selectedFacet,
      }),
    );
  };

  return (
    <View style={styles.bookingCard}>
      <View style={styles.bookingTop}>
        <View>
          <Text style={styles.bookingEyebrow}>LÊN KẾ HOẠCH</Text>
          <Text style={styles.bookingTitle}>Chuyến đi của bạn</Text>
        </View>
        <Text style={styles.bookingHint}>Tìm kiếm trên website chính thức</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.bookingTabs}
      >
        {bookingTabs.map((tab) => (
          <Pressable
            key={tab.kind}
            accessibilityRole="button"
            onPress={() => selectKind(tab.kind)}
            style={[styles.bookingTab, kind === tab.kind && styles.bookingTabActive]}
          >
            <Text style={[styles.bookingTabIcon, kind === tab.kind && styles.bookingTabTextActive]}>
              {tab.icon}
            </Text>
            <Text style={[styles.bookingTabText, kind === tab.kind && styles.bookingTabTextActive]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.bookingFields}>
        <View style={[styles.bookingField, styles.locationField]}>
          <Text style={styles.fieldLabel}>ĐIỂM ĐẾN</Text>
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
            style={styles.bookingInput}
          />
          {locationFocused && locationMatches.length > 0 && (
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
                  <Text style={styles.suggestionIcon}>⌖</Text>
                  <Text style={styles.suggestionText}>{location.name}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <BookingDateField
          label={kind === 'car' ? 'NGÀY NHẬN XE' : kind === 'hotel' ? 'NHẬN PHÒNG' : 'KHỞI HÀNH'}
          value={startDate}
          placeholder="dd/mm/yyyy"
          onChangeText={setStartDate}
        />
        <BookingDateField
          label={kind === 'car' ? 'NGÀY TRẢ XE' : kind === 'hotel' ? 'TRẢ PHÒNG' : 'KẾT THÚC'}
          value={endDate}
          placeholder="dd/mm/yyyy"
          onChangeText={setEndDate}
        />

        {kind === 'car' ? (
          <>
            <BookingDateField
              label="GIỜ NHẬN"
              value={pickupTime}
              placeholder="07:00 AM"
              onChangeText={setPickupTime}
            />
            <BookingDateField
              label="GIỜ TRẢ"
              value={dropoffTime}
              placeholder="07:00 AM"
              onChangeText={setDropoffTime}
            />
          </>
        ) : (
          <View style={styles.guestFields}>
            {kind === 'hotel' && (
              <GuestCounter label="Phòng" value={rooms} min={1} onChange={setRooms} />
            )}
            {(kind === 'hotel' || kind === 'service') && (
              <>
                <GuestCounter label="Người lớn" value={adults} min={1} onChange={setAdults} />
                <GuestCounter label="Trẻ em" value={children} min={0} onChange={setChildren} />
              </>
            )}
          </View>
        )}
      </View>

      {filterOptions.length > 0 && (
        <View style={styles.bookingFacetBlock}>
          <Text style={styles.fieldLabel}>GỢI Ý {filterOptions[0].group.toLocaleUpperCase('vi')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.facetChips}>
            {filterOptions.slice(0, 12).map((facet) => {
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

      <Pressable
        accessibilityRole="button"
        onPress={submit}
        style={({ pressed }) => [styles.bookingSubmit, pressed && styles.pressed]}
      >
        <Text style={styles.bookingSubmitIcon}>⌕</Text>
        <Text style={styles.bookingSubmitText}>Tìm {bookingTabs.find((tab) => tab.kind === kind)?.label.toLowerCase()}</Text>
      </Pressable>
    </View>
  );
}

function BookingDateField({
  label,
  value,
  placeholder,
  onChangeText,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
}) {
  return (
    <View style={styles.bookingField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8c9792"
        style={styles.bookingInput}
      />
    </View>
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
          <Text style={styles.counterButtonText}>−</Text>
        </Pressable>
        <Text style={styles.counterValue}>{value}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Tăng ${label}`}
          onPress={() => onChange(value + 1)}
          style={styles.counterButton}
        >
          <Text style={styles.counterButtonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

function SyncBanner({
  isLive,
  syncing,
  lastUpdated,
  error,
  onRefresh,
}: {
  isLive: boolean;
  syncing: boolean;
  lastUpdated: string | null;
  error: string;
  onRefresh: () => void;
}) {
  return (
    <View style={[styles.syncBanner, isLive ? styles.syncBannerLive : styles.syncBannerFallback]}>
      <View style={styles.syncIndicator} />
      <View style={styles.syncCopy}>
        <Text style={styles.syncTitle}>
          {isLive ? 'Đang kết nối nội dung website' : 'Dữ liệu live chưa được bật'}
        </Text>
        <Text style={styles.syncDescription}>
          {error
            ? `${error}${isLive ? '' : ' Nếu chưa cài plugin, hãy kích hoạt Dak Lak Tourism Mobile Catalog API trên WordPress.'}`
            : isLive
              ? `Tự kiểm tra cập nhật mỗi 5 phút${lastUpdated ? ` · ${formatUpdatedAt(lastUpdated)}` : ''}`
              : 'Đang hiển thị danh sách dự phòng. Cài plugin WordPress trong thư mục wordpress-plugin để đồng bộ.'}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Đồng bộ nội dung"
        onPress={onRefresh}
        disabled={syncing}
        style={styles.syncAction}
      >
        {syncing ? (
          <ActivityIndicator size="small" color="#315e49" />
        ) : (
          <Text style={styles.syncActionText}>Đồng bộ</Text>
        )}
      </Pressable>
    </View>
  );
}

function QuickCategory({
  icon,
  title,
  count,
  onPress,
}: {
  icon: string;
  title: string;
  count: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.quickCategory, pressed && styles.pressed]}
    >
      <View style={styles.quickCategoryIcon}>
        <Text style={styles.quickCategoryGlyph}>{icon}</Text>
      </View>
      <View style={styles.quickCategoryCopy}>
        <Text style={styles.quickCategoryTitle}>{title}</Text>
        <Text style={styles.quickCategoryCount}>{count} mục</Text>
      </View>
      <Text style={styles.quickCategoryArrow}>›</Text>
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
}: {
  item: CatalogItem;
  width: number | string;
  isSaved: boolean;
  onPress: () => void;
  onToggleSaved: () => void;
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
              <Text style={styles.cardImageFallbackIcon}>{categoryIcons[item.category]}</Text>
              <Text style={styles.cardImageFallbackLabel}>Đắk Lắk Tourism</Text>
            </View>
          ) : (
            <Image
              source={{ uri: item.image }}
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
            <Text style={styles.cardPrice}>{formatPrice(item.price)}</Text>
          ) : (
            <Text style={styles.cardLink}>{itemActionLabel(item.category)}</Text>
          )}
          {item.rating !== undefined && item.rating > 0 && (
            <Text style={styles.cardRating}>★ {item.rating.toFixed(1)}</Text>
          )}
        </View>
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
  icon: string;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.navigationButton}
    >
      <Text style={[styles.navigationIcon, active && styles.navigationIconActive]}>{icon}</Text>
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
  return `${new Intl.NumberFormat('vi-VN').format(price)} ₫`;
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

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'vừa cập nhật';
  return `cập nhật ${new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)}`;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f6f2',
  },
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 1480,
    alignSelf: 'center',
    backgroundColor: '#f5f6f2',
  },
  header: {
    minHeight: 76,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e8ebe6',
    zIndex: 2,
  },
  headerCompact: {
    paddingHorizontal: 12,
    gap: 8,
  },
  brand: {
    width: 184,
    height: 58,
    justifyContent: 'center',
  },
  brandCompact: {
    width: 132,
  },
  logo: {
    width: 178,
    height: 54,
  },
  logoCompact: {
    width: 132,
    height: 48,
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
    minHeight: 42,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 24,
    backgroundColor: '#fcefed',
  },
  hotlineCompact: {
    minHeight: 38,
    paddingHorizontal: 9,
    gap: 5,
  },
  hotlineIcon: {
    color: '#b62931',
    fontSize: 15,
  },
  hotlineText: {
    color: '#9e272c',
    fontSize: 12,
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
    paddingBottom: 96,
  },
  hero: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: 22,
    backgroundColor: '#345945',
  },
  heroImage: {
    borderRadius: 22,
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
    paddingHorizontal: 20,
    paddingVertical: 20,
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
    color: '#e3d1a5',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2.2,
  },
  heroTitle: {
    marginTop: 10,
    color: '#ffffff',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -1,
    lineHeight: 42,
  },
  heroTitleWide: {
    fontSize: 52,
    lineHeight: 58,
  },
  heroTitleCompact: {
    fontSize: 28,
    lineHeight: 34,
  },
  heroSubtitle: {
    maxWidth: 410,
    marginTop: 8,
    color: '#f4f4ed',
    fontSize: 15,
    lineHeight: 23,
  },
  heroButton: {
    minHeight: 46,
    alignSelf: 'flex-start',
    marginTop: 21,
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderRadius: 24,
    backgroundColor: '#d34a3d',
  },
  heroButtonText: {
    color: '#ffffff',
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
    marginTop: -34,
    paddingHorizontal: 12,
  },
  bookingCard: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
    borderWidth: 1,
    borderColor: '#e8ebe6',
    borderRadius: 18,
    backgroundColor: '#ffffff',
    shadowColor: '#1b3426',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 3,
  },
  bookingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  bookingEyebrow: {
    color: '#a44a39',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  bookingTitle: {
    marginTop: 3,
    color: '#1c2a22',
    fontSize: 19,
    fontWeight: '800',
  },
  bookingHint: {
    color: '#7d8881',
    fontSize: 11,
  },
  bookingTabs: {
    paddingTop: 14,
    paddingBottom: 12,
    gap: 7,
  },
  bookingTab: {
    minHeight: 38,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 20,
    backgroundColor: '#f5f7f3',
  },
  bookingTabActive: {
    backgroundColor: '#214f37',
  },
  bookingTabIcon: {
    color: '#597464',
    fontSize: 15,
  },
  bookingTabText: {
    color: '#58655d',
    fontSize: 12,
    fontWeight: '700',
  },
  bookingTabTextActive: {
    color: '#ffffff',
  },
  bookingFields: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  bookingField: {
    flexGrow: 1,
    flexBasis: 130,
    minWidth: 112,
    minHeight: 68,
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e4e9e3',
    borderRadius: 11,
    backgroundColor: '#ffffff',
  },
  locationField: {
    position: 'relative',
    flexGrow: 1.8,
    flexBasis: 210,
    zIndex: 3,
  },
  fieldLabel: {
    color: '#7d8981',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  bookingInput: {
    minWidth: 0,
    padding: 0,
    marginTop: 5,
    color: '#23352a',
    fontSize: 13,
    fontWeight: '600',
  },
  suggestions: {
    position: 'absolute',
    top: 72,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#e4e9e3',
    borderRadius: 11,
    backgroundColor: '#ffffff',
    shadowColor: '#132719',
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
  suggestionIcon: {
    color: '#467252',
    fontSize: 16,
  },
  suggestionText: {
    color: '#26372c',
    fontSize: 13,
  },
  guestFields: {
    flexGrow: 1,
    flexBasis: 235,
    minWidth: 220,
    flexDirection: 'row',
    gap: 8,
  },
  guestCounter: {
    flex: 1,
    minWidth: 85,
    minHeight: 68,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#e4e9e3',
    borderRadius: 11,
    backgroundColor: '#ffffff',
  },
  counterControls: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counterButton: {
    width: 25,
    height: 25,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e0e6df',
    borderRadius: 8,
  },
  counterButtonText: {
    color: '#365e43',
    fontSize: 16,
    fontWeight: '700',
  },
  counterValue: {
    color: '#26372c',
    fontSize: 13,
    fontWeight: '800',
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
    borderColor: '#285a3d',
    backgroundColor: '#e7f0e8',
  },
  facetChipText: {
    color: '#59685e',
    fontSize: 11,
    fontWeight: '600',
  },
  facetChipTextActive: {
    color: '#1c5235',
    fontWeight: '800',
  },
  bookingSubmit: {
    minHeight: 47,
    marginTop: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 11,
    backgroundColor: '#c8473a',
  },
  bookingSubmitIcon: {
    color: '#ffffff',
    fontSize: 19,
  },
  bookingSubmitText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  syncBanner: {
    marginTop: 18,
    marginHorizontal: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
  },
  syncBannerLive: {
    borderColor: '#d4e4d7',
    backgroundColor: '#edf6ee',
  },
  syncBannerFallback: {
    borderColor: '#f0d8c6',
    backgroundColor: '#fff8ef',
  },
  syncIndicator: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#43885a',
  },
  syncCopy: {
    flex: 1,
    minWidth: 0,
  },
  syncTitle: {
    color: '#2c4834',
    fontSize: 12,
    fontWeight: '800',
  },
  syncDescription: {
    marginTop: 2,
    color: '#728077',
    fontSize: 10,
    lineHeight: 15,
  },
  syncAction: {
    minWidth: 58,
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 9,
    borderRadius: 9,
    backgroundColor: 'rgba(48, 101, 62, 0.1)',
  },
  syncActionText: {
    color: '#315e49',
    fontSize: 10,
    fontWeight: '800',
  },
  quickCategories: {
    marginTop: 18,
    paddingHorizontal: 4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  quickCategory: {
    width: '48.7%',
    minHeight: 68,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#e6ebe4',
    borderRadius: 13,
    backgroundColor: '#ffffff',
  },
  quickCategoryIcon: {
    width: 39,
    height: 39,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#edf4ee',
  },
  quickCategoryGlyph: {
    color: '#356647',
    fontSize: 20,
    fontWeight: '700',
  },
  quickCategoryCopy: {
    flex: 1,
  },
  quickCategoryTitle: {
    color: '#23372a',
    fontSize: 12,
    fontWeight: '800',
  },
  quickCategoryCount: {
    marginTop: 3,
    color: '#8a958d',
    fontSize: 10,
  },
  quickCategoryArrow: {
    color: '#87938b',
    fontSize: 20,
  },
  sectionHeading: {
    marginTop: 27,
    marginBottom: 13,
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
    color: '#1f3025',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    marginTop: 3,
    color: '#78837b',
    fontSize: 12,
    lineHeight: 18,
  },
  sectionAction: {
    paddingBottom: 2,
    color: '#a94739',
    fontSize: 11,
    fontWeight: '800',
  },
  horizontalCards: {
    paddingHorizontal: 4,
    paddingBottom: 3,
    gap: 13,
  },
  grid: {
    paddingHorizontal: 4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  card: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e9e4',
    borderRadius: 15,
    backgroundColor: '#ffffff',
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
    height: 178,
    backgroundColor: '#dce4dc',
  },
  cardImageFallback: {
    height: 178,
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
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.94)',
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
    width: 33,
    height: 33,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.96)',
  },
  favoriteIcon: {
    color: '#536158',
    fontSize: 19,
  },
  favoriteIconActive: {
    color: '#c8473a',
  },
  cardInfo: {
    minHeight: 105,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  cardTitle: {
    minHeight: 37,
    color: '#24352a',
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
  },
  cardExcerpt: {
    marginTop: 5,
    color: '#78837b',
    fontSize: 10,
    lineHeight: 15,
  },
  articleDate: {
    marginTop: 7,
    color: '#8a6c58',
    fontSize: 10,
    fontWeight: '700',
  },
  cardFooter: {
    minHeight: 20,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardPrice: {
    color: '#ae4939',
    fontSize: 12,
    fontWeight: '900',
  },
  cardLink: {
    color: '#53735e',
    fontSize: 10,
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
    backgroundColor: '#214f37',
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
    minHeight: 47,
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
    color: '#698174',
    fontSize: 22,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 8,
    color: '#24352a',
    fontSize: 12,
  },
  clearSearch: {
    color: '#758178',
    fontSize: 20,
  },
  filterButton: {
    minHeight: 47,
    paddingHorizontal: 13,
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
    color: '#315e49',
    fontSize: 17,
  },
  filterButtonText: {
    color: '#315e49',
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
    fontSize: 20,
    fontWeight: '900',
  },
  filterSubtitle: {
    marginTop: 3,
    color: '#849087',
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
    fontSize: 13,
    fontWeight: '800',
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
    borderColor: '#315e49',
    backgroundColor: '#e7f1e8',
  },
  filterPillText: {
    color: '#5e6c63',
    fontSize: 11,
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: '#26553a',
    fontWeight: '800',
  },
  priceFields: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priceInput: {
    flex: 1,
    minHeight: 42,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e1e8e0',
    borderRadius: 10,
    color: '#23352a',
    fontSize: 12,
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
    maxHeight: '91%',
    alignSelf: 'center',
    paddingBottom: 24,
    overflow: 'hidden',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: '#ffffff',
  },
  detailSheetWide: {
    width: '100%',
    maxWidth: 760,
    marginBottom: 30,
    borderRadius: 22,
  },
  detailImage: {
    width: '100%',
    backgroundColor: '#e5eee6',
  },
  detailContent: {
    paddingHorizontal: 22,
    paddingTop: 16,
  },
  detailHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailCategory: {
    color: '#a44a39',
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
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 29,
  },
  detailPrice: {
    marginTop: 7,
    color: '#a94739',
    fontSize: 16,
    fontWeight: '900',
  },
  detailDescription: {
    marginTop: 9,
    color: '#68756d',
    fontSize: 12,
    lineHeight: 19,
  },
  detailTags: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  detailTag: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#edf4ee',
  },
  detailTagText: {
    color: '#3e684b',
    fontSize: 9,
    fontWeight: '700',
  },
  bookButton: {
    minHeight: 48,
    marginTop: 16,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 11,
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
    marginTop: 34,
    alignItems: 'center',
  },
  footerBrand: {
    color: '#63776a',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  footerText: {
    marginTop: 4,
    color: '#98a19b',
    fontSize: 10,
  },
  bottomNavigation: {
    minHeight: 66,
    paddingTop: 6,
    paddingBottom: 5,
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#e5eae4',
    backgroundColor: '#ffffff',
  },
  navigationButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  navigationIcon: {
    color: '#87938b',
    fontSize: 19,
    lineHeight: 22,
  },
  navigationIconActive: {
    color: '#2d6342',
  },
  navigationLabel: {
    color: '#88928b',
    fontSize: 9,
  },
  navigationLabelActive: {
    color: '#2d6342',
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.82,
  },
});
