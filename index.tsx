import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  Pressable,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";

import { CURRENCIES, getCurrencyByCode, Currency } from "@/src/data/currencies";
import { storage } from "@/src/utils/storage";

const FAVORITES_KEY = "fav_currencies_v1";
const SOURCE_KEY = "source_currency_v1";
const TARGET_KEY = "target_currency_v1";

type PickerMode = "source" | "target" | null;

export default function Index() {
  const [source, setSource] = useState<string>("USD");
  const [target, setTarget] = useState<string>("TRY");
  const [amount, setAmount] = useState<string>("1");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [search, setSearch] = useState<string>("");
  const [pickerMode, setPickerMode] = useState<PickerMode>(null);

  useEffect(() => {
    (async () => {
      const favs = await storage.getItem<string>(FAVORITES_KEY, "");
      if (favs) {
        try {
          const parsed = JSON.parse(favs);
          if (Array.isArray(parsed)) setFavorites(parsed);
        } catch {}
      }
      const s = await storage.getItem<string>(SOURCE_KEY, "");
      const t = await storage.getItem<string>(TARGET_KEY, "");
      if (s) setSource(s);
      if (t) setTarget(t);
    })();
  }, []);

  const persistFavs = useCallback((list: string[]) => {
    storage.setItem(FAVORITES_KEY, JSON.stringify(list));
  }, []);

  const toggleFavorite = useCallback(
    (code: string) => {
      setFavorites((prev) => {
        const next = prev.includes(code)
          ? prev.filter((c) => c !== code)
          : [...prev, code];
        persistFavs(next);
        return next;
      });
    },
    [persistFavs],
  );

  const sourceCur = getCurrencyByCode(source) || CURRENCIES[0];
  const targetCur = getCurrencyByCode(target) || CURRENCIES[1];

  const converted = useMemo(() => {
    const num = parseFloat(amount.replace(",", "."));
    if (isNaN(num) || !sourceCur || !targetCur) return "0";
    const inUsd = num / sourceCur.rate;
    const out = inUsd * targetCur.rate;
    if (out === 0) return "0";
    if (out >= 100) return out.toFixed(2);
    if (out >= 1) return out.toFixed(3);
    return out.toFixed(4);
  }, [amount, sourceCur, targetCur]);

  const swap = () => {
    setSource(target);
    setTarget(source);
    storage.setItem(SOURCE_KEY, target);
    storage.setItem(TARGET_KEY, source);
  };

  const selectCurrency = (code: string) => {
    if (pickerMode === "source") {
      setSource(code);
      storage.setItem(SOURCE_KEY, code);
    } else if (pickerMode === "target") {
      setTarget(code);
      storage.setItem(TARGET_KEY, code);
    }
    setPickerMode(null);
    setSearch("");
  };

  const sortedList = useMemo(() => {
    const favSet = new Set(favorites);
    const favs = CURRENCIES.filter((c) => favSet.has(c.code));
    const others = CURRENCIES.filter((c) => !favSet.has(c.code)).sort((a, b) =>
      a.code.localeCompare(b.code),
    );
    return [...favs, ...others];
  }, [favorites]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedList;
    return sortedList.filter(
      (c) =>
        c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q),
    );
  }, [sortedList, search]);

  const rateAgainstSource = (c: Currency) => {
    const r = c.rate / sourceCur.rate;
    if (r >= 1000) return r.toFixed(0);
    if (r >= 100) return r.toFixed(2);
    if (r >= 1) return r.toFixed(3);
    return r.toFixed(4);
  };

  const renderItem = ({ item }: { item: Currency }) => {
    const isFav = favorites.includes(item.code);
    const isSelected = item.code === source || item.code === target;
    return (
      <TouchableOpacity
        testID={`currency-list-item-${item.code}`}
        activeOpacity={0.7}
        onPress={() => {
          setTarget(item.code);
          storage.setItem(TARGET_KEY, item.code);
        }}
        style={[styles.listItem, isSelected && styles.listItemSelected]}
      >
        <View style={styles.listItemLeft}>
          <Text style={styles.flag}>{item.flag}</Text>
          <View>
            <Text style={styles.code}>{item.code}</Text>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
          </View>
        </View>
        <View style={styles.listItemRight}>
          <Text style={styles.rateValue}>{rateAgainstSource(item)}</Text>
          <TouchableOpacity
            testID={`favorite-button-${item.code}`}
            onPress={(e) => {
              e.stopPropagation?.();
              toggleFavorite(item.code);
            }}
            style={styles.favBtn}
          >
            <Ionicons
              name={isFav ? "star" : "star-outline"}
              size={22}
              color={isFav ? "#F59E0B" : "#A3A3A3"}
            />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderPickerItem = ({ item }: { item: Currency }) => {
    const isFav = favorites.includes(item.code);
    return (
      <TouchableOpacity
        testID={`picker-item-${item.code}`}
        style={styles.pickerItem}
        onPress={() => selectCurrency(item.code)}
      >
        <Text style={styles.flag}>{item.flag}</Text>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={styles.code}>{item.code}</Text>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
        </View>
        {isFav && <Ionicons name="star" size={18} color="#F59E0B" />}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F7F9" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Currency</Text>
          <Text style={styles.headerSubtitle}>Converter</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <TouchableOpacity style={styles.selector} onPress={() => setPickerMode("source")}>
              <Text style={styles.selectorFlag}>{sourceCur.flag}</Text>
              <Text style={styles.selectorCode}>{sourceCur.code}</Text>
              <Feather name="chevron-down" size={16} color="#0A0A0A" />
            </TouchableOpacity>
            <TextInput
              style={styles.amountInput}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
              placeholder="0"
              placeholderTextColor="#A3A3A3"
              returnKeyType="done"
            />
          </View>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <TouchableOpacity style={styles.swapBtn} onPress={swap} activeOpacity={0.8}>
              <Ionicons name="swap-vertical" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.row}>
            <TouchableOpacity style={styles.selector} onPress={() => setPickerMode("target")}>
              <Text style={styles.selectorFlag}>{targetCur.flag}</Text>
              <Text style={styles.selectorCode}>{targetCur.code}</Text>
              <Feather name="chevron-down" size={16} color="#0A0A0A" />
            </TouchableOpacity>
            <Text style={styles.amountOutput}>{converted}</Text>
          </View>

          <Text style={styles.rateNote}>
            1 {sourceCur.code} = {(targetCur.rate / sourceCur.rate).toFixed(4)} {targetCur.code}
          </Text>
        </View>

        <View style={styles.listSection}>
          <View style={styles.searchWrap}>
            <Feather name="search" size={18} color="#737373" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search currency..."
              placeholderTextColor="#A3A3A3"
              value={search}
              onChangeText={setSearch}
            />
          </View>

          <View style={styles.listHeaderRow}>
            <Text style={styles.listHeaderText}>Currency</Text>
            <Text style={styles.listHeaderText}>Rate (per 1 {sourceCur.code})</Text>
          </View>

          <FlatList
            data={filteredList}
            keyExtractor={(item) => item.code}
            renderItem={renderItem}
            initialNumToRender={20}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 24 }}
          />
        </View>
      </KeyboardAvoidingView>

      <Modal visible={pickerMode !== null} animationType="slide" transparent onRequestClose={() => setPickerMode(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPickerMode(null)}>
          <Pressable style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Select {pickerMode === "source" ? "source" : "target"} currency</Text>
            <View style={styles.searchWrap}>
              <Feather name="search" size={18} color="#737373" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search..."
                placeholderTextColor="#A3A3A3"
                value={search}
                onChangeText={setSearch}
                autoFocus
              />
            </View>
            <FlatList data={filteredList} keyExtractor={(item) => item.code} renderItem={renderPickerItem} keyboardShouldPersistTaps="handled" />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7F7F9" },
  header: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 4 },
  headerTitle: { fontSize: 14, fontWeight: "600", color: "#737373", letterSpacing: 1.5, textTransform: "uppercase" },
  headerSubtitle: { fontSize: 32, fontWeight: "900", color: "#0A0A0A", letterSpacing: -1 },
  card: { backgroundColor: "#FFFFFF", marginHorizontal: 16, marginTop: 12, borderRadius: 24, padding: 20, borderWidth: 1, borderColor: "#E5E5E5", elevation: 2 },
  row: { flexDirection: "row", alignItems: "center", justifyBox: "space-between", paddingVertical: 8 },
  selector: { flexDirection: "row", alignItems: "center", backgroundColor: "#F7F7F9", paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: "#E5E5E5", gap: 6 },
  selectorFlag: { fontSize: 22 },
  selectorCode: { fontSize: 16, fontWeight: "700", color: "#0A0A0A", marginHorizontal: 2 },
  amountInput: { flex: 1, fontSize: 32, fontWeight: "900", color: "#0A0A0A", textAlign: "right", marginLeft: 12, paddingVertical: 8, minWidth: 100, height: 55 },
  amountOutput: { flex: 1, fontSize: 32, fontWeight: "900", color: "#0A0A0A", textAlign: "right", marginLeft: 12, paddingVertical: 8, height: 55 },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: 6 },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#E5E5E5" },
  swapBtn: { backgroundColor: "#0A0A0A", padding: 10, borderRadius: 20, marginHorizontal: 12 },
  rateNote: { marginTop: 12, fontSize: 13, color: "#737373", textAlign: "center", letterSpacing: 0.3 },
  listSection: { flex: 1, backgroundColor: "#FFFFFF", marginTop: 16, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 8 },
  searchWrap: { marginHorizontal: 16, marginTop: 12, marginBottom: 8, justifyContent: "center" },
  searchIcon: { position: "absolute", left: 14, zIndex: 1 },
  searchInput: { backgroundColor: "#F7F7F9", borderColor: "#E5E5E5", borderWidth: 1, borderRadius: 12, paddingVertical: 12, paddingLeft: 40, paddingRight: 14, fontSize: 15, fontWeight: "500", color: "#0A0A0A" },
  listHeaderRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 8 },
  listHeaderText: { fontSize: 11, fontWeight: "700", color: "#A3A3A3", letterSpacing: 1, textTransform: "uppercase" },
  listItem: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: "#F2F2F2" },
  listItemSelected: { backgroundColor: "#FAFAFA" },
  listItemLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  flag: { fontSize: 26, marginRight: 12 },
  code: { fontSize: 16, fontWeight: "700", color: "#0A0A0A" },
  name: { fontSize: 12, color: "#737373", marginTop: 2, maxWidth: 180 },
  listItemRight: { flexDirection: "row", alignItems: "center" },
  rateValue: { fontSize: 15, fontWeight: "600", color: "#0A0A0A", marginRight: 8 },
  favBtn: { padding: 6 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalSheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 24, height: "80%" },
  modalHandle: { width: 40, height: 4, backgroundColor: "#E5E5E5", borderRadius: 2, alignSelf: "center", marginTop: 10, marginBottom: 8 },
  modalTitle: { fontSize: 18, fontWeight: "700", color: "#0A0A0A", paddingHorizontal: 16, marginVertical: 8 },
  pickerItem: { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: "#F2F2F2" },
});
