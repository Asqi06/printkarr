import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import {
  ArrowLeft,
  Camera,
  FileText,
  Image as ImageIcon,
  Minus,
  Plus,
  UploadCloud,
  Zap,
} from 'lucide-react-native';
import {
  API_BASE,
  BINDING_FEES,
  createCustomerOrder,
  estimateCustomerQuote,
  uploadCustomerFiles,
  useCustomer,
} from '../../src/api/customer';
import { PressableScale } from '../../src/ui/PressableScale';
import { CARD_SHADOW, COLORS, formatINR, MONO_FONT, RADIUS } from '../../src/ui/tokens';

type JobMode = 'document' | 'id_card' | 'passport';

const ADDON_BINDINGS: Array<{
  key: 'staple' | 'spiral' | 'wiro' | 'hardcover';
  title: string;
  desc: string;
  price: number;
}> = [
  { key: 'spiral', title: 'Spiral Bind', desc: 'Clear cover + coil', price: 30 },
  { key: 'staple', title: 'Corner Staple', desc: 'Clean office set', price: 5 },
  { key: 'wiro', title: 'Wiro Bind', desc: 'Lay-flat metal wire', price: 45 },
  { key: 'hardcover', title: 'Hardcover', desc: 'Thesis gold finish', price: 120 },
];

export default function CustomerPrintCartScreen() {
  const insets = useSafeAreaInsets();
  const { profile, saveProfile, localities, refreshOrders, draft, setDraft, preset } = useCustomer();

  const [jobMode, setJobMode] = useState<JobMode>('document');
  const [uploading, setUploading] = useState(false);

  const [printType, setPrintType] = useState<'bw' | 'color' | 'mixed'>('bw');
  const [pageRange, setPageRange] = useState('');
  const [colorPages, setColorPages] = useState('');
  const [bwPages, setBwPages] = useState('');
  const [copies, setCopies] = useState(1);
  const [sides, setSides] = useState<'single' | 'double'>('single');
  const [paperGsm, setPaperGsm] = useState<'75gsm' | '100gsm'>('75gsm');
  const [binding, setBinding] = useState<'none' | 'staple' | 'spiral' | 'wiro' | 'hardcover'>('none');
  const [passportCount, setPassportCount] = useState(8);

  const [deliveryMode, setDeliveryMode] = useState<'address' | 'express' | 'pickup'>('address');
  const [localityId, setLocalityId] = useState(profile.locality || 'chala');
  const [name, setName] = useState(profile.name || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [address, setAddress] = useState(profile.address || '');
  const [pin, setPin] = useState(profile.pin || '396191');
  const [coupon, setCoupon] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (profile.name && !name) setName(profile.name);
    if (profile.phone && !phone) setPhone(profile.phone);
    if (profile.address && !address) setAddress(profile.address);
    if (profile.pin && pin === '396191') setPin(profile.pin);
    if (profile.locality) setLocalityId(profile.locality);
  }, [profile]);

  useEffect(() => {
    if (!preset) return;
    setJobMode(preset.mode);
    if (preset.printType) setPrintType(preset.printType);
    if (preset.paperGsm) setPaperGsm(preset.paperGsm);
    if (preset.binding) setBinding(preset.binding);
    if (preset.passportCount) setPassportCount(preset.passportCount);
  }, [preset]);

  const currentLocality = useMemo(
    () => localities.find((l) => l.id === localityId) || localities[0],
    [localities, localityId]
  );

  const estimatedColorCount = useMemo(() => {
    if (!colorPages.trim()) return 1;
    let total = 0;
    for (const part of colorPages.split(',')) {
      const m = part.trim().match(/^(\d+)\s*-\s*(\d+)$/);
      if (m) total += Math.abs(Number(m[2]) - Number(m[1])) + 1;
      else if (/^\d+$/.test(part.trim())) total += 1;
    }
    return Math.max(1, total);
  }, [colorPages]);

  const quote = useMemo(
    () =>
      estimateCustomerQuote({
        pages: draft?.pages || 1,
        copies,
        printType: jobMode === 'passport' ? 'color' : printType,
        colorPageEstimate: estimatedColorCount,
        paperGsm,
        binding: jobMode === 'document' ? binding : 'none',
        deliveryMode,
        locality: currentLocality,
      }),
    [draft, copies, jobMode, printType, estimatedColorCount, paperGsm, binding, deliveryMode, currentLocality]
  );

  const threshold = 149;
  const barPct = Math.min(100, Math.round((quote.subtotal / threshold) * 100));

  const pickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      setUploading(true);
      const fd = new FormData();
      fd.append('job_mode', 'document');
      fd.append('doc', {
        uri: asset.uri,
        name: asset.name || 'document.pdf',
        type: asset.mimeType || 'application/pdf',
      } as any);
      const uploaded = await uploadCustomerFiles(fd);
      setDraft(uploaded);
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message || 'Could not upload file.');
    } finally {
      setUploading(false);
    }
  };

  const pickPhotoForMode = async (useCamera: boolean) => {
    try {
      if (useCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Camera permission needed', 'Allow camera access to capture your photo.');
          return;
        }
      }
      const res = useCamera
        ? await ImagePicker.launchCameraAsync({ quality: 0.9 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: jobMode === 'id_card',
            selectionLimit: jobMode === 'id_card' ? 2 : 1,
            quality: 0.9,
          });
      if (res.canceled || !res.assets?.length) return;

      setUploading(true);
      const fd = new FormData();
      fd.append('job_mode', jobMode);
      if (jobMode === 'passport') {
        const a = res.assets[0];
        fd.append('passport_count', String(passportCount));
        fd.append('passport_photo', {
          uri: a.uri,
          name: a.fileName || 'passport.jpg',
          type: a.mimeType || 'image/jpeg',
        } as any);
      } else {
        const front = res.assets[0];
        fd.append('id_front', {
          uri: front.uri,
          name: front.fileName || 'id-front.jpg',
          type: front.mimeType || 'image/jpeg',
        } as any);
        if (res.assets[1]) {
          const back = res.assets[1];
          fd.append('id_back', {
            uri: back.uri,
            name: back.fileName || 'id-back.jpg',
            type: back.mimeType || 'image/jpeg',
          } as any);
        }
      }
      const uploaded = await uploadCustomerFiles(fd);
      setDraft(uploaded);
      if (jobMode === 'passport') setPrintType('color');
    } catch (e: any) {
      Alert.alert('Photo upload failed', e?.message || 'Please retry.');
    } finally {
      setUploading(false);
    }
  };

  const placeOrder = async () => {
    if (!draft) {
      Alert.alert('Upload a file first', 'Tap Upload above to select your PDF or photo.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (name.trim().length < 2 || cleanPhone.length < 10) {
      Alert.alert('Contact details needed', 'Enter your name and 10-digit mobile number.');
      return;
    }
    if (deliveryMode !== 'pickup' && (address.trim().length < 5 || !/^\d{6}$/.test(pin.trim()))) {
      Alert.alert('Delivery address needed', 'Enter your complete address and 6-digit pincode.');
      return;
    }

    setPlacing(true);
    try {
      await saveProfile({
        name: name.trim(),
        phone: cleanPhone.slice(-10),
        locality: localityId,
        address: address.trim(),
        pin: pin.trim(),
        onboarded: true,
      });

      const resp = await createCustomerOrder({
        draftId: draft.draftId,
        guestToken: draft.guestToken,
        print_type: jobMode === 'passport' ? 'color' : printType,
        page_range: jobMode === 'document' ? pageRange.trim() : '',
        color_pages: jobMode === 'document' && printType === 'mixed' ? colorPages.trim() : '',
        bw_pages: jobMode === 'document' && printType === 'mixed' ? bwPages.trim() : '',
        sides: jobMode === 'document' ? sides : 'single',
        paper_gsm: paperGsm,
        orientation: 'portrait',
        binding: jobMode === 'document' ? binding : 'none',
        copies,
        notes: notes.trim(),
        name: name.trim(),
        phone: cleanPhone.slice(-10),
        delivery_mode: deliveryMode,
        delivery_zone: deliveryMode === 'pickup' ? 'pickup' : currentLocality.zone,
        locality: currentLocality.id,
        address: address.trim(),
        area: currentLocality.name,
        pin: pin.trim(),
        coupon_code: coupon.trim(),
        payment_method: paymentMethod,
        cod_confirmed: paymentMethod === 'cod',
      });

      await saveProfile({ lastOrderId: resp.orderId });

      if (resp.mode === 'razorpay' && resp.razorpayOrderId && resp.keyId) {
        const payUrl =
          `${API_BASE}/pay/razorpay` +
          `?order=${encodeURIComponent(resp.orderId)}` +
          `&rzOrder=${encodeURIComponent(resp.razorpayOrderId)}` +
          `&key=${encodeURIComponent(resp.keyId)}` +
          `&amount=${encodeURIComponent(String(resp.amountPaise || Math.round((resp.total || quote.total) * 100)))}` +
          `&name=${encodeURIComponent(name.trim())}` +
          `&phone=${encodeURIComponent(cleanPhone.slice(-10))}`;

        await WebBrowser.openAuthSessionAsync(payUrl, 'printkarr://order-paid');
        await refreshOrders();
        setDraft(null);
        router.push('/(tabs)/track');
        return;
      }

      await refreshOrders();
      setDraft(null);
      Alert.alert(
        `Order #${resp.orderId} Confirmed!`,
        resp.splitOrderId
          ? `Mixed Colour + B&W PDF split into #${resp.orderId} & #${resp.splitOrderId}.`
          : 'Your print order is live with our Vapi hub.',
        [{ text: 'Track Live', onPress: () => router.push('/(tabs)/track') }]
      );
    } catch (e: any) {
      Alert.alert('Order failed', e?.message || 'Check details and retry.');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Stitch Clean Contextual White Top Header */}
      <View style={[styles.topHeader, { paddingTop: Math.max(insets.top + 8, 38) }]}>
        <View style={styles.headerLeft}>
          <PressableScale
            style={styles.backBtn}
            onPress={() => router.push('/(tabs)/home')}
            accessibilityLabel="Back to home"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <ArrowLeft size={18} color={COLORS.ink} strokeWidth={2.2} />
          </PressableScale>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Print Cart
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              Chala Hub • Vapi &amp; Daman
            </Text>
          </View>
        </View>

        <View style={styles.boltPill}>
          <Zap size={13} color={COLORS.successInk} strokeWidth={2.4} />
          <Text style={styles.boltText}>10 mins</Text>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {/* Stitch Live Savings Progress Bar */}
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.thresholdMsg} numberOfLines={1}>
                {deliveryMode === 'pickup'
                  ? 'FREE Chala Hub desk pickup active!'
                  : quote.subtotal >= threshold
                    ? 'Bulk value tier unlocked!'
                    : `Add ${formatINR(threshold - quote.subtotal)} more or switch to Free Pickup`}
              </Text>
              <Text style={styles.thresholdVal}>
                {formatINR(quote.subtotal)} / ₹149
              </Text>
            </View>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  { width: `${deliveryMode === 'pickup' ? 100 : Math.max(12, barPct)}%` },
                ]}
              />
            </View>
          </View>

          {/* Job Mode Strip */}
          <View style={styles.modeRail}>
            {(
              [
                { key: 'document', label: 'Document' },
                { key: 'id_card', label: 'ID Card' },
                { key: 'passport', label: 'Passport' },
              ] as const
            ).map((m) => {
              const active = jobMode === m.key;
              return (
                <PressableScale
                  key={m.key}
                  onPress={() => {
                    setJobMode(m.key);
                    setDraft(null);
                    if (m.key === 'passport') setPrintType('color');
                  }}
                  style={[styles.modeTab, active && styles.modeTabActive]}
                >
                  <Text style={[styles.modeTabText, active && styles.modeTabTextActive]}>
                    {m.label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>

          {/* Stitch Uploaded Document Card + Inline Green Copies Stepper */}
          {draft ? (
            <View style={styles.docItemCard}>
              <View style={styles.docThumb}>
                <FileText size={22} color={COLORS.successInk} strokeWidth={2.2} />
                <Text style={styles.docExt}>{draft.fileExt.toUpperCase()}</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.docName} numberOfLines={1}>
                  {draft.document}
                </Text>
                <Text style={styles.docMeta}>
                  {draft.pages} pp • {paperGsm.toUpperCase()}
                </Text>
                <View style={styles.docBottom}>
                  <Text style={styles.docPrice}>{formatINR(quote.subtotal)}</Text>
                  <PressableScale onPress={() => setDraft(null)}>
                    <Text style={styles.replaceLink}>Replace</Text>
                  </PressableScale>
                </View>
              </View>

              {/* Exact Stitch Green-Bordered Inline Stepper */}
              <View style={styles.greenStepper}>
                <PressableScale
                  style={styles.stepHit}
                  onPress={() => setCopies((c) => Math.max(1, c - 1))}
                  accessibilityLabel="Decrease copies"
                >
                  <Minus size={14} color={COLORS.successInk} strokeWidth={2.6} />
                </PressableScale>
                <Text style={styles.stepNum}>{copies}</Text>
                <PressableScale
                  style={styles.stepHit}
                  onPress={() => setCopies((c) => Math.min(200, c + 1))}
                  accessibilityLabel="Increase copies"
                >
                  <Plus size={14} color={COLORS.successInk} strokeWidth={2.6} />
                </PressableScale>
              </View>
            </View>
          ) : (
            <View style={styles.card}>
              {jobMode === 'passport' && (
                <View style={styles.chipRow}>
                  {[4, 8, 12, 16, 20].map((c) => (
                    <PressableScale
                      key={c}
                      onPress={() => setPassportCount(c)}
                      style={[styles.miniPill, passportCount === c && styles.miniPillActive]}
                    >
                      <Text style={[styles.miniPillText, passportCount === c && styles.miniPillTextActive]}>
                        {c} photos
                      </Text>
                    </PressableScale>
                  ))}
                </View>
              )}

              {uploading ? (
                <View style={styles.uploadDrop}>
                  <ActivityIndicator color={COLORS.secondary} />
                  <Text style={styles.dropSub}>Uploading &amp; counting pages…</Text>
                </View>
              ) : jobMode === 'document' ? (
                <PressableScale style={styles.uploadDrop} onPress={pickDocument}>
                  <UploadCloud size={24} color={COLORS.secondary} strokeWidth={2.2} />
                  <Text style={styles.dropTitle}>Upload PDF, JPG or PNG</Text>
                  <Text style={styles.dropSub}>Up to 20 MB • Instant page count</Text>
                </PressableScale>
              ) : (
                <View style={styles.twoCol}>
                  <PressableScale style={[styles.uploadDrop, { flex: 1 }]} onPress={() => pickPhotoForMode(false)}>
                    <ImageIcon size={20} color={COLORS.secondary} strokeWidth={2.2} />
                    <Text style={styles.dropTitle}>Gallery</Text>
                    <Text style={styles.dropSub}>{jobMode === 'id_card' ? '1–2 sides' : 'Pick photo'}</Text>
                  </PressableScale>
                  <PressableScale style={[styles.uploadDrop, { flex: 1 }]} onPress={() => pickPhotoForMode(true)}>
                    <Camera size={20} color={COLORS.ink} strokeWidth={2.2} />
                    <Text style={styles.dropTitle}>Camera</Text>
                    <Text style={styles.dropSub}>Capture now</Text>
                  </PressableScale>
                </View>
              )}
            </View>
          )}

          {/* Stitch Print Specs Card */}
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Print specs</Text>
              <Text style={styles.saveHint}>50+ pages save 17%</Text>
            </View>

            {jobMode === 'document' && (
              <>
                <View style={styles.twoCol}>
                  <PressableScale
                    style={[styles.specTile, printType === 'bw' && styles.specTileActive]}
                    onPress={() => setPrintType('bw')}
                  >
                    <Text style={[styles.specTitle, printType === 'bw' && { color: COLORS.successInk }]}>
                      B&amp;W Laser
                    </Text>
                    <Text style={[styles.specRate, printType === 'bw' && { color: COLORS.successInk }]}>
                      ₹{quote.bwRate.toFixed(2)} / page
                    </Text>
                  </PressableScale>

                  <PressableScale
                    style={[styles.specTile, printType === 'color' && styles.specTileActive]}
                    onPress={() => setPrintType('color')}
                  >
                    <Text style={[styles.specTitle, printType === 'color' && { color: COLORS.successInk }]}>
                      Color Laser
                    </Text>
                    <Text style={[styles.specRate, printType === 'color' && { color: COLORS.successInk }]}>
                      ₹{quote.colorRate.toFixed(2)} / page
                    </Text>
                  </PressableScale>
                </View>

                <PressableScale
                  style={[styles.specTile, printType === 'mixed' && styles.specTileActive]}
                  onPress={() => setPrintType('mixed')}
                >
                  <Text style={[styles.specTitle, printType === 'mixed' && { color: COLORS.successInk }]}>
                    Mixed Colour + B&amp;W Split
                  </Text>
                  <Text style={[styles.specRate, printType === 'mixed' && { color: COLORS.successInk }]}>
                    Pick exact color pages — auto-splits PDF
                  </Text>
                </PressableScale>

                {printType === 'mixed' && (
                  <View style={styles.mixedBox}>
                    <TextInput
                      value={colorPages}
                      onChangeText={setColorPages}
                      placeholder="Colour pages (e.g. 1, 4-6)"
                      placeholderTextColor={COLORS.muted}
                      style={styles.input}
                    />
                    <TextInput
                      value={bwPages}
                      onChangeText={setBwPages}
                      placeholder="B&W pages (blank = all other pages)"
                      placeholderTextColor={COLORS.muted}
                      style={styles.input}
                    />
                  </View>
                )}

                {draft?.fileType === 'pdf' && printType !== 'mixed' && (
                  <TextInput
                    value={pageRange}
                    onChangeText={setPageRange}
                    placeholder={`Custom pages (all 1-${draft.pages}, or e.g. 1-5, 8)`}
                    placeholderTextColor={COLORS.muted}
                    style={styles.input}
                  />
                )}
              </>
            )}

            <View style={styles.chipRow}>
              {jobMode === 'document' && (
                <>
                  <PressableScale
                    onPress={() => setSides('single')}
                    style={[styles.miniPill, sides === 'single' && styles.miniPillActive]}
                  >
                    <Text style={[styles.miniPillText, sides === 'single' && styles.miniPillTextActive]}>
                      Single-sided
                    </Text>
                  </PressableScale>
                  <PressableScale
                    onPress={() => setSides('double')}
                    style={[styles.miniPill, sides === 'double' && styles.miniPillActive]}
                  >
                    <Text style={[styles.miniPillText, sides === 'double' && styles.miniPillTextActive]}>
                      Double-sided
                    </Text>
                  </PressableScale>
                </>
              )}
              <PressableScale
                onPress={() => setPaperGsm('75gsm')}
                style={[styles.miniPill, paperGsm === '75gsm' && styles.miniPillActive]}
              >
                <Text style={[styles.miniPillText, paperGsm === '75gsm' && styles.miniPillTextActive]}>
                  75 GSM
                </Text>
              </PressableScale>
              <PressableScale
                onPress={() => setPaperGsm('100gsm')}
                style={[styles.miniPill, paperGsm === '100gsm' && styles.miniPillActive]}
              >
                <Text style={[styles.miniPillText, paperGsm === '100gsm' && styles.miniPillTextActive]}>
                  100 GSM Pro
                </Text>
              </PressableScale>
            </View>
          </View>

          {/* Stitch Before You Checkout (Binding Add-Ons Grid) */}
          {jobMode === 'document' && (
            <View style={styles.card}>
              <View>
                <Text style={styles.cardTitle}>Before you checkout</Text>
                <Text style={styles.cardSub}>Add clean finishing &amp; binding</Text>
              </View>

              <View style={styles.addonGrid}>
                {ADDON_BINDINGS.map((item) => {
                  const added = binding === item.key;
                  return (
                    <View key={item.key} style={styles.addonCard}>
                      <View>
                        <Text style={styles.addonTitle}>{item.title}</Text>
                        <Text style={styles.addonDesc}>{item.desc}</Text>
                      </View>
                      <View style={styles.addonFoot}>
                        <Text style={styles.addonPrice}>₹{item.price}</Text>
                        <PressableScale
                          style={[styles.addonBtn, added && styles.addonBtnAdded]}
                          onPress={() => setBinding(added ? 'none' : item.key)}
                        >
                          <Text style={[styles.addonBtnText, added && { color: COLORS.onSecondary }]}>
                            {added ? 'Added' : 'ADD'}
                          </Text>
                        </PressableScale>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Delivery & Payment */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Delivery &amp; Payment</Text>
            <View style={styles.chipRow}>
              {(
                [
                  { key: 'address', label: 'Standard' },
                  { key: 'express', label: 'Express +₹25' },
                  { key: 'pickup', label: 'Chala Pickup FREE' },
                ] as const
              ).map((d) => (
                <PressableScale
                  key={d.key}
                  onPress={() => setDeliveryMode(d.key)}
                  style={[styles.miniPill, deliveryMode === d.key && styles.miniPillActive]}
                >
                  <Text style={[styles.miniPillText, deliveryMode === d.key && styles.miniPillTextActive]}>
                    {d.label}
                  </Text>
                </PressableScale>
              ))}
            </View>

            {deliveryMode !== 'pickup' && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                {localities.map((loc) => (
                  <PressableScale
                    key={loc.id}
                    onPress={() => setLocalityId(loc.id)}
                    style={[styles.miniPill, localityId === loc.id && styles.miniPillActive]}
                  >
                    <Text style={[styles.miniPillText, localityId === loc.id && styles.miniPillTextActive]}>
                      {loc.name.split('/')[0].trim()}
                    </Text>
                  </PressableScale>
                ))}
              </ScrollView>
            )}

            <TextInput value={name} onChangeText={setName} placeholder="Full name *" placeholderTextColor={COLORS.muted} style={styles.input} />
            <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="10-digit mobile *" placeholderTextColor={COLORS.muted} style={styles.input} />

            {deliveryMode !== 'pickup' && (
              <>
                <TextInput value={address} onChangeText={setAddress} placeholder="Flat / Society / Landmark *" placeholderTextColor={COLORS.muted} style={styles.input} />
                <View style={styles.twoCol}>
                  <TextInput value={pin} onChangeText={setPin} keyboardType="number-pad" maxLength={6} placeholder="Pincode *" placeholderTextColor={COLORS.muted} style={[styles.input, { flex: 1 }]} />
                  <TextInput value={coupon} onChangeText={setCoupon} autoCapitalize="characters" placeholder="Coupon" placeholderTextColor={COLORS.muted} style={[styles.input, { flex: 1 }]} />
                </View>
              </>
            )}

            <TextInput value={notes} onChangeText={setNotes} placeholder="Notes (optional)" placeholderTextColor={COLORS.muted} style={styles.input} />

            <View style={styles.twoCol}>
              <PressableScale
                style={[styles.specTile, paymentMethod === 'razorpay' && styles.specTileActive]}
                onPress={() => setPaymentMethod('razorpay')}
              >
                <Text style={[styles.specTitle, paymentMethod === 'razorpay' && { color: COLORS.successInk }]}>
                  UPI Instant
                </Text>
                <Text style={styles.specRate}>GPay / PhonePe</Text>
              </PressableScale>
              <PressableScale
                style={[styles.specTile, paymentMethod === 'cod' && styles.specTileActive]}
                onPress={() => setPaymentMethod('cod')}
              >
                <Text style={[styles.specTitle, paymentMethod === 'cod' && { color: COLORS.successInk }]}>
                  Cash on Delivery
                </Text>
                <Text style={styles.specRate}>Pay at handover</Text>
              </PressableScale>
            </View>
          </View>

          {/* Stitch Bill Details Card */}
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.billMuted}>Items total</Text>
              <Text style={styles.billMono}>{formatINR(quote.subtotal)}</Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={styles.billMuted}>Delivery charge</Text>
              <Text style={[styles.billMono, quote.deliveryFee === 0 && { color: COLORS.success }]}>
                {quote.deliveryFee === 0 ? 'FREE' : formatINR(quote.deliveryFee)}
              </Text>
            </View>
            <View style={[styles.rowBetween, styles.grandRow]}>
              <Text style={styles.grandLabel}>Grand total</Text>
              <Text style={styles.grandVal}>{formatINR(quote.total)}</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Stitch Sticky White Bottom Pay Bar */}
      <View style={styles.stickyBar}>
        <View>
          <Text style={styles.stickyTotal}>{formatINR(quote.total)}</Text>
          <Text style={styles.stickyMethod}>
            {paymentMethod === 'razorpay' ? 'UPI Instant' : 'Cash on Delivery'}
          </Text>
        </View>

        <PressableScale style={styles.payCta} onPress={placeOrder} disabled={placing || uploading}>
          {placing ? (
            <ActivityIndicator color={COLORS.onSecondary} />
          ) : (
            <Text style={styles.payCtaText}>Place Order • {formatINR(quote.total)}</Text>
          )}
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  topHeader: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outline,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...CARD_SHADOW,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.ink },
  headerSub: { fontSize: 12.5, color: COLORS.muted },
  boltPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.successSoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  boltText: { fontSize: 12, fontWeight: '700', color: COLORS.successInk },
  body: { padding: 16, paddingBottom: 24, gap: 14 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 14,
    gap: 11,
    ...CARD_SHADOW,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  thresholdMsg: { flex: 1, fontSize: 12.5, fontWeight: '600', color: COLORS.ink },
  thresholdVal: { fontFamily: MONO_FONT, fontSize: 12, fontWeight: '700', color: COLORS.success },
  barTrack: { height: 7, borderRadius: RADIUS.pill, backgroundColor: COLORS.surfaceLow, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: RADIUS.pill, backgroundColor: COLORS.secondary },
  modeRail: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 4,
    gap: 4,
  },
  modeTab: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.md, alignItems: 'center' },
  modeTabActive: { backgroundColor: COLORS.surface, ...CARD_SHADOW },
  modeTabText: { fontSize: 12.5, fontWeight: '600', color: COLORS.muted },
  modeTabTextActive: { color: COLORS.ink, fontWeight: '700' },
  docItemCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...CARD_SHADOW,
  },
  docThumb: {
    width: 52,
    height: 60,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: '#CBE7D0',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  docExt: { fontFamily: MONO_FONT, fontSize: 10, fontWeight: '800', color: COLORS.successInk },
  docName: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink },
  docMeta: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  docBottom: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  docPrice: { fontFamily: MONO_FONT, fontSize: 13.5, fontWeight: '700', color: COLORS.ink },
  replaceLink: { fontSize: 12, fontWeight: '700', color: COLORS.successInk, textDecorationLine: 'underline' },
  greenStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondarySoft,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  stepHit: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  stepNum: {
    fontFamily: MONO_FONT,
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.successInk,
    minWidth: 18,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  uploadDrop: {
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.outlineStrong,
    borderRadius: RADIUS.md,
    padding: 18,
    alignItems: 'center',
    gap: 5,
  },
  dropTitle: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  dropSub: { fontSize: 12, color: COLORS.muted },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  cardSub: { fontSize: 12.5, color: COLORS.muted, marginTop: 1 },
  saveHint: { fontSize: 12, fontWeight: '700', color: COLORS.success },
  twoCol: { flexDirection: 'row', gap: 8 },
  specTile: {
    flex: 1,
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  specTileActive: { backgroundColor: COLORS.secondarySoft, borderColor: COLORS.secondary },
  specTitle: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  specRate: { fontFamily: MONO_FONT, fontSize: 11.5, color: COLORS.muted },
  mixedBox: { backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.md, padding: 10, gap: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  miniPill: {
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  miniPillActive: { backgroundColor: COLORS.secondarySoft, borderColor: COLORS.secondary },
  miniPillText: { fontSize: 12, fontWeight: '600', color: COLORS.ink2 },
  miniPillTextActive: { color: COLORS.successInk, fontWeight: '700' },
  addonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  addonCard: {
    width: '48.6%',
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: RADIUS.md,
    padding: 10,
    justifyContent: 'space-between',
    gap: 10,
  },
  addonTitle: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  addonDesc: { fontSize: 11.5, color: COLORS.muted, marginTop: 1 },
  addonFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  addonPrice: { fontFamily: MONO_FONT, fontSize: 12.5, fontWeight: '700', color: COLORS.ink },
  addonBtn: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondarySoft,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  addonBtnAdded: { backgroundColor: COLORS.secondary },
  addonBtnText: { fontSize: 11.5, fontWeight: '800', color: COLORS.successInk },
  input: {
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outlineStrong,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  billMuted: { fontSize: 13, color: COLORS.muted },
  billMono: { fontFamily: MONO_FONT, fontSize: 13, fontWeight: '600', color: COLORS.ink },
  grandRow: { borderTopWidth: 1, borderTopColor: COLORS.outline, paddingTop: 10, marginTop: 2 },
  grandLabel: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  grandVal: { fontFamily: MONO_FONT, fontSize: 16, fontWeight: '800', color: COLORS.ink },
  stickyBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outline,
    paddingHorizontal: 16,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  stickyTotal: {
    fontFamily: MONO_FONT,
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  stickyMethod: { fontSize: 11.5, color: COLORS.muted, fontWeight: '500' },
  payCta: {
    flex: 1,
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payCtaText: { color: COLORS.onSecondary, fontSize: 14.5, fontWeight: '700' },
});
