export const en = {
  langName: 'English',
  brand: 'PrintKarr',
  nav: {
    home: 'Home',
    shop: 'Shop',
    upload: 'Upload',
    orders: 'Orders',
    account: 'Account',
  },
  web: {
    heroTitle: 'Submission tomorrow? Prints reach your door today.',
    heroSub: 'Print PDFs, assignments, admit cards, and spiral-bound reports from our Chala, Vapi print desk.',
    heroPrimaryCta: 'Upload & print',
    heroSecondaryCta: 'How it works',
    getApp: 'Get the Android app',
  },
  app: {
    uploadHeadline: 'Upload a file to print',
    uploadSub: 'PDF, JPG or PNG up to 20 MB',
    uploadCta: 'Choose file',
    emptyCartTitle: 'Your cart is empty',
    emptyCartCta: 'Upload a file',
    addToCart: 'Add to cart',
    viewCart: 'View cart',
    payPrefix: 'Pay',
    reprintTrust: 'Free reprint on defect',
    privacyTrust: 'Files auto-deleted after printing',
    deliveryPending: 'Delivery fee confirmed from server config',
  },
} as const;

export type Dictionary = {
  [K in keyof typeof en]: (typeof en)[K] extends string
    ? string
    : { [Sub in keyof (typeof en)[K]]: string };
};
