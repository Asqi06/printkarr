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
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import {
  Camera,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Minus,
  Plus,
  Printer,
  UploadCloud,
} from 'lucide-react-native';
import {
  API_BASE,
  BINDING_FEES,
  createCustomerOrder,
  estimateCustomerQuote,
  uploadCustomerFiles,
  type UploadedDraft,
  useCustomer,
} from '../../src/api/customer';
import { PressableScale } from '../../src/ui/PressableScale';
import { CARD_SHADOW, COLORS, formatINR, MONO_FONT, RADIUS } from '../../src/ui/tokens';

type JobMode = 'document' | 'id_card' | 'passport';

export default function CustomerPrintStudio() {
  const insets = useSafeAreaInsets();
  const { profile, saveProfile, localities, refreshOrders, selectedModeIntent } = useCustomer();

  const [jobMode, setJobMode] = useState<JobMode>('document');
  const [draft, setDraft] = useState<UploadedDraft | null>(null);
  const [uploading, setUploading] = useState(false);

  // Print options
  const [printType, setPrintType] = useState<'bw' | 'color' | 'mixed'>('bw');
  const [pageRange, setPageRange] = useState('');
  const [colorPages, setColorPages] = useState('');
  const [bwPages, setBwPages] = useState('');
  const [copies, setCopies] = useState(1);
  const [sides, setSides] = useState<'single' | 'double'>('single');
  const [paperGsm, setPaperGsm] = useState<'75gsm' | '100gsm'>('75gsm');
  const [binding, setBinding] = useState<'none' | 'staple' | 'spiral' | 'wiro' | 'hardcover'>('none');
  const [passportCount, setPassportCount] = useState(8);

  // Delivery & Contact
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

  // Sync saved profile on load
  useEffect(() => {
    if (profile.name && !name) setName(profile.name);
    if (profile.phone && !phone) setPhone(profile.phone);
    if (profile.address && !address) setAddress(profile.address);
    if (profile.pin && pin === '396191') setPin(profile.pin);
    if (profile.locality) setLocalityId(profile.locality);
  }, [profile]);

  // Apply intent when coming from Home quick cards
  useEffect(() => {
    if (selectedModeIntent === 'mixed') {
      setJobMode('document');
      setPrintType('mixed');
    } else if (selectedModeIntent === 'passport') {
      setJobMode('passport');
      setPrintType('color');
    } else if (selectedModeIntent === 'id_card') {
      setJobMode('id_card');
    } else {
      setJobMode('document');
    }
  }, [selectedModeIntent]);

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
      Alert.alert('Upload a file first', 'Select a PDF or photo above before placing your order.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (name.trim().length < 2 || cleanPhone.length < 10) {
      Alert.alert('Contact details needed', 'Enter your name and valid 10-digit mobile number.');
      return;
    }
    if (deliveryMode !== 'pickup' && (address.trim().length < 5 || !/^\d{6}$/.test(pin.trim()))) {
      Alert.alert('Address needed', 'Enter your full delivery address and 6-digit pincode.');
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
          ? `Your Mixed Colour & B&W PDF was split into #${resp.orderId} + #${resp.splitOrderId}. Track live status now!`
          : 'Your print job is live with our Vapi hub. Track real-time progress now!',
        [{ text: 'Track Live', onPress: () => router.push('/(tabs)/track') }]
      );
    } catch (e: any) {
      Alert.alert('Order could not be placed', e?.message || 'Please check details and retry.');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Obsidian Print Studio Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerIcon}>
            <Printer size={18} color={COLORS.onPrimary} strokeWidth={2.4} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Print Studio</Text>
            <Text style={styles.headerSub}>Upload, customize &amp; get doorstep delivery</Text>
          </View>
        </View>

        {/* 3-Mode Pill Switcher */}
        <View style={styles.modeRow}>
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
                style={[styles.modePill, active && styles.modePillActive]}
              >
                <Text style={[styles.modeText, active && styles.modeTextActive]}>{m.label}</Text>
              </PressableScale>
            );
          })}
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {/* Step 1: Upload Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {jobMode === 'document'
                ? '1. Upload PDF or Photo'
                : jobMode === 'passport'
                  ? '1. Select Portrait Photo'
                  : '1. Select ID Card Front (+ Back)'}
            </Text>

            {jobMode === 'passport' && (
              <View style={styles.chipRow}>
                {[4, 8, 12, 16, 20].map((c) => (
                  <PressableScale
                    key={c}
                    onPress={() => setPassportCount(c)}
                    style={[styles.optChip, passportCount === c && styles.optChipActive]}
                  >
                    <Text style={[styles.optChipText, passportCount === c && styles.optChipTextActive]}>
                      {c} photos
                    </Text>
                  </PressableScale>
                ))}
              </View>
            )}

            {draft ? (
              <View style={styles.uploadedBox}>
                <CheckCircle2 size={20} color={COLORS.success} strokeWidth={2.3} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.uploadedName} numberOfLines={1}>
                    {draft.document}
                  </Text>
                  <Text style={styles.uploadedMeta}>
                    {draft.pages} {draft.pages === 1 ? 'page' : 'pages'} detected • Ready to configure
                  </Text>
                </View>
                <PressableScale onPress={() => setDraft(null)}>
                  <Text style={styles.changeLink}>Change</Text>
                </PressableScale>
              </View>
            ) : uploading ? (
              <View style={styles.uploadDrop}>
                <ActivityIndicator color={COLORS.secondary} />
                <Text style={styles.uploadDropSub}>Uploading &amp; counting pages…</Text>
              </View>
            ) : jobMode === 'document' ? (
              <PressableScale style={styles.uploadDrop} onPress={pickDocument}>
                <UploadCloud size={26} color={COLORS.secondary} strokeWidth={2.2} />
                <Text style={styles.uploadDropTitle}>Tap to pick PDF, JPG or PNG</Text>
                <Text style={styles.uploadDropSub}>Max 20 MB • Compressed PDFs supported</Text>
              </PressableScale>
            ) : (
              <View style={styles.twoCol}>
                <PressableScale
                  style={[styles.uploadDrop, { flex: 1 }]}
                  onPress={() => pickPhotoForMode(false)}
                >
                  <ImageIcon size={22} color={COLORS.secondary} strokeWidth={2.2} />
                  <Text style={styles.uploadDropTitle}>Gallery</Text>
                  <Text style={styles.uploadDropSub}>
                    {jobMode === 'id_card' ? 'Pick 1 or 2 sides' : 'Choose photo'}
                  </Text>
                </PressableScale>
                <PressableScale
                  style={[styles.uploadDrop, { flex: 1 }]}
                  onPress={() => pickPhotoForMode(true)}
                >
                  <Camera size={22} color={COLORS.ink} strokeWidth={2.2} />
                  <Text style={styles.uploadDropTitle}>Camera</Text>
                  <Text style={styles.uploadDropSub}>Capture now</Text>
                </PressableScale>
              </View>
            )}
          </View>

          {/* Step 2: Print Specs */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>2. Print Options</Text>

            {jobMode === 'document' && (
              <>
                <Text style={styles.fieldLabel}>Colour Mode</Text>
                <View style={styles.chipRow}>
                  {(
                    [
                      { key: 'bw', label: 'B&W (₹3/p)' },
                      { key: 'color', label: 'Colour (₹6/p)' },
                      { key: 'mixed', label: 'Mixed Split' },
                    ] as const
                  ).map((o) => (
                    <PressableScale
                      key={o.key}
                      onPress={() => setPrintType(o.key)}
                      style={[styles.optChip, printType === o.key && styles.optChipActive]}
                    >
                      <Text style={[styles.optChipText, printType === o.key && styles.optChipTextActive]}>
                        {o.label}
                      </Text>
                    </PressableScale>
                  ))}
                </View>

                {printType === 'mixed' && (
                  <View style={styles.mixedBox}>
                    <Text style={styles.mixedTitle}>Split Colour &amp; B&amp;W Pages Automatically</Text>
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
                      placeholder="B&W pages (leave blank for remaining)"
                      placeholderTextColor={COLORS.muted}
                      style={styles.input}
                    />
                  </View>
                )}

                {draft?.fileType === 'pdf' && printType !== 'mixed' && (
                  <>
                    <Text style={styles.fieldLabel}>Custom Pages (optional)</Text>
                    <TextInput
                      value={pageRange}
                      onChangeText={setPageRange}
                      placeholder={`All 1-${draft.pages} pages (or e.g. 1-5, 9)`}
                      placeholderTextColor={COLORS.muted}
                      style={styles.input}
                    />
                  </>
                )}
              </>
            )}

            {/* Copies Stepper + Sides */}
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.fieldLabel}>Copies</Text>
                <View style={styles.stepper}>
                  <PressableScale
                    style={styles.stepBtn}
                    onPress={() => setCopies((c) => Math.max(1, c - 1))}
                  >
                    <Minus size={15} color={COLORS.ink} strokeWidth={2.5} />
                  </PressableScale>
                  <Text style={styles.stepVal}>{copies}</Text>
                  <PressableScale
                    style={styles.stepBtn}
                    onPress={() => setCopies((c) => Math.min(200, c + 1))}
                  >
                    <Plus size={15} color={COLORS.ink} strokeWidth={2.5} />
                  </PressableScale>
                </View>
              </View>

              {jobMode === 'document' && (
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.fieldLabel}>Sides</Text>
                  <View style={styles.chipRow}>
                    {(['single', 'double'] as const).map((s) => (
                      <PressableScale
                        key={s}
                        onPress={() => setSides(s)}
                        style={[styles.optChip, sides === s && styles.optChipActive]}
                      >
                        <Text style={[styles.optChipText, sides === s && styles.optChipTextActive]}>
                          {s === 'single' ? 'Single' : 'Double'}
                        </Text>
                      </PressableScale>
                    ))}
                  </View>
                </View>
              )}
            </View>

            <Text style={styles.fieldLabel}>Paper Quality</Text>
            <View style={styles.chipRow}>
              <PressableScale
                onPress={() => setPaperGsm('75gsm')}
                style={[styles.optChip, paperGsm === '75gsm' && styles.optChipActive]}
              >
                <Text style={[styles.optChipText, paperGsm === '75gsm' && styles.optChipTextActive]}>
                  75 GSM Standard
                </Text>
              </PressableScale>
              <PressableScale
                onPress={() => setPaperGsm('100gsm')}
                style={[styles.optChip, paperGsm === '100gsm' && styles.optChipActive]}
              >
                <Text style={[styles.optChipText, paperGsm === '100gsm' && styles.optChipTextActive]}>
                  100 GSM Pro (+₹0.50/p)
                </Text>
              </PressableScale>
            </View>

            {jobMode === 'document' && (
              <>
                <Text style={styles.fieldLabel}>Binding</Text>
                <View style={styles.chipRow}>
                  {(['none', 'staple', 'spiral', 'wiro', 'hardcover'] as const).map((b) => (
                    <PressableScale
                      key={b}
                      onPress={() => setBinding(b)}
                      style={[styles.optChip, binding === b && styles.optChipActive]}
                    >
                      <Text style={[styles.optChipText, binding === b && styles.optChipTextActive]}>
                        {b === 'none' ? 'Loose' : `${b[0].toUpperCase()}${b.slice(1)} ₹${BINDING_FEES[b]}`}
                      </Text>
                    </PressableScale>
                  ))}
                </View>
              </>
            )}
          </View>

          {/* Step 3: Delivery & Contact */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>3. Delivery &amp; Contact</Text>

            <View style={styles.chipRow}>
              {(
                [
                  { key: 'address', label: 'Standard' },
                  { key: 'express', label: 'Express +₹25' },
                  { key: 'pickup', label: 'Chala Pickup ₹0' },
                ] as const
              ).map((d) => (
                <PressableScale
                  key={d.key}
                  onPress={() => setDeliveryMode(d.key)}
                  style={[styles.optChip, deliveryMode === d.key && styles.optChipActive]}
                >
                  <Text style={[styles.optChipText, deliveryMode === d.key && styles.optChipTextActive]}>
                    {d.label}
                  </Text>
                </PressableScale>
              ))}
            </View>

            {deliveryMode !== 'pickup' && (
              <>
                <Text style={styles.fieldLabel}>Locality (Vapi &amp; Daman)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                  {localities.map((loc) => (
                    <PressableScale
                      key={loc.id}
                      onPress={() => setLocalityId(loc.id)}
                      style={[styles.optChip, localityId === loc.id && styles.optChipActive]}
                    >
                      <Text
                        style={[
                          styles.optChipText,
                          localityId === loc.id && styles.optChipTextActive,
                        ]}
                      >
                        {loc.name.split('/')[0].trim()}
                      </Text>
                    </PressableScale>
                  ))}
                </ScrollView>
              </>
            )}

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Your full name *"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="10-digit mobile number *"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />

            {deliveryMode !== 'pickup' && (
              <>
                <TextInput
                  value={address}
                  onChangeText={setAddress}
                  placeholder="House / Flat, Society, Landmark *"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />
                <View style={styles.twoCol}>
                  <TextInput
                    value={pin}
                    onChangeText={setPin}
                    keyboardType="number-pad"
                    maxLength={6}
                    placeholder="Pincode *"
                    placeholderTextColor={COLORS.muted}
                    style={[styles.input, { flex: 1 }]}
                  />
                  <TextInput
                    value={coupon}
                    onChangeText={setCoupon}
                    autoCapitalize="characters"
                    placeholder="Coupon (optional)"
                    placeholderTextColor={COLORS.muted}
                    style={[styles.input, { flex: 1 }]}
                  />
                </View>
              </>
            )}

            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Special print instructions (optional)"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>Payment Method</Text>
            <View style={styles.twoCol}>
              <PressableScale
                style={[styles.payCard, paymentMethod === 'razorpay' && styles.payCardActive]}
                onPress={() => setPaymentMethod('razorpay')}
              >
                <Text style={[styles.payTitle, paymentMethod === 'razorpay' && { color: COLORS.successInk }]}>
                  UPI / GPay / Card
                </Text>
                <Text style={styles.paySub}>Instant Razorpay</Text>
              </PressableScale>
              <PressableScale
                style={[styles.payCard, paymentMethod === 'cod' && styles.payCardActive]}
                onPress={() => setPaymentMethod('cod')}
              >
                <Text style={[styles.payTitle, paymentMethod === 'cod' && { color: COLORS.successInk }]}>
                  Cash on Delivery
                </Text>
                <Text style={styles.paySub}>Pay at handover</Text>
              </PressableScale>
            </View>
          </View>

          {/* Bill Summary & Place Order CTA */}
          <View style={styles.billCard}>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>
                Print subtotal ({draft?.pages || 1}p × {copies})
              </Text>
              <Text style={styles.billVal}>{formatINR(quote.subtotal)}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>
                {deliveryMode === 'pickup' ? 'Chala Hub Pickup' : `Delivery (${currentLocality.approxKm} km)`}
              </Text>
              <Text style={styles.billVal}>
                {quote.deliveryFee === 0 ? 'FREE' : formatINR(quote.deliveryFee)}
              </Text>
            </View>
            <View style={[styles.billRow, styles.billTotalRow]}>
              <Text style={styles.billTotalLabel}>Estimated Total</Text>
              <Text style={styles.billTotalVal}>{formatINR(quote.total)}</Text>
            </View>

            <PressableScale style={styles.cta} onPress={placeOrder} disabled={placing || uploading}>
              {placing ? (
                <ActivityIndicator color={COLORS.onSecondary} />
              ) : (
                <>
                  <FileText size={16} color={COLORS.onSecondary} strokeWidth={2.3} />
                  <Text style={styles.ctaText}>
                    {paymentMethod === 'razorpay'
                      ? `Pay ${formatINR(quote.total)} via UPI / Card`
                      : `Place COD Order • ${formatINR(quote.total)}`}
                  </Text>
                </>
              )}
            </PressableScale>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  header: {
    backgroundColor: COLORS.obsidian,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 14,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.onSecondary },
  headerSub: { fontSize: 12.5, color: COLORS.obsidianSub, marginTop: 1 },
  modeRow: { flexDirection: 'row', gap: 8 },
  modePill: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    paddingVertical: 9,
    alignItems: 'center',
  },
  modePillActive: { backgroundColor: COLORS.primary },
  modeText: { fontSize: 12.5, fontWeight: '700', color: COLORS.ink },
  modeTextActive: { color: COLORS.onPrimary },
  body: { padding: 16, paddingBottom: 118, gap: 14 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 16,
    gap: 10,
    ...CARD_SHADOW,
  },
  cardTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.ink },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: COLORS.muted, marginTop: 4 },
  uploadDrop: {
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.outlineStrong,
    borderRadius: RADIUS.md,
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  uploadDropTitle: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  uploadDropSub: { fontSize: 12, color: COLORS.muted, textAlign: 'center' },
  uploadedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.successSoft,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  uploadedName: { fontSize: 13.5, fontWeight: '700', color: COLORS.successInk },
  uploadedMeta: { fontSize: 12, color: COLORS.successInk, marginTop: 1 },
  changeLink: { fontSize: 12.5, fontWeight: '700', color: COLORS.ink, textDecorationLine: 'underline' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  optChip: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.outline,
  },
  optChipActive: { backgroundColor: COLORS.obsidian, borderColor: COLORS.obsidian },
  optChipText: { fontSize: 12.5, fontWeight: '600', color: COLORS.ink2 },
  optChipTextActive: { color: COLORS.onSecondary },
  mixedBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 8,
  },
  mixedTitle: { fontSize: 12.5, fontWeight: '700', color: COLORS.onPrimary },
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
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADIUS.pill,
    padding: 4,
    marginTop: 4,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    fontFamily: MONO_FONT,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    minWidth: 24,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  twoCol: { flexDirection: 'row', gap: 8 },
  payCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1.5,
    borderColor: COLORS.outline,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  payCardActive: { backgroundColor: COLORS.successSoft, borderColor: COLORS.secondary },
  payTitle: { fontSize: 13.5, fontWeight: '700', color: COLORS.ink },
  paySub: { fontSize: 11.5, color: COLORS.muted, marginTop: 2 },
  billCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 16,
    gap: 8,
    ...CARD_SHADOW,
  },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  billLabel: { fontSize: 13, color: COLORS.muted },
  billVal: { fontFamily: MONO_FONT, fontSize: 13, fontWeight: '700', color: COLORS.ink },
  billTotalRow: { borderTopWidth: 1, borderTopColor: COLORS.outline, paddingTop: 10, marginTop: 4 },
  billTotalLabel: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  billTotalVal: {
    fontFamily: MONO_FONT,
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.successInk,
    fontVariant: ['tabular-nums'],
  },
  cta: {
    marginTop: 8,
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: { color: COLORS.onSecondary, fontSize: 15, fontWeight: '700' },
});
