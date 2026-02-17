import { App, TFile, Notice } from "obsidian";
import {
  CanvasData,
  ConversionOptions,
  ConversionPreview,
  ConversionResult,
  ValidationResult,
  ValidationIssue,
  SwimLane,
} from "../types";
import { CanvasManager } from "../canvas/canvas-manager";
import { NoteGenerator } from "./note-generator";
import { SwimLanePlannerSettings } from "../types";
import { sanitizeFilename } from "../utils/utils";

export class Converter {
  private canvasManager: CanvasManager;
  private noteGenerator: NoteGenerator;

  constructor(private app: App, private settings: SwimLanePlannerSettings) {
    this.canvasManager = new CanvasManager(app, settings);
    this.noteGenerator = new NoteGenerator(app, settings);
  }

  // ============================================================
  // Validation
  // ============================================================

  validate(canvas: CanvasData): ValidationResult {
    const warnings: ValidationIssue[] = [];
    const errors: ValidationIssue[] = [];

    const lanes = this.canvasManager.getSwimLanes(canvas);

    if (lanes.length === 0) {
      errors.push({
        type: "error",
        message:
          "No swim lanes found. Create at least one swim lane before converting.",
      });
      return { valid: false, warnings, errors };
    }

    const noteNames = new Set<string>();

    for (const lane of lanes) {
      const cards = this.canvasManager.getCardsInLane(
        canvas,
        lane.swimLaneData!.laneId
      );

      for (const card of cards) {
        // Cards without swimLaneData
        if (!card.swimLaneData) {
          if (this.settings.warnCardsWithoutTypes) {
            warnings.push({
              type: "warning",
              nodeId: card.id,
              message: `Card has no type assigned: "${card.text.substring(0, 40)}..."`,
            });
          }
          continue;
        }

        // Duplicate note names
        if (card.swimLaneData.noteName) {
          if (noteNames.has(card.swimLaneData.noteName)) {
            if (this.settings.warnDuplicateNames) {
              warnings.push({
                type: "warning",
                nodeId: card.id,
                message: `Duplicate note name: "${card.swimLaneData.noteName}"`,
              });
            }
          } else {
            noteNames.add(card.swimLaneData.noteName);
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      warnings,
      errors,
    };
  }

  // ============================================================
  // Preview Generation
  // ============================================================

  generatePreview(canvas: CanvasData): ConversionPreview {
    const lanes = this.canvasManager.getSwimLanes(canvas);
    const laneNames = canvas.metadata?.name ?? "Canvas";

    let featureCount = 0;
    let riskCount = 0;
    let dependencyCount = 0;
    let questionCount = 0;

    const lanePreviews = lanes.map((lane) => {
      const cards = this.canvasManager.getCardsInLane(
        canvas,
        lane.swimLaneData!.laneId
      );

      cards.forEach((c) => {
        switch (c.swimLaneData?.cardType) {
          case "feature":
            featureCount++;
            break;
          case "risk":
            riskCount++;
            break;
          case "dependency":
            dependencyCount++;
            break;
          case "question":
            questionCount++;
            break;
        }
      });

      return {
        name: lane.swimLaneData!.featureArea,
        cardCount: cards.length,
      };
    });

    const totalCards = featureCount + riskCount + dependencyCount + questionCount;

    return {
      canvasName: laneNames,
      lanes: lanePreviews,
      totalCards,
      featureCount,
      riskCount,
      dependencyCount,
      questionCount,
      estimatedFiles: lanes.length + totalCards + 1, // lanes + cards + index
    };
  }

  // ============================================================
  // Main Conversion
  // ============================================================

  async convert(
    canvasFile: TFile,
    options: ConversionOptions,
    onProgress?: (message: string) => void
  ): Promise<ConversionResult> {
    const result: ConversionResult = {
      lanesCreated: 0,
      cardsCreated: 0,
      indexCreated: false,
      errors: [],
      outputFolder: options.outputFolder,
    };

    const progress = (msg: string) => {
      onProgress?.(msg);
    };

    // Read canvas
    progress("Reading canvas...");
    const canvas = await this.canvasManager.readCanvas(canvasFile);
    const canvasName = canvasFile.basename;

    // Generate note names for all cards first
    progress("Generating note names...");
    this.canvasManager.generateAllNoteNames(canvas);

    // Get swim lanes
    const laneGroups = this.canvasManager.getSwimLanes(canvas);
    const swimLanes: SwimLane[] = laneGroups.map((g) =>
      this.canvasManager.resolveSwimLane(canvas, g)
    );

    // Ensure base output folder exists
    progress("Creating folders...");
    await this.ensureFolder(options.outputFolder);

    // Process each swim lane
    for (const lane of swimLanes) {
      progress(`Processing lane: ${lane.data.featureArea}...`);

      try {
        // Generate lane overview note
        if (options.createLaneNotes) {
          const laneNote = this.noteGenerator.generateLaneNote(
            lane,
            canvasName,
            options
          );
          const laneFile = await this.noteGenerator.writeNote(laneNote);

          // Update canvas group with note link
          if (options.updateCanvasWithLinks && lane.node.swimLaneData) {
            lane.node.swimLaneData.noteLink = laneFile.path;
          }

          result.lanesCreated++;
        }

        // Generate individual card notes
        if (options.createCardNotes) {
          for (const card of lane.cards) {
            if (!card.data.noteName) continue;

            try {
              const cardNote = this.noteGenerator.generateCardNote(
                card,
                canvasName,
                options
              );
              const cardFile = await this.noteGenerator.writeNote(cardNote);

              // Update canvas card with note link
              if (options.updateCanvasWithLinks) {
                this.canvasManager.markConverted(
                  canvas,
                  card.node.id,
                  cardFile.path
                );
              }

              result.cardsCreated++;
              progress(
                `  Created: ${card.data.noteName}`
              );
            } catch (err) {
              result.errors.push({
                source: card.data.noteName ?? card.node.id,
                message: err.message,
              });
            }
          }
        }
      } catch (err) {
        result.errors.push({
          source: lane.data.featureArea,
          message: err.message,
        });
      }
    }

    // Generate index
    if (options.generateIndex) {
      progress("Generating index...");
      try {
        const indexNote = this.noteGenerator.generateIndexNote(
          swimLanes,
          canvasName,
          options
        );
        await this.noteGenerator.writeNote(indexNote);
        result.indexCreated = true;
      } catch (err) {
        result.errors.push({
          source: "_Index",
          message: err.message,
        });
      }
    }

    // Save updated canvas (with noteLinks)
    if (options.updateCanvasWithLinks) {
      progress("Updating canvas with note links...");
      await this.canvasManager.writeCanvas(canvasFile, canvas);
    }

    progress("Done!");
    return result;
  }

  // ============================================================
  // Helpers
  // ============================================================

  private async ensureFolder(path: string): Promise<void> {
    if (!this.app.vault.getAbstractFileByPath(path)) {
      await this.app.vault.createFolder(path);
    }
  }
}
