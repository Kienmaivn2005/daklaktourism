import { useMemo, useState } from 'react';
import {
  Alert,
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
} from 'react-native';
import {
  activities,
  destinations,
  heroImage,
  hotels,
  tours,
  type CatalogItem,
} from './catalog';

type Screen = 'home' | 'destinations' | 'hotels' | 'experiences' | 'saved' | 'search';
type ExperienceFilter = 'tour' | 'activity';

const allItems = [...destinations, ...hotels, ...tours, ...activities];

const categoryLabels: Record<CatalogItem['category'], string> = {
  destination: 'Điểm đến',
  hotel: 'Khách sạn',
  tour: 'Tour',
  activity: 'Hoạt động',
};

const navigationItems: Array<{ screen: Screen; icon: string; label: string }> = [
  { screen: 'home', icon: '⌂', label: 'Trang chủ' },
  { screen: 'destinations', icon: '⌖', label: 'Điểm đến' },
  { screen: 'hotels', icon: '▰', label: 'Lưu trú' },
  { screen: 'experiences', icon: '✦', label: 'Trải nghiệm' },
  { screen: 'saved', icon: '♡', label: 'Đã lưu' },
];

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [experienceFilter, setExperienceFilter] =
    useState<ExperienceFilter>('tour');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);

  const normalizedQuery = appliedQuery.trim().toLocaleLowerCase('vi');
  const filterItems = (items: CatalogItem[]) =>
    normalizedQuery
      ? items.filter((item) =>
          item.title.toLocaleLowerCase('vi').includes(normalizedQuery),
        )
      : items;

  const searchResults = useMemo(
    () => filterItems(allItems),
    [normalizedQuery],
  );
  const savedItems = useMemo(
    () => allItems.filter((item) => favorites.includes(item.id)),
    [favorites],
  );

  const openWebsite = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        'Không thể mở liên kết',
        'Vui lòng thử lại sau hoặc kiểm tra kết nối mạng.',
      );
    }
  };

  const submitSearch = () => {
    setAppliedQuery(query);
    setScreen('search');
  };

  const toggleFavorite = (itemId: string) => {
    setFavorites((current) =>
      current.includes(itemId)
        ? current.filter((id) => id !== itemId)
        : [...current, itemId],
    );
  };

  const renderCards = (items: CatalogItem[], compact = false) => (
    <View style={compact ? styles.horizontalCards : styles.grid}>
      {items.map((item) => (
        <CatalogCard
          key={item.id}
          item={item}
          compact={compact}
          isSaved={favorites.includes(item.id)}
          onPress={() => setSelectedItem(item)}
          onToggleSaved={() => toggleFavorite(item.id)}
        />
      ))}
    </View>
  );

  const renderScreen = () => {
    if (screen === 'home') {
      return (
        <>
          <View style={styles.intro}>
            <Text style={styles.eyebrow}>ĐẮK LẮK TOURISM</Text>
            <Text style={styles.pageTitle}>Khám phá đại ngàn</Text>
            <Text style={styles.subtitle}>
              Điểm đến, lưu trú và trải nghiệm Tây Nguyên
            </Text>
          </View>

          <ImageBackground
            source={{ uri: heroImage }}
            style={styles.hero}
            imageStyle={styles.heroImage}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mở danh sách tour"
              onPress={() => setScreen('experiences')}
              style={StyleSheet.absoluteFill}
            />
          </ImageBackground>

          <SearchBox
            value={query}
            onChangeText={setQuery}
            onSearch={submitSearch}
          />

          <View style={styles.quickLinks}>
            <QuickLink
              icon="▰"
              label="Khách sạn"
              onPress={() => setScreen('hotels')}
            />
            <QuickLink
              icon="⌖"
              label="Điểm đến"
              onPress={() => setScreen('destinations')}
            />
            <QuickLink
              icon="✦"
              label="Tour"
              onPress={() => {
                setExperienceFilter('tour');
                setScreen('experiences');
              }}
            />
            <QuickLink
              icon="◉"
              label="Hoạt động"
              onPress={() => {
                setExperienceFilter('activity');
                setScreen('experiences');
              }}
            />
          </View>

          <SectionHeading
            title="Điểm đến hàng đầu"
            action="Xem tất cả"
            onAction={() => setScreen('destinations')}
          />
          {renderCards(destinations, true)}

          <SectionHeading
            title="Khách sạn nổi bật"
            action="Xem tất cả"
            onAction={() => setScreen('hotels')}
          />
          {renderCards(hotels.slice(0, 4), true)}

          <SectionHeading
            title="Tour được yêu thích"
            action="Xem tất cả"
            onAction={() => {
              setExperienceFilter('tour');
              setScreen('experiences');
            }}
          />
          {renderCards(tours.slice(0, 4), true)}
        </>
      );
    }

    if (screen === 'destinations') {
      const items = filterItems(destinations);
      return (
        <>
          <PageHeading
            eyebrow="LÊN LỊCH TRÌNH"
            title="Điểm đến"
            subtitle="Những điểm đến nổi bật trên website"
          />
          {items.length > 0 ? (
            renderCards(items)
          ) : (
            <EmptyState message="Không tìm thấy điểm đến phù hợp." />
          )}
        </>
      );
    }

    if (screen === 'hotels') {
      const items = filterItems(hotels);
      return (
        <>
          <PageHeading
            eyebrow="NGHỈ NGƠI THOẢI MÁI"
            title="Lưu trú"
            subtitle="Khách sạn đang được giới thiệu trên website"
          />
          {items.length > 0 ? (
            renderCards(items)
          ) : (
            <EmptyState message="Không tìm thấy khách sạn phù hợp." />
          )}
        </>
      );
    }

    if (screen === 'experiences') {
      const items = filterItems(
        experienceFilter === 'tour' ? tours : activities,
      );
      return (
        <>
          <PageHeading
            eyebrow="TRẢI NGHIỆM TÂY NGUYÊN"
            title="Tour & hoạt động"
            subtitle="Chọn hành trình phù hợp với bạn"
          />
          <View style={styles.filterPills}>
            <FilterPill
              label="Tours"
              active={experienceFilter === 'tour'}
              onPress={() => setExperienceFilter('tour')}
            />
            <FilterPill
              label="Hoạt động"
              active={experienceFilter === 'activity'}
              onPress={() => setExperienceFilter('activity')}
            />
          </View>
          {items.length > 0 ? (
            renderCards(items)
          ) : (
            <EmptyState message="Không có kết quả phù hợp." />
          )}
        </>
      );
    }

    if (screen === 'saved') {
      return (
        <>
          <PageHeading
            eyebrow="DANH SÁCH CỦA BẠN"
            title="Đã lưu"
            subtitle="Các địa điểm và dịch vụ bạn đã đánh dấu"
          />
          {savedItems.length > 0 ? (
            renderCards(savedItems)
          ) : (
            <EmptyState message="Bạn chưa lưu mục nào. Chạm vào biểu tượng trái tim trên thẻ để lưu." />
          )}
        </>
      );
    }

    return (
      <>
        <PageHeading
          eyebrow="TÌM KIẾM"
          title={appliedQuery ? `Kết quả cho “${appliedQuery}”` : 'Khám phá'}
          subtitle={`${searchResults.length} kết quả`}
        />
        {searchResults.length > 0 ? (
          renderCards(searchResults)
        ) : (
          <EmptyState message="Chưa tìm thấy nội dung phù hợp. Hãy thử từ khóa khác." />
        )}
      </>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.appFrame}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Về trang chủ"
            onPress={() => setScreen('home')}
          >
            <Image
              source={require('./assets/brand-logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </Pressable>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Gọi hotline"
            onPress={() => void openWebsite('tel:+84819006081')}
            style={styles.hotline}
          >
            <Text style={styles.hotlineIcon}>☎</Text>
            <Text style={styles.hotlineText}>08.1900.6081</Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {renderScreen()}
          <Text style={styles.sourceNote}>
            Nội dung và hình ảnh từ Đắk Lắk Tourism
          </Text>
        </ScrollView>

        <View style={styles.bottomNavigation}>
          {navigationItems.map((item) => {
            const active = screen === item.screen;
            return (
              <Pressable
                key={item.screen}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => setScreen(item.screen)}
                style={styles.navigationButton}
              >
                <Text
                  style={[
                    styles.navigationIcon,
                    active && styles.navigationIconActive,
                  ]}
                >
                  {item.icon}
                </Text>
                <Text
                  style={[
                    styles.navigationLabel,
                    active && styles.navigationLabelActive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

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
            <View style={styles.detailSheet}>
              <View style={styles.sheetHandle} />
              <Image
                source={{ uri: selectedItem.image }}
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
                <Text style={styles.detailDescription}>
                  Thông tin chi tiết, giá và tình trạng đặt chỗ được cập nhật
                  trên website.
                </Text>
                <Pressable
                  onPress={() => void openWebsite(selectedItem.href)}
                  style={({ pressed }) => [
                    styles.bookButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.bookButtonText}>
                    Xem chi tiết & đặt chỗ
                  </Text>
                  <Text style={styles.bookButtonArrow}>›</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function SearchBox({
  value,
  onChangeText,
  onSearch,
}: {
  value: string;
  onChangeText: (value: string) => void;
  onSearch: () => void;
}) {
  return (
    <View style={styles.searchBox}>
      <Text style={styles.searchIcon}>⌕</Text>
      <TextInput
        accessibilityLabel="Tìm điểm đến, khách sạn hoặc tour"
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSearch}
        placeholder="Bạn muốn đi đâu?"
        placeholderTextColor="#8a8d91"
        returnKeyType="search"
        style={styles.searchInput}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tìm kiếm"
        onPress={onSearch}
        style={({ pressed }) => [
          styles.searchButton,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.searchButtonText}>Tìm</Text>
      </Pressable>
    </View>
  );
}

function QuickLink({
  icon,
  label,
  onPress,
}: {
  icon: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.quickLink, pressed && styles.pressed]}
    >
      <View style={styles.quickIconWrap}>
        <Text style={styles.quickIcon}>{icon}</Text>
      </View>
      <Text style={styles.quickLabel}>{label}</Text>
    </Pressable>
  );
}

function SectionHeading({
  title,
  action,
  onAction,
}: {
  title: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onAction}
        hitSlop={8}
      >
        <Text style={styles.sectionAction}>{action} ›</Text>
      </Pressable>
    </View>
  );
}

function PageHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.pageHeading}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.pageTitle}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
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
      <Text style={[styles.filterText, active && styles.filterTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function CatalogCard({
  item,
  compact,
  isSaved,
  onPress,
  onToggleSaved,
}: {
  item: CatalogItem;
  compact: boolean;
  isSaved: boolean;
  onPress: () => void;
  onToggleSaved: () => void;
}) {
  return (
    <View style={[styles.card, compact && styles.compactCard]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Xem ${item.title}`}
        onPress={onPress}
      >
        <Image
          source={{ uri: item.image }}
          style={[styles.cardImage, compact && styles.compactCardImage]}
          resizeMode="cover"
        />
      </Pressable>
      <View style={styles.cardInfo}>
        <Text style={styles.cardCategory}>{categoryLabels[item.category]}</Text>
        <View style={styles.cardTitleRow}>
          <Pressable onPress={onPress} style={styles.cardTitleButton}>
            <Text numberOfLines={2} style={styles.cardTitle}>
              {item.title}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isSaved ? 'Bỏ lưu' : 'Lưu mục này'}
            onPress={onToggleSaved}
            hitSlop={8}
            style={styles.favoriteButton}
          >
            <Text
              style={[
                styles.favoriteIcon,
                isSaved && styles.favoriteIconActive,
              ]}
            >
              {isSaved ? '♥' : '♡'}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>⌕</Text>
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f4f1',
  },
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  header: {
    height: 62,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
  },
  logo: {
    width: 154,
    height: 46,
  },
  hotline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#fff3f4',
  },
  hotlineIcon: {
    color: '#c7193d',
    fontSize: 15,
  },
  hotlineText: {
    color: '#9e1733',
    fontSize: 12,
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  intro: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
  },
  eyebrow: {
    color: '#b51b38',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  pageTitle: {
    marginTop: 4,
    color: '#21252b',
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: 5,
    color: '#73777e',
    fontSize: 13,
    lineHeight: 19,
  },
  hero: {
    height: 176,
    marginHorizontal: 18,
    overflow: 'hidden',
    borderRadius: 16,
    backgroundColor: '#dedfe2',
  },
  heroImage: {
    borderRadius: 16,
  },
  searchBox: {
    height: 56,
    marginHorizontal: 18,
    marginTop: -1,
    padding: 6,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#eeeeef',
    borderRadius: 12,
    backgroundColor: '#ffffff',
  },
  searchIcon: {
    width: 36,
    color: '#777d84',
    fontSize: 25,
    textAlign: 'center',
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    height: 42,
    paddingHorizontal: 5,
    color: '#24282e',
    fontSize: 14,
  },
  searchButton: {
    minWidth: 62,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: '#c7193d',
  },
  searchButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  quickLinks: {
    paddingHorizontal: 14,
    paddingTop: 17,
    paddingBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickLink: {
    width: '24%',
    alignItems: 'center',
  },
  quickIconWrap: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: '#fff3f4',
  },
  quickIcon: {
    color: '#b51b38',
    fontSize: 23,
    fontWeight: '700',
  },
  quickLabel: {
    marginTop: 6,
    color: '#454a50',
    fontSize: 11,
    fontWeight: '600',
  },
  sectionHeading: {
    marginTop: 19,
    marginBottom: 11,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: '#24282e',
    fontSize: 17,
    fontWeight: '800',
  },
  sectionAction: {
    color: '#b51b38',
    fontSize: 12,
    fontWeight: '700',
  },
  horizontalCards: {
    paddingHorizontal: 18,
    flexDirection: 'row',
    gap: 12,
  },
  grid: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  card: {
    width: '48%',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#efeff0',
    borderRadius: 13,
    backgroundColor: '#ffffff',
  },
  compactCard: {
    width: 224,
    flexShrink: 0,
  },
  cardImage: {
    width: '100%',
    height: 116,
    backgroundColor: '#eeeeee',
  },
  compactCardImage: {
    height: 132,
  },
  cardInfo: {
    paddingHorizontal: 11,
    paddingTop: 9,
    paddingBottom: 10,
  },
  cardCategory: {
    color: '#b51b38',
    fontSize: 10,
    fontWeight: '700',
  },
  cardTitleRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cardTitleButton: {
    flex: 1,
    minHeight: 38,
  },
  cardTitle: {
    color: '#292d33',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  favoriteButton: {
    width: 25,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteIcon: {
    color: '#74777d',
    fontSize: 20,
  },
  favoriteIconActive: {
    color: '#c7193d',
  },
  pageHeading: {
    paddingHorizontal: 20,
    paddingTop: 21,
    paddingBottom: 17,
  },
  filterPills: {
    paddingHorizontal: 18,
    paddingBottom: 15,
    flexDirection: 'row',
    gap: 9,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: '#f2f2f3',
  },
  filterPillActive: {
    backgroundColor: '#c7193d',
  },
  filterText: {
    color: '#5d6268',
    fontSize: 12,
    fontWeight: '700',
  },
  filterTextActive: {
    color: '#ffffff',
  },
  emptyState: {
    minHeight: 190,
    marginHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    borderRadius: 14,
    backgroundColor: '#f8f7f5',
  },
  emptyIcon: {
    color: '#c7193d',
    fontSize: 32,
  },
  emptyText: {
    marginTop: 9,
    color: '#73777e',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  sourceNote: {
    marginTop: 24,
    paddingHorizontal: 18,
    color: '#96999d',
    fontSize: 10,
    textAlign: 'center',
  },
  bottomNavigation: {
    minHeight: 60,
    paddingTop: 7,
    paddingBottom: 4,
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#eeeeef',
    backgroundColor: '#ffffff',
  },
  navigationButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  navigationIcon: {
    color: '#8a8d91',
    fontSize: 20,
    lineHeight: 22,
  },
  navigationIconActive: {
    color: '#c7193d',
  },
  navigationLabel: {
    color: '#85898f',
    fontSize: 9,
  },
  navigationLabelActive: {
    color: '#b51b38',
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(18, 22, 28, 0.42)',
  },
  detailSheet: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingBottom: 26,
    overflow: 'hidden',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: '#ffffff',
  },
  sheetHandle: {
    width: 38,
    height: 4,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 11,
    borderRadius: 4,
    backgroundColor: '#dadbdd',
  },
  detailImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#eeeeee',
  },
  detailContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  detailHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailCategory: {
    color: '#b51b38',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  closeButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: '#f2f2f3',
  },
  closeButtonText: {
    marginTop: -2,
    color: '#4b4f55',
    fontSize: 22,
    lineHeight: 25,
  },
  detailTitle: {
    marginTop: 6,
    color: '#24282e',
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 27,
  },
  detailDescription: {
    marginTop: 8,
    color: '#73777e',
    fontSize: 13,
    lineHeight: 20,
  },
  bookButton: {
    height: 48,
    marginTop: 18,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    backgroundColor: '#c7193d',
  },
  bookButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  bookButtonArrow: {
    color: '#ffffff',
    fontSize: 22,
  },
  pressed: {
    opacity: 0.82,
  },
});
