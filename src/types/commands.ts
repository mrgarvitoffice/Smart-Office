import type {
  CellFormat,
  ChartDataPoint,
  ShapeKind,
  SlideBackground,
  SlideElement,
  SlideLayoutType,
  SlideTransition,
  WordPageLayout,
} from './documents';

export type CommandSource = 'user' | 'ai';

// ==========================================
// DECK (POWERPOINT) COMMANDS
// ==========================================

export type DeckCommand =
  | {
      type: 'deck.rename';
      payload: { title: string };
    }
  | {
      type: 'deck.createSlide';
      payload: {
        slideId?: string;
        index?: number;
        layout?: SlideLayoutType;
        title?: string;
        subtitle?: string;
        leftColumn?: string;
        rightColumn?: string;
        cards?: { title: string; body: string; metric?: string }[];
        tableRows?: string[][];
        imageSrc?: string;
        imageAlt?: string;
        chartTitle?: string;
        chartType?: 'bar' | 'line' | 'pie' | 'area';
        chartData?: ChartDataPoint[];
        background?: SlideBackground;
        speakerNotes?: string;
        transition?: SlideTransition;
      };
    }
  | {
      type: 'deck.deleteSlide';
      payload: { slideId: string };
    }
  | {
      type: 'deck.duplicateSlide';
      payload: { slideId: string; newSlideId?: string };
    }
  | {
      type: 'deck.setSlideLayout';
      payload: { slideId: string; layout: SlideLayoutType };
    }
  | {
      type: 'deck.setSlideBackground';
      payload: { slideId: string; background: SlideBackground | undefined };
    }
  | {
      type: 'deck.setSlideTransition';
      payload: { slideId: string; transition: SlideTransition };
    }
  | {
      type: 'deck.addTextBox';
      payload: {
        slideId: string;
        elementId?: string;
        x: number;
        y: number;
        width: number;
        height: number;
        text: string;
        fontSize?: number;
        fontFamily?: string;
        fontWeight?: 'normal' | 'bold';
        fontStyle?: 'normal' | 'italic';
        textDecoration?: 'none' | 'underline';
        color?: string;
        align?: 'left' | 'center' | 'right';
        verticalAlign?: 'top' | 'middle' | 'bottom';
        backgroundColor?: string;
        padding?: number;
        bulletList?: boolean;
      };
    }
  | {
      type: 'deck.addShape';
      payload: {
        slideId: string;
        elementId?: string;
        shapeType: ShapeKind;
        x: number;
        y: number;
        width: number;
        height: number;
        fill?: string;
        stroke?: string;
        strokeWidth?: number;
        cornerRadius?: number;
        text?: string;
        textColor?: string;
        fontSize?: number;
      };
    }
  | {
      type: 'deck.addImage';
      payload: {
        slideId: string;
        elementId?: string;
        src: string;
        alt?: string;
        x: number;
        y: number;
        width: number;
        height: number;
        fit?: 'cover' | 'contain';
        cornerRadius?: number;
      };
    }
  | {
      type: 'deck.addChart';
      payload: {
        slideId: string;
        elementId?: string;
        chartType: 'bar' | 'line' | 'pie' | 'area';
        title: string;
        data: ChartDataPoint[];
        seriesNames?: string[];
        colors?: string[];
        showLegend?: boolean;
        x: number;
        y: number;
        width: number;
        height: number;
      };
    }
  | {
      type: 'deck.addTable';
      payload: {
        slideId: string;
        elementId?: string;
        rows: string[][];
        headerRow?: boolean;
        x: number;
        y: number;
        width: number;
        height: number;
        fontSize?: number;
      };
    }
  | {
      type: 'deck.updateElement';
      payload: {
        slideId: string;
        elementId: string;
        patch: Partial<SlideElement>;
      };
    }
  | {
      type: 'deck.deleteElement';
      payload: { slideId: string; elementId: string };
    }
  | {
      type: 'deck.reorderElement';
      payload: {
        slideId: string;
        elementId: string;
        direction: 'front' | 'back' | 'forward' | 'backward';
      };
    }
  | {
      type: 'deck.reorderSlides';
      payload: { fromIndex: number; toIndex: number };
    }
  | {
      type: 'deck.applyTheme';
      payload: { themeId: string; recolorExisting?: boolean };
    }
  | {
      type: 'deck.setSpeakerNotes';
      payload: { slideId: string; notes: string };
    }
  | {
      type: 'deck.toggleHideSlide';
      payload: { slideId: string };
    }
  | {
      type: 'deck.setAspectRatio';
      payload: { aspectRatio: '16:9' | '4:3' | '1:1' | '9:16' };
    }
  | {
      type: 'deck.replaceSlides';
      payload: {
        title?: string;
        themeId?: string;
        slides: {
          layout: SlideLayoutType;
          title?: string;
          subtitle?: string;
          leftColumn?: string;
          rightColumn?: string;
          cards?: { title: string; body: string; metric?: string }[];
          tableRows?: string[][];
          imageSrc?: string;
          imageAlt?: string;
          chartTitle?: string;
          chartType?: 'bar' | 'line' | 'pie' | 'area';
          chartData?: ChartDataPoint[];
          speakerNotes?: string;
          transition?: SlideTransition;
        }[];
      };
    };

// ==========================================
// DOC (WORD) COMMANDS
// ==========================================

export type DocCommand =
  | { type: 'doc.rename'; payload: { title: string } }
  | {
      type: 'doc.setContent';
      payload: {
        content: Record<string, unknown>;
        plainTextPreview?: string;
      };
    }
  | {
      type: 'doc.insertHeading';
      payload: {
        level: 1 | 2 | 3;
        text: string;
        index?: number;
        align?: 'left' | 'center' | 'right';
        color?: string;
        fontFamily?: string;
      };
    }
  | {
      type: 'doc.insertParagraph';
      payload: {
        text: string;
        bold?: boolean;
        italic?: boolean;
        align?: 'left' | 'center' | 'right' | 'justify';
        color?: string;
        fontSize?: string;
        fontFamily?: string;
      };
    }
  | {
      type: 'doc.insertCallout';
      payload: { text: string; italic?: boolean };
    }
  | {
      type: 'doc.insertDivider';
    }
  | {
      type: 'doc.insertList';
      payload: { ordered?: boolean; items: string[] };
    }
  | {
      type: 'doc.insertTable';
      payload: { rows: string[][]; headerRow?: boolean };
    }
  | {
      type: 'doc.insertImage';
      payload: { src: string; alt?: string };
    }
  | {
      type: 'doc.applyStyle';
      payload: {
        targetText?: string;
        bold?: boolean;
        italic?: boolean;
        underline?: boolean;
        color?: string;
        fontSize?: string;
        fontFamily?: string;
        align?: 'left' | 'center' | 'right' | 'justify';
      };
    }
  | {
      type: 'doc.replaceText';
      payload: { search: string; replace: string; replaceAll?: boolean };
    }
  | {
      type: 'doc.setPageLayout';
      payload: Partial<WordPageLayout>;
    }
  | {
      type: 'doc.addComment';
      payload: { quote: string; text: string; author?: string };
    }
  | {
      type: 'doc.resolveComment';
      payload: { commentId: string };
    }
  | {
      type: 'doc.deleteComment';
      payload: { commentId: string };
    }
  | {
      type: 'doc.toggleTrackChanges';
      payload?: { enabled?: boolean };
    };

// ==========================================
// SHEET (EXCEL) COMMANDS
// ==========================================

export type SheetCommand =
  | { type: 'sheet.rename'; payload: { title: string } }
  | {
      type: 'sheet.setCell';
      payload: {
        sheetId?: string;
        cell: string; // e.g. "A1"
        raw: string;
        format?: CellFormat;
      };
    }
  | {
      type: 'sheet.setRange';
      payload: {
        sheetId?: string;
        startCell: string; // e.g. "A1"
        values: (string | number)[][];
        format?: CellFormat;
      };
    }
  | {
      type: 'sheet.setFormula';
      payload: {
        sheetId?: string;
        cell: string;
        formula: string;
      };
    }
  | {
      type: 'sheet.formatRange';
      payload: {
        sheetId?: string;
        range: string; // e.g. "A1:D1"
        format: CellFormat;
      };
    }
  | {
      type: 'sheet.addSheet';
      payload: { sheetId?: string; name: string };
    }
  | {
      type: 'sheet.renameSheet';
      payload: { sheetId: string; name: string };
    }
  | {
      type: 'sheet.deleteSheet';
      payload: { sheetId: string };
    }
  | {
      type: 'sheet.setActiveSheet';
      payload: { sheetId: string };
    }
  | {
      type: 'sheet.insertChart';
      payload: {
        sheetId?: string;
        chartId?: string;
        chartType: 'bar' | 'line' | 'pie' | 'area';
        title: string;
        dataRange: string;
        x?: number;
        y?: number;
        width?: number;
        height?: number;
      };
    }
  | {
      type: 'sheet.deleteChart';
      payload: { sheetId?: string; chartId: string };
    }
  | {
      type: 'sheet.sortRange';
      payload: {
        sheetId?: string;
        range: string;
        columnIndex: number; // 0-based relative to range or sheet col
        direction: 'asc' | 'desc';
        hasHeader?: boolean;
      };
    }
  | {
      type: 'sheet.filterRange';
      payload: {
        sheetId?: string;
        colIndex: number;
        allowedValues: string[] | null;
      };
    }
  | {
      type: 'sheet.setFreezePane';
      payload: { sheetId?: string; row: number; col: number };
    }
  | {
      type: 'sheet.setColumnWidth';
      payload: { sheetId?: string; colIndex: number; width: number };
    }
  | {
      type: 'sheet.setRowHeight';
      payload: { sheetId?: string; rowIndex: number; height: number };
    }
  | {
      type: 'sheet.addConditionalRule';
      payload: {
        sheetId?: string;
        range: string;
        operator: 'gt' | 'lt' | 'eq' | 'contains' | 'bar' | 'colorScale';
        value: string;
        bgColor: string;
        textColor: string;
      };
    }
  | {
      type: 'sheet.createPivot';
      payload: {
        sourceSheetId?: string;
        sourceRange: string;
        rowFieldCol: number;
        valueFieldCol: number;
        agg: 'sum' | 'avg' | 'count';
        targetSheetName?: string;
      };
    }
  | {
      type: 'sheet.insertRow';
      payload: { sheetId?: string; rowIndex: number };
    }
  | {
      type: 'sheet.deleteRow';
      payload: { sheetId?: string; rowIndex: number };
    }
  | {
      type: 'sheet.insertCol';
      payload: { sheetId?: string; colIndex: number };
    }
  | {
      type: 'sheet.deleteCol';
      payload: { sheetId?: string; colIndex: number };
    }
  | {
      type: 'sheet.duplicateSheet';
      payload: { sheetId: string };
    }
  | {
      type: 'sheet.setTabColor';
      payload: { sheetId: string; color: string | undefined };
    }
  | {
      type: 'sheet.toggleShowFormulas';
      payload: { sheetId?: string };
    }
  | {
      type: 'sheet.removeDuplicates';
      payload: { sheetId?: string; range: string };
    }
  | {
      type: 'sheet.addValidation';
      payload: { sheetId?: string; range: string; values: string[] };
    };

export type OfficeCommand = DeckCommand | DocCommand | SheetCommand;

export interface CommandEnvelope {
  id: string;
  command: OfficeCommand;
  source: CommandSource;
  timestamp: number;
  description?: string;
}
