/** FDI notation helpers. The database stores FDI numbers, never Universal numbers. */
const ADULT_FDI_TO_UNIVERSAL: Record<number, string> = {
  18:'2',17:'2',16:'3',15:'4',14:'5',13:'6',12:'7',11:'8',
  21:'9',22:'10',23:'11',24:'12',25:'13',26:'14',27:'15',28:'16',
  38:'17',37:'18',36:'19',35:'20',34:'21',33:'22',32:'23',31:'24',
  41:'25',42:'26',43:'27',44:'28',45:'29',46:'30',47:'31',48:'32',
};
const PRIMARY_FDI_TO_UNIVERSAL: Record<number, string> = {
  55:'A',54:'B',53:'C',52:'D',51:'E',
  61:'F',62:'G',63:'H',64:'I',65:'J',
  75:'K',74:'L',73:'M',72:'N',71:'O',
  81:'P',82:'Q',83:'R',84:'S',85:'T',
};

export const isValidFdiTooth = (tooth: number): boolean =>
  Number.isInteger(tooth) &&
  (tooth in ADULT_FDI_TO_UNIVERSAL || tooth in PRIMARY_FDI_TO_UNIVERSAL);

export const fdiToUniversal = (tooth: number): string =>
  ADULT_FDI_TO_UNIVERSAL[tooth] || PRIMARY_FDI_TO_UNIVERSAL[tooth] || String(tooth);
