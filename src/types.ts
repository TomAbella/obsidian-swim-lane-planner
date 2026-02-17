// ============================================================
// Core Types for Swim Lane Planner
// ============================================================

export type CardType = "feature" | "risk" | "dependency" | "question";
export type MaturityLevel = "prototype" | "mvp" | "vision";
export type Priority = "high" | "medium" | "low";
export type NoteStatus = "draft" | "in-progress" | "complete";
export type OrganizationStyle = "flat" | "by-type" | "by-lane";

// ============================================================
// Canvas Data Extensions
// ============================================================

/**
 * Custom metadata stored in each Canvas card's JSON.
 * Added as `swimLaneData` property on canvas nodes.
 */
export interface CardSwimLaneData {
  version: string;
  cardType: CardType;
  laneId: string;
  maturityLevel: MaturityLevel;
  noteName: string;
  dependencies: string[];       // Note names this card depends on
  blocks: string[];             // Note names this card blocks
  tags: string[];
  priority: Priority;
  status: NoteStatus;
  createdBy: string;
  createdAt: string;
  convertedToNote: boolean;
  noteLink: string | null;      // Vault path of generated note
}

/**
 * Custom metadata stored in each Canvas group node.
 * Groups represent swim lanes.
 */
export interface LaneSwimLaneData {
  version: string;
  isSwimLane: boolean;
  laneId: string;
  featureArea: string;
  status: string;
  owner: string;
  createdBy: string;
  createdAt: string;
  noteLink?: string;            // Vault path of lane overview note
}

// ============================================================
// Canvas Node Types (matching Obsidian's JSON Canvas spec)
// ============================================================

export interface CanvasTextNode {
  id: string;
  type: "text";
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  swimLaneData?: CardSwimLaneData;
}

export interface CanvasFileNode {
  id: string;
  type: "file";
  file: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  swimLaneData?: CardSwimLaneData;
}

export interface CanvasGroupNode {
  id: string;
  type: "group";
  label?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  swimLaneData?: LaneSwimLaneData;
}

export type CanvasNode = CanvasTextNode | CanvasFileNode | CanvasGroupNode;

export interface CanvasEdge {
  id: string;
  fromNode: string;
  toNode: string;
  fromSide?: "top" | "right" | "bottom" | "left";
  toSide?: "top" | "right" | "bottom" | "left";
  label?: string;
  color?: string;
}

export interface CanvasData {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}

// ============================================================
// Processed / Internal Types
// ============================================================

/**
 * A swim lane (group) with its cards resolved
 */
export interface SwimLane {
  node: CanvasGroupNode;
  data: LaneSwimLaneData;
  cards: CardNode[];
}

/**
 * A card node (text or file) that belongs to a swim lane
 */
export interface CardNode {
  node: CanvasTextNode | CanvasFileNode;
  data: CardSwimLaneData;
  lane: CanvasGroupNode;
}

// ============================================================
// Conversion Types
// ============================================================

export interface ConversionOptions {
  outputFolder: string;
  createLaneNotes: boolean;
  createCardNotes: boolean;
  generateIndex: boolean;
  organizationStyle: OrganizationStyle;
  updateCanvasWithLinks: boolean;
  preserveCanvas: boolean;
}

export interface ConversionPreview {
  canvasName: string;
  lanes: LanePreview[];
  totalCards: number;
  featureCount: number;
  riskCount: number;
  dependencyCount: number;
  questionCount: number;
  estimatedFiles: number;
}

export interface LanePreview {
  name: string;
  cardCount: number;
}

export interface ConversionResult {
  lanesCreated: number;
  cardsCreated: number;
  indexCreated: boolean;
  errors: ConversionError[];
  outputFolder: string;
}

export interface ConversionError {
  source: string;
  message: string;
}

// ============================================================
// Note Generation Types
// ============================================================

export interface GeneratedNote {
  filename: string;
  content: string;
  folder: string;
}

export interface TemplateVariables {
  [key: string]: string;
}

export type TemplateType =
  | "lane-overview"
  | "feature-card"
  | "risk-card"
  | "dependency-card"
  | "question-card"
  | "index";

// ============================================================
// Validation Types
// ============================================================

export interface ValidationResult {
  valid: boolean;
  warnings: ValidationIssue[];
  errors: ValidationIssue[];
}

export interface ValidationIssue {
  type: "warning" | "error";
  message: string;
  nodeId?: string;
}

// ============================================================
// Plugin Settings
// ============================================================

export interface SwimLanePlannerSettings {
  // General
  defaultOutputFolder: string;
  createLaneNotes: boolean;
  createCardNotes: boolean;
  generateIndex: boolean;
  autoOpenIndex: boolean;

  // Folder Structure
  organizationStyle: OrganizationStyle;
  laneNotesFolder: string;
  cardNotesFolder: string;

  // Note Naming
  prefixLength: number;
  includeMaturityInFilename: boolean;
  titleMaxLength: number;

  // Card Colors
  cardTypeColors: {
    feature: string;
    risk: string;
    dependency: string;
    question: string;
  };
  autoColorCards: boolean;

  // Swim Lane Layout
  defaultLaneWidth: number;
  defaultLaneHeight: number;
  laneSpacing: number;
  cardWidth: number;
  cardHeight: number;
  cardSpacing: number;
  showColumnGuides: boolean;

  // Templates (stored as strings)
  templates: Record<TemplateType, string>;

  // Advanced
  preserveCanvas: boolean;
  updateCanvasWithLinks: boolean;
  warnCardsWithoutTypes: boolean;
  warnDuplicateNames: boolean;
  warnBrokenDependencies: boolean;
}

export const PLUGIN_ID = "swim-lane-planner";
export const PLUGIN_VERSION = "1.0";
