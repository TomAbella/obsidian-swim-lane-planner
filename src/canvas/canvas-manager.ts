import { App, TFile } from "obsidian";
import {
  CanvasData,
  CanvasNode,
  CanvasGroupNode,
  CanvasTextNode,
  CardSwimLaneData,
  LaneSwimLaneData,
  SwimLane,
  CardNode,
  CardType,
  MaturityLevel,
  PLUGIN_VERSION,
} from "../types";
import {
  generateId,
  isNodeInsideGroup,
  detectMaturityFromPosition,
  nowIso,
  slugify,
  lanePrefix,
  extractTitle,
} from "../utils/utils";
import { SwimLanePlannerSettings } from "../types";

export class CanvasManager {
  constructor(private app: App, private settings: SwimLanePlannerSettings) {}

  // ============================================================
  // Canvas File Operations
  // ============================================================

  /**
   * Reads and parses a canvas file
   */
  async readCanvas(file: TFile): Promise<CanvasData> {
    const content = await this.app.vault.read(file);
    try {
      return JSON.parse(content) as CanvasData;
    } catch (e) {
      throw new Error(`Failed to parse canvas file: ${e.message}`);
    }
  }

  /**
   * Writes canvas data back to file
   */
  async writeCanvas(file: TFile, data: CanvasData): Promise<void> {
    const content = JSON.stringify(data, null, 2);
    await this.app.vault.modify(file, content);
  }

  // ============================================================
  // Swim Lane Operations
  // ============================================================

  /**
   * Returns all swim lane groups from a canvas
   */
  getSwimLanes(canvas: CanvasData): CanvasGroupNode[] {
    return canvas.nodes.filter(
      (n): n is CanvasGroupNode =>
        n.type === "group" &&
        !!(n as CanvasGroupNode).swimLaneData?.isSwimLane
    );
  }

  /**
   * Returns all cards that belong to a specific swim lane
   */
  getCardsInLane(canvas: CanvasData, laneId: string): (CanvasTextNode)[] {
    return canvas.nodes.filter(
      (n): n is CanvasTextNode =>
        n.type === "text" && n.swimLaneData?.laneId === laneId
    );
  }

  /**
   * Builds a resolved SwimLane object with its cards
   */
  resolveSwimLane(canvas: CanvasData, group: CanvasGroupNode): SwimLane {
    const cards = this.getCardsInLane(canvas, group.swimLaneData!.laneId);
    return {
      node: group,
      data: group.swimLaneData!,
      cards: cards.map((card) => ({
        node: card,
        data: card.swimLaneData!,
        lane: group,
      })),
    };
  }

  /**
   * Creates a new swim lane group and adds it to the canvas
   */
  createSwimLane(canvas: CanvasData, name: string): CanvasGroupNode {
    const existingLanes = this.getSwimLanes(canvas);
    const laneId = slugify(name);

    // Position below the last existing lane
    let yOffset = 80;
    if (existingLanes.length > 0) {
      const lastLane = existingLanes[existingLanes.length - 1];
      yOffset =
        lastLane.y + lastLane.height + this.settings.laneSpacing;
    }

    const group: CanvasGroupNode = {
      id: generateId(),
      type: "group",
      label: name,
      x: 0,
      y: yOffset,
      width: this.settings.defaultLaneWidth,
      height: this.settings.defaultLaneHeight,
      color: "6",
      swimLaneData: {
        version: PLUGIN_VERSION,
        isSwimLane: true,
        laneId,
        featureArea: name,
        status: "planning",
        owner: "",
        createdBy: "swim-lane-planner",
        createdAt: nowIso(),
      },
    };

    canvas.nodes.push(group);

    // Add column guide cards if enabled
    if (this.settings.showColumnGuides) {
      this.addColumnGuides(canvas, group);
    }

    return group;
  }

  /**
   * Adds faint column guide labels inside a swim lane
   */
  private addColumnGuides(
    canvas: CanvasData,
    group: CanvasGroupNode
  ): void {
    const third = group.width / 3;
    const guides = [
      { label: "◀ PROTOTYPE", x: group.x + 10 },
      { label: "MVP", x: group.x + third + 10 },
      { label: "VISION ▶", x: group.x + third * 2 + 10 },
    ];

    for (const guide of guides) {
      canvas.nodes.push({
        id: generateId(),
        type: "text",
        text: guide.label,
        x: guide.x,
        y: group.y + 10,
        width: third - 20,
        height: 30,
        color: "6",
      } as CanvasTextNode);
    }
  }

  // ============================================================
  // Card Metadata Operations
  // ============================================================

  /**
   * Sets the type of a card, updates its metadata and color
   */
  setCardType(
    canvas: CanvasData,
    cardId: string,
    cardType: CardType
  ): void {
    const node = canvas.nodes.find(
      (n): n is CanvasTextNode => n.id === cardId && n.type === "text"
    );
    if (!node) return;

    // Initialize or update swimLaneData
    if (!node.swimLaneData) {
      const laneGroup = this.detectParentLane(canvas, node);
      node.swimLaneData = this.createDefaultCardData(
        node,
        laneGroup,
        cardType
      );
    } else {
      node.swimLaneData.cardType = cardType;
    }

    // Auto-color if enabled
    if (this.settings.autoColorCards) {
      node.color = this.settings.cardTypeColors[cardType];
    }
  }

  /**
   * Adds a dependency to a card
   */
  addDependency(
    canvas: CanvasData,
    cardId: string,
    dependencyNoteName: string
  ): void {
    const node = canvas.nodes.find(
      (n): n is CanvasTextNode => n.id === cardId && n.type === "text"
    );
    if (!node?.swimLaneData) return;

    if (!node.swimLaneData.dependencies.includes(dependencyNoteName)) {
      node.swimLaneData.dependencies.push(dependencyNoteName);
    }
  }

  /**
   * Removes a dependency from a card
   */
  removeDependency(
    canvas: CanvasData,
    cardId: string,
    dependencyNoteName: string
  ): void {
    const node = canvas.nodes.find(
      (n): n is CanvasTextNode => n.id === cardId && n.type === "text"
    );
    if (!node?.swimLaneData) return;

    node.swimLaneData.dependencies = node.swimLaneData.dependencies.filter(
      (d) => d !== dependencyNoteName
    );
  }

  /**
   * Updates maturity level of a card
   */
  setMaturityLevel(
    canvas: CanvasData,
    cardId: string,
    maturity: MaturityLevel
  ): void {
    const node = canvas.nodes.find(
      (n): n is CanvasTextNode => n.id === cardId && n.type === "text"
    );
    if (!node?.swimLaneData) return;
    node.swimLaneData.maturityLevel = maturity;
  }

  /**
   * Marks a card as converted to a note
   */
  markConverted(
    canvas: CanvasData,
    cardId: string,
    notePath: string
  ): void {
    const node = canvas.nodes.find(
      (n): n is CanvasTextNode => n.id === cardId && n.type === "text"
    );
    if (!node?.swimLaneData) return;
    node.swimLaneData.convertedToNote = true;
    node.swimLaneData.noteLink = notePath;
  }

  // ============================================================
  // Auto-Align
  // ============================================================

  /**
   * Re-arranges all swim lanes vertically and
   * sorts cards within lanes into three columns by maturity
   */
  autoAlign(canvas: CanvasData): void {
    const lanes = this.getSwimLanes(canvas);
    let yOffset = 80;

    for (const lane of lanes) {
      // Move lane to correct Y position
      lane.y = yOffset;

      // Update lane dimensions if needed
      lane.width = this.settings.defaultLaneWidth;
      lane.height = this.settings.defaultLaneHeight;

      // Get cards in this lane
      const cards = this.getCardsInLane(
        canvas,
        lane.swimLaneData!.laneId
      );

      // Group cards by maturity (or detect from position)
      const byMaturity: Record<MaturityLevel, CanvasTextNode[]> = {
        prototype: [],
        mvp: [],
        vision: [],
      };

      for (const card of cards) {
        let maturity: MaturityLevel;
        if (card.swimLaneData?.maturityLevel) {
          maturity = card.swimLaneData.maturityLevel;
        } else {
          maturity = detectMaturityFromPosition(
            card.x,
            lane.x,
            lane.width
          );
          if (card.swimLaneData) {
            card.swimLaneData.maturityLevel = maturity;
          }
        }
        byMaturity[maturity].push(card);
      }

      // Position cards in three columns
      const third = lane.width / 3;
      const colX: Record<MaturityLevel, number> = {
        prototype: lane.x + 20,
        mvp: lane.x + third + 20,
        vision: lane.x + third * 2 + 20,
      };

      for (const maturity of ["prototype", "mvp", "vision"] as MaturityLevel[]) {
        let cardY = lane.y + 50;
        for (const card of byMaturity[maturity]) {
          card.x = colX[maturity];
          card.y = cardY;
          card.width = this.settings.cardWidth;
          card.height = this.settings.cardHeight;
          cardY += this.settings.cardHeight + this.settings.cardSpacing;
        }

        // Expand lane height if needed
        const neededHeight = 50 + byMaturity[maturity].length * (this.settings.cardHeight + this.settings.cardSpacing) + 20;
        if (neededHeight > lane.height) {
          lane.height = neededHeight;
        }
      }

      yOffset += lane.height + this.settings.laneSpacing;
    }
  }

  // ============================================================
  // Note Name Generation
  // ============================================================

  /**
   * Generates a proposed note name for a card
   */
  generateNoteName(card: CanvasTextNode, lane: CanvasGroupNode): string {
    const prefix = lanePrefix(
      lane.swimLaneData?.laneId ?? "UNK",
      this.settings.prefixLength
    );
    const maturity = card.swimLaneData?.maturityLevel ?? "prototype";
    const cardType = card.swimLaneData?.cardType ?? "feature";

    const typeIndicator =
      cardType === "risk"
        ? "RISK-"
        : cardType === "dependency"
        ? "DEP-"
        : cardType === "question"
        ? "Q-"
        : "";

    const title = slugify(
      extractTitle(card.text),
      this.settings.titleMaxLength
    );

    if (this.settings.includeMaturityInFilename) {
      const mat =
        maturity.charAt(0).toUpperCase() + maturity.slice(1);
      return `${prefix}-${mat}-${typeIndicator}${title}`;
    }

    return `${prefix}-${typeIndicator}${title}`;
  }

  /**
   * Generates note names for all unassigned cards
   */
  generateAllNoteNames(canvas: CanvasData): void {
    const lanes = this.getSwimLanes(canvas);

    for (const lane of lanes) {
      const cards = this.getCardsInLane(
        canvas,
        lane.swimLaneData!.laneId
      );
      for (const card of cards) {
        if (!card.swimLaneData) continue;
        if (!card.swimLaneData.noteName) {
          card.swimLaneData.noteName = this.generateNoteName(card, lane);
        }
      }
    }
  }

  // ============================================================
  // Helpers
  // ============================================================

  /**
   * Detects which lane group a card node is inside
   */
  private detectParentLane(
    canvas: CanvasData,
    card: CanvasTextNode
  ): CanvasGroupNode | null {
    const groups = canvas.nodes.filter(
      (n): n is CanvasGroupNode =>
        n.type === "group" && !!n.swimLaneData?.isSwimLane
    );

    return (
      groups.find((g) => isNodeInsideGroup(card, g)) ?? null
    );
  }

  /**
   * Creates default swimLaneData for a new card
   */
  private createDefaultCardData(
    card: CanvasTextNode,
    lane: CanvasGroupNode | null,
    cardType: CardType
  ): CardSwimLaneData {
    const maturity = lane
      ? detectMaturityFromPosition(card.x, lane.x, lane.width)
      : "prototype";

    return {
      version: PLUGIN_VERSION,
      cardType,
      laneId: lane?.swimLaneData?.laneId ?? "",
      maturityLevel: maturity,
      noteName: "",
      dependencies: [],
      blocks: [],
      tags: [],
      priority: "medium",
      status: "draft",
      createdBy: "swim-lane-planner",
      createdAt: nowIso(),
      convertedToNote: false,
      noteLink: null,
    };
  }
}
