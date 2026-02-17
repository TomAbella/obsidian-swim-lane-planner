import { App, normalizePath, TFile } from "obsidian";
import {
  SwimLane,
  CardNode,
  CanvasData,
  GeneratedNote,
  TemplateType,
  ConversionOptions,
} from "../types";
import {
  fillTemplate,
  toYamlList,
  toMarkdownList,
  formatDate,
  sanitizeFilename,
  extractTitle,
  extractBody,
} from "../utils/utils";
import { SwimLanePlannerSettings } from "../types";

export class NoteGenerator {
  constructor(
    private app: App,
    private settings: SwimLanePlannerSettings
  ) {}

  // ============================================================
  // Lane Overview Note
  // ============================================================

  generateLaneNote(
    lane: SwimLane,
    canvasName: string,
    options: ConversionOptions
  ): GeneratedNote {
    const template = this.getTemplate("lane-overview");
    const today = formatDate(new Date());
    const canvasLink = `[[${canvasName}]]`;

    const allCards = lane.cards;
    const protoCards = allCards.filter(
      (c) => c.data.maturityLevel === "prototype"
    );
    const mvpCards = allCards.filter(
      (c) => c.data.maturityLevel === "mvp"
    );
    const visionCards = allCards.filter(
      (c) => c.data.maturityLevel === "vision"
    );

    const risks = allCards.filter((c) => c.data.cardType === "risk");
    const dependencies = allCards.filter(
      (c) => c.data.cardType === "dependency"
    );
    const questions = allCards.filter(
      (c) => c.data.cardType === "question"
    );

    // Collect all external dependencies referenced by cards in this lane
    const externalDeps = [
      ...new Set(allCards.flatMap((c) => c.data.dependencies)),
    ];

    const variables: Record<string, string> = {
      "lane-name": lane.data.featureArea,
      "lane-id": lane.data.laneId,
      "canvas-link": canvasLink,
      "canvas-name": canvasName,
      date: today,
      "cards-list": toYamlList(
        allCards.map((c) => c.data.noteName).filter(Boolean)
      ),
      "prototype-cards":
        protoCards.length > 0
          ? protoCards
              .map((c) => `- [[${c.data.noteName}]] — ${extractTitle(c.node.type === 'text' ? c.node.text : c.node.file)}`)
              .join("\n")
          : "- (None defined yet)",
      "mvp-cards":
        mvpCards.length > 0
          ? mvpCards
              .map((c) => `- [[${c.data.noteName}]] — ${extractTitle(c.node.type === 'text' ? c.node.text : c.node.file)}`)
              .join("\n")
          : "- (None defined yet)",
      "vision-cards":
        visionCards.length > 0
          ? visionCards
              .map((c) => `- [[${c.data.noteName}]] — ${extractTitle(c.node.type === 'text' ? c.node.text : c.node.file)}`)
              .join("\n")
          : "- (None defined yet)",
      "dependencies-list":
        externalDeps.length > 0
          ? toMarkdownList(externalDeps)
          : "- (None)",
      "risks-list":
        risks.length > 0
          ? risks.map((r) => `- [[${r.data.noteName}]]`).join("\n")
          : "- (None)",
      "questions-list":
        questions.length > 0
          ? questions.map((q) => `- [[${q.data.noteName}]]`).join("\n")
          : "- (None)",
    };

    const content = fillTemplate(template, variables);
    const filename = `${sanitizeFilename(lane.data.featureArea)}.md`;
    const folder = this.getLaneFolder(options);

    return { filename, content, folder };
  }

  // ============================================================
  // Card Notes
  // ============================================================

  generateCardNote(
    card: CardNode,
    canvasName: string,
    options: ConversionOptions
  ): GeneratedNote {
    const templateType = `${card.data.cardType}-card` as TemplateType;
    const template = this.getTemplate(templateType);
    const today = formatDate(new Date());
    const canvasLink = `[[${canvasName}]]`;
    const parentLaneLink = `[[${sanitizeFilename(card.lane.swimLaneData?.featureArea ?? "Unknown")}]]`;

    const title = extractTitle(card.node.type === 'text' ? card.node.text : card.node.file);
    const body = extractBody(card.node.type === 'text' ? card.node.text : card.node.file);

    // Dependency section for feature notes
    const depsSection =
      card.data.dependencies.length > 0
        ? `**Requires:**\n${card.data.dependencies.map((d) => `- [[${d}]]`).join("\n")}`
        : "- (None)";

    const variables: Record<string, string> = {
      title,
      content: body || title,
      "parent-lane-link": parentLaneLink,
      "lane-id": card.data.laneId,
      maturity: card.data.maturityLevel,
      "card-type": card.data.cardType,
      "canvas-id": card.node.id,
      "canvas-link": canvasLink,
      "canvas-name": canvasName,
      date: today,
      "dependencies-array": toYamlList(card.data.dependencies),
      "dependencies-section": depsSection,
      "blocks-array": toYamlList(card.data.blocks ?? []),
      "blocks-list":
        card.data.blocks?.length > 0
          ? toMarkdownList(card.data.blocks)
          : "- (None)",
      "depends-on-array": toYamlList(card.data.dependencies),
      "related-features-array": toYamlList(card.data.dependencies),
    };

    const content = fillTemplate(template, variables);
    const filename = `${card.data.noteName}.md`;
    const folder = this.getCardFolder(card.data.cardType, options);

    return { filename, content, folder };
  }

  // ============================================================
  // Index / MOC
  // ============================================================

  generateIndexNote(
    lanes: SwimLane[],
    canvasName: string,
    options: ConversionOptions
  ): GeneratedNote {
    const template = this.getTemplate("index");
    const today = formatDate(new Date());
    const canvasLink = `[[${canvasName}]]`;

    const allCards = lanes.flatMap((l) => l.cards);
    const features = allCards.filter((c) => c.data.cardType === "feature");
    const risks = allCards.filter((c) => c.data.cardType === "risk");
    const deps = allCards.filter((c) => c.data.cardType === "dependency");
    const questions = allCards.filter((c) => c.data.cardType === "question");

    const protoCards = allCards.filter(
      (c) => c.data.maturityLevel === "prototype"
    );
    const mvpCards = allCards.filter((c) => c.data.maturityLevel === "mvp");
    const visionCards = allCards.filter(
      (c) => c.data.maturityLevel === "vision"
    );

    const cardList = (cards: CardNode[]) =>
      cards.length > 0
        ? cards.map((c) => `- [[${c.data.noteName}]]`).join("\n")
        : "- (None)";

    const variables: Record<string, string> = {
      "project-name": canvasName,
      "canvas-link": canvasLink,
      date: today,
      "lane-count": String(lanes.length),
      "total-count": String(allCards.length),
      "feature-count": String(features.length),
      "risk-count": String(risks.length),
      "dependency-count": String(deps.length),
      "question-count": String(questions.length),
      "prototype-count": String(protoCards.length),
      "mvp-count": String(mvpCards.length),
      "vision-count": String(visionCards.length),
      "lanes-list": lanes
        .map(
          (l) =>
            `- [[${sanitizeFilename(l.data.featureArea)}]] (${l.cards.length} cards)`
        )
        .join("\n"),
      "features-list": cardList(features),
      "risks-list": cardList(risks),
      "dependencies-list": cardList(deps),
      "questions-list": cardList(questions),
      "prototype-list": cardList(protoCards),
      "mvp-list": cardList(mvpCards),
      "vision-list": cardList(visionCards),
      "output-folder": options.outputFolder,
    };

    const content = fillTemplate(template, variables);
    return {
      filename: "_Index.md",
      content,
      folder: options.outputFolder,
    };
  }

  // ============================================================
  // File Writing
  // ============================================================

  async writeNote(note: GeneratedNote): Promise<TFile> {
    const folderPath = normalizePath(note.folder);
    const filePath = normalizePath(`${folderPath}/${note.filename}`);

    // Ensure folder exists
    const folderExists = this.app.vault.getAbstractFileByPath(folderPath);
    if (!folderExists) {
      await this.app.vault.createFolder(folderPath);
    }

    // Handle duplicate filenames by appending a number
    let finalPath = filePath;
    let counter = 1;
    while (this.app.vault.getAbstractFileByPath(finalPath)) {
      const base = filePath.replace(".md", "");
      finalPath = `${base}-${counter}.md`;
      counter++;
    }

    return await this.app.vault.create(finalPath, note.content);
  }

  // ============================================================
  // Folder Resolution
  // ============================================================

  getLaneFolder(options: ConversionOptions): string {
    if (options.organizationStyle === "flat") {
      return options.outputFolder;
    }
    return normalizePath(
      `${options.outputFolder}/${this.settings.laneNotesFolder}`
    );
  }

  getCardFolder(
    cardType: string,
    options: ConversionOptions
  ): string {
    if (options.organizationStyle === "flat") {
      return options.outputFolder;
    }
    if (options.organizationStyle === "by-type") {
      const typeFolders: Record<string, string> = {
        feature: this.settings.cardNotesFolder,
        risk: "Risks",
        dependency: "Dependencies",
        question: "Questions",
      };
      return normalizePath(
        `${options.outputFolder}/${typeFolders[cardType] ?? this.settings.cardNotesFolder}`
      );
    }
    // by-lane: handled by caller
    return normalizePath(
      `${options.outputFolder}/${this.settings.cardNotesFolder}`
    );
  }

  // ============================================================
  // Template Access
  // ============================================================

  private getTemplate(type: TemplateType): string {
    return this.settings.templates[type] ?? "";
  }
}
