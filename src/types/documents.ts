export type AppModuleType = 'ppt' | 'word' | 'excel';

export interface BaseDocumentMeta {
  id: string;
  type: AppModuleType;
  title: string;
  createdAt: number;
  updatedAt: number;
  starred?: boolean;
  templateId?: string;
}

// ==========================================
// POWERPOINT (DECK) DOCUMENT MODEL
// ==========================================

export type SlideLayoutType =
  | 'title'
  | 'title-content'
  | 'two-column'
  | 'bento-grid'
  | 'kpi-stats'
  | 'timeline'
  | 'flowchart'
  | 'comparison'
  | 'image-text'
  | 'chart'
  | 'table'
  | 'quote'
  | 'section-header'
  | 'blank';

export type SlideTransition = 'none' | 'fade' | 'slide' | 'push' | 'wipe' | 'zoom' | 'morph';

export interface SlideBackground {
  type: 'solid' | 'gradient';
  color: string;
  gradientEnd?: string;
  gradientAngle?: number;
}

export interface BaseSlideElement {
  id: string;
  type: 'text' | 'shape' | 'image' | 'chart' | 'table';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  zIndex?: number;
  locked?: boolean;
  visible?: boolean;
  name?: string;
  altText?: string;
  flipX?: boolean;
  flipY?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  entranceAnimation?: 'none' | 'fadeIn' | 'popIn' | 'slideUp' | 'slideLeft' | 'zoomBounce';
  animationDelayMs?: number;
}

export interface TextElement extends BaseSlideElement {
  type: 'text';
  text: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: 'normal' | 'bold';
  fontStyle: 'normal' | 'italic';
  textDecoration: 'none' | 'underline';
  color: string;
  align: 'left' | 'center' | 'right';
  verticalAlign: 'top' | 'middle' | 'bottom';
  lineHeight?: number;
  backgroundColor?: string;
  padding?: number;
  bulletList?: boolean;
}

export type ShapeKind =
  | 'rect'
  | 'roundRect'
  | 'pill'
  | 'diamond'
  | 'circle'
  | 'triangle'
  | 'arrowRight'
  | 'arrowDown'
  | 'star'
  | 'line';

export interface ShapeElement extends BaseSlideElement {
  type: 'shape';
  shapeType: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  cornerRadius?: number;
  text?: string;
  textColor?: string;
  fontSize?: number;
}

export interface ImageElement extends BaseSlideElement {
  type: 'image';
  src: string;
  alt?: string;
  fit: 'cover' | 'contain';
  cornerRadius?: number;
}

export interface ChartDataPoint {
  label: string;
  value: number;
  series2?: number;
  series3?: number;
}

export interface ChartElement extends BaseSlideElement {
  type: 'chart';
  chartType: 'bar' | 'line' | 'pie' | 'area';
  title: string;
  data: ChartDataPoint[];
  seriesNames?: string[];
  colors?: string[];
  showLegend?: boolean;
  backgroundColor?: string;
  textColor?: string;
}

export interface TableElement extends BaseSlideElement {
  type: 'table';
  rows: string[][];
  headerRow?: boolean;
  headerBg?: string;
  headerColor?: string;
  cellBg?: string;
  altRowBg?: string;
  textColor?: string;
  borderColor?: string;
  fontSize?: number;
}

export type SlideElement =
  | TextElement
  | ShapeElement
  | ImageElement
  | ChartElement
  | TableElement;

export interface Slide {
  id: string;
  layout: SlideLayoutType;
  background?: SlideBackground;
  transition?: SlideTransition;
  hidden?: boolean;
  speakerNotes: string;
  elements: SlideElement[];
}

export interface DeckDocument extends BaseDocumentMeta {
  type: 'ppt';
  themeId: string;
  aspectRatio: '16:9' | '4:3' | '1:1' | '9:16';
  slides: Slide[];
}

export interface DeckTheme {
  id: string;
  name: string;
  description: string;
  isDark: boolean;
  bg: string;
  bgSecondary: string;
  bgGradientEnd?: string;
  designMotif?: 'stripe' | 'sidebar' | 'frame' | 'pill' | 'minimal';
  hardShadow?: boolean;
  glassCard?: boolean;
  gridPattern?: boolean;
  scanlines?: boolean;
  surface: string;
  titleColor: string;
  bodyColor: string;
  mutedColor: string;
  accentColor: string;
  accentSecondary: string;
  borderColor: string;
  fontTitle: string;
  fontBody: string;
  chartPalette: string[];
}

// ==========================================
// WORD (DOC) DOCUMENT MODEL
// ==========================================

export interface WordPageLayout {
  size: 'A4' | 'Letter';
  orientation: 'portrait' | 'landscape';
  margins: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  headerText: string;
  footerText: string;
  showPageNumbers: boolean;
  pageBorder?: 'none' | 'single' | 'double';
  pageColor?: string;
  watermark?: string;
}

export interface DocComment {
  id: string;
  quote: string;
  text: string;
  author: string;
  createdAt: number;
  resolved?: boolean;
}

export interface DocDocument extends BaseDocumentMeta {
  type: 'word';
  content: Record<string, unknown>; // TipTap JSONContent
  plainTextPreview?: string;
  pageLayout: WordPageLayout;
  comments?: DocComment[];
  trackChanges?: boolean;
}

// ==========================================
// EXCEL (SHEET) DOCUMENT MODEL
// ==========================================

export interface CellFormat {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  bgColor?: string;
  align?: 'left' | 'center' | 'right';
  wrapText?: boolean;
  numberFormat?: 'general' | 'currency' | 'percent' | 'number' | 'date';
  decimals?: number;
  border?: 'none' | 'all' | 'bottom' | 'outer';
}

export interface CellData {
  raw: string; // raw input e.g. "100" or "=SUM(B2:B5)"
  format?: CellFormat;
}

export interface SheetChart {
  id: string;
  type: 'bar' | 'line' | 'pie' | 'area';
  title: string;
  dataRange: string; // e.g. "A1:C5"
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ConditionalRule {
  id: string;
  range: string;
  operator: 'gt' | 'lt' | 'eq' | 'contains' | 'bar' | 'colorScale';
  value: string;
  bgColor: string;
  textColor: string;
}

export interface CellValidation {
  id: string;
  range: string;
  values: string[];
}

export interface SheetTab {
  id: string;
  name: string;
  tabColor?: string;
  showFormulas?: boolean;
  cells: Record<string, CellData>;
  colWidths: Record<number, number>;
  rowHeights: Record<number, number>;
  freezePane?: { row: number; col: number };
  charts: SheetChart[];
  conditionalRules: ConditionalRule[];
  validations?: CellValidation[];
  filters?: Record<number, string[]>;
}

export interface SheetDocument extends BaseDocumentMeta {
  type: 'excel';
  activeSheetId: string;
  namedRanges?: Record<string, string>;
  sheets: SheetTab[];
}

export type SmartDocument = DeckDocument | DocDocument | SheetDocument;

export interface SelectionContext {
  module: AppModuleType;
  activeSlideId?: string;
  activeSlideIndex?: number;
  selectedElementIds?: string[];
  activeSheetId?: string;
  selectedRange?: string;
  selectedText?: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  steps?: {
    id: string;
    label: string;
    status: 'pending' | 'running' | 'done' | 'error';
  }[];
  commandCount?: number;
}

export interface DocumentConversation {
  docId: string;
  messages: AIMessage[];
  updatedAt: number;
}
